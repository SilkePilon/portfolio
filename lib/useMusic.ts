'use client'
import { useEffect, useState } from 'react'
import type { Music } from './spotify'

export function useMusic(on: boolean) {
  const [m, set] = useState<Music | null>(null)
  useEffect(() => {
    if (!on) return
    let timer = 0, dead = false
    const go = async () => {
      if (!document.hidden) {
        const d = await fetch('/api/music').then(r => (r.ok ? (r.json() as Promise<Music>) : null)).catch(() => null)
        if (dead) return
        if (d) { if (d.track) d.track.at = Date.now(); set(d) }
        const t = d?.track, left = t?.playing ? t.length - t.progress + 1500 : 60000
        if (d && !d.connected) return
        timer = window.setTimeout(go, Math.min(t?.playing ? 20000 : 60000, Math.max(4000, left)))
      } else timer = window.setTimeout(go, 5000)
    }
    void go()
    return () => { dead = true; clearTimeout(timer) }
  }, [on])
  return m
}
