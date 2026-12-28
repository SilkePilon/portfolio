'use client'
import { useEffect, useRef } from 'react'
import * as THREE from 'three'
import { Pole, type Id } from '@/engine/pole/pole'
import { U } from '@/engine/pole/kit'
import type { Health, State, Status } from '@/engine/pole/part'
import { accentOf } from '@/lib/accents'
import { signOf } from '@/lib/signs'
import { weeks } from '@/lib/facts'
const TITLES: Record<string, string> = { up: 'Everything is up', down: 'n8n is down', degraded: 'Problems with Forgejo and n8n', maintenance: 'Maintenance on Docs', unknown: 'No answer from the status page' }
const sample = (v: string | null): Status | null => {
  if (v === 'none') return null
  const health = (Object.hasOwn(TITLES, v ?? '') ? v : 'up') as Health
  return { health, title: TITLES[health], trouble: [], notices: [], sites: Array.from({ length: 8 }, (_, i) => ({ tag: `site-${i}`, name: `Site ${i}`, health: i === 3 ? health : 'up', uptime: 100, days: [], off: [] })) }
}
export default function Lab() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let s: Pole | undefined, dead = false, raf = 0
    const q = new URLSearchParams(location.search), c = document.createElement('canvas'), night = q.has('night'), part = q.get('part') as Id | null, at = q.get('at')
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;background:' + (night ? '#141519' : '#f9f9fb')
    Promise.all(['500', '600', '700', '800'].flatMap(w => [document.fonts.load(w + ' 40px "Overpass Variable"'), document.fonts.load(w + ' 40px "Host Grotesk Variable"')])).then(() => {
      if (dead) return
      ref.current!.append(c); s = new Pole(c, { accent: accentOf(q.get('p')), me: signOf(q.get('me')), preserve: true, data: {
        weeks, status: sample(q.get('status')),
        track: q.has('silent') ? null : { title: 'Sample song', artist: 'Sample artist', playing: !q.has('paused'), progress: 62000, length: 201000, at: Date.now() },
      } })
      s.view.size(innerWidth, innerHeight, Math.max(2, devicePixelRatio)); s.view.centre = { x: innerWidth * (part || at ? 0.5 : 0.76), y: innerHeight / 2 }
      if (night) U.uNight.value = 1
      const f = q.get('focus'); if (f) for (const [k, v] of Object.entries(s.focus)) v.value = k === f ? 1 : 0
      if (part) { s.scene.updateMatrixWorld(); new THREE.Box3().setFromObject(s.parts[part].root).getCenter(s.view.look); s.view.tall = +(q.get('zoom') ?? 2.4) }
      if (at) { const [x, y] = at.split(',').map(Number); s.view.look.set(x, y, 0); s.view.tall = +(q.get('zoom') ?? 2.4) }
      if (q.has('down')) { s.view.look.set(-0.2, -4.9, 0); s.view.roll = 1.8 }
      if (q.has('pitch')) s.view.pitch = +q.get('pitch')!
      const px = q.get('px')?.split(',').map(Number), over: Partial<State> = { hover: +(q.get('hover') ?? 0), calm: q.has('calm') }
      if (q.has('sub')) over.sub = +q.get('sub')!
      if (px) over.pointer = { x: px[0], y: px[1] }
      const T = +(q.get('t') ?? 1), P = q.has('pressed') ? +q.get('pressed')! : Infinity
      for (let t = 0; t < T; t += 1 / 60) s.step(1 / 60, { ...over, pressed: P === Infinity ? P : Math.max(0, P - (T - t)) })
      s.draw(); (window as unknown as { pole: Pole }).pole = s; document.title = 'ready'
      if (q.has('live')) { let last = performance.now(); const go = (n: number) => { s!.step(Math.min(0.05, (n - last) / 1000), over); last = n; s!.draw(); raf = requestAnimationFrame(go) }; raf = requestAnimationFrame(go) }
    })
    return () => { dead = true; cancelAnimationFrame(raf); s?.dispose(); c.remove() }
  }, [])
  return <div ref={ref} />
}
