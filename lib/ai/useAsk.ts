'use client'
import { useChat } from '@ai-sdk/react'
import { DefaultChatTransport } from 'ai'
import { useCallback, useEffect, useRef, useState } from 'react'
import type { AskError, AskMessage, AskRequest, AskState, Left, SiteAction } from './types'

const id = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), b => b.toString(16).padStart(2, '0')).join('')
const LOST: AskError = { code: 'failed', say: 'The connection broke off. Please try again.', retry: null }

export function readError(e: unknown): AskError {
  for (const s of [(e as { responseBody?: unknown })?.responseBody, (e as Error)?.message]) {
    try { const v = JSON.parse(String(s)) as AskError; if (typeof v?.code === 'string' && typeof v.say === 'string') return { code: v.code, say: v.say, retry: typeof v.retry === 'number' ? v.retry : null } } catch {}
  }
  return LOST
}

export type UseAsk = {
  ask: (text: string) => void
  stop: () => void
  fresh: () => void
  messages: AskMessage[]
  status: 'ready' | 'busy'
  error: AskError | null
  left: Left | null
  look: () => Promise<AskState | null>
}

export function useAsk({ onAction, api = '/api/ask' }: { onAction?: (a: SiteAction) => void; api?: string } = {}): UseAsk {
  const act = useRef(onAction), talk = useRef(''), [left, setLeft] = useState<Left | null>(null), [error, setError] = useState<AskError | null>(null)
  useEffect(() => { act.current = onAction })
  const [transport] = useState(() => new DefaultChatTransport<AskMessage>({
    api,
    prepareSendMessagesRequest: ({ messages }) => ({ body: { talk: talk.current ||= id(), text: messages.at(-1)?.parts.map(p => (p.type === 'text' ? p.text : '')).join('') ?? '' } satisfies AskRequest }),
  }))
  const chat = useChat<AskMessage>({
    transport,
    onData: part => {
      if (part.type === 'data-action') act.current?.(part.data)
      if (part.type === 'data-left') setLeft(part.data)
      if (part.type === 'data-problem') setError(part.data)
    },
    onError: e => setError(readError(e)),
  })
  const { sendMessage, stop: halt, setMessages, clearError } = chat, busy = chat.status === 'submitted' || chat.status === 'streaming', running = useRef(false)
  useEffect(() => { running.current = busy }, [busy])

  const ask = useCallback((text: string) => {
    const t = text.trim()
    if (!t || running.current) return
    running.current = true
    setError(null); clearError()
    void sendMessage({ text: t }).finally(() => { running.current = false })
  }, [sendMessage, clearError])
  const stop = useCallback(() => { void halt() }, [halt])
  const fresh = useCallback(() => { void halt(); talk.current = ''; setMessages([]); setError(null); clearError() }, [halt, setMessages, clearError])
  const look = useCallback(async () => {
    const s = await fetch(api, { cache: 'no-store' }).then(r => (r.ok ? r.json() as Promise<AskState> : null)).catch(() => null)
    if (s?.on) setLeft(s.left)
    return s
  }, [api])
  return { ask, stop, fresh, messages: chat.messages, status: busy ? 'busy' : 'ready', error, left, look }
}
