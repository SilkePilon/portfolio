'use client'
import { useEffect, useState } from 'react'
import type { Status } from '@/engine/pole/part'

export function useStatus(on: boolean) {
  const [s, set] = useState<Status | null>(null)
  useEffect(() => {
    if (!on) return
    let timer = 0, dead = false
    const go = async () => {
      if (!document.hidden) {
        const d = await fetch('/api/status').then(r => (r.ok ? (r.json() as Promise<Status>) : null)).catch(() => null)
        if (dead) return
        if (d) set(d)
      }
      timer = window.setTimeout(go, document.hidden ? 5000 : 60000)
    }
    void go()
    return () => { dead = true; clearTimeout(timer) }
  }, [on])
  return s
}
