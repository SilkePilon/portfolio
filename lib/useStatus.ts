'use client'
import { useEffect, useState } from 'react'
import type { Status } from '@/engine/pole/part'
import { SILENT, STALE } from './status'

export function useStatus(on: boolean) {
  const [s, set] = useState<Status | null>(null)
  useEffect(() => {
    if (!on) return
    let timer = 0, dead = false, failing = 0
    const go = async () => {
      if (!document.hidden) {
        const d = await fetch('/api/status', { signal: AbortSignal.timeout(15000) }).then(r => (r.ok ? (r.json() as Promise<Status>) : null)).catch(() => null)
        if (dead) return
        if (d) { failing = 0; set(d) } else { failing ||= Date.now(); const gone = Date.now() - failing >= STALE; set(was => (was && !gone ? was : SILENT)) }
      }
      timer = window.setTimeout(go, document.hidden ? 5000 : 60000)
    }
    void go()
    return () => { dead = true; clearTimeout(timer) }
  }, [on])
  return s
}
