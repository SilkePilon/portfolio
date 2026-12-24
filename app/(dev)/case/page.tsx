'use client'
import { useEffect, useRef } from 'react'
import { Case } from '@/engine/pole/case'
import { U } from '@/engine/pole/kit'
export default function Lab() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let s: Case | undefined, dead = false
    const q = new URLSearchParams(location.search), night = q.has('night'), c = document.createElement('canvas')
    c.style.cssText = 'position:fixed;inset:0;width:100vw;height:100vh;background:' + (night ? '#141519' : '#f7f7f9')
    void Promise.resolve().then(() => {
      if (dead) return
      ref.current!.append(c); const box = (s = new Case(c, { preserve: true })); box.size(innerWidth, innerHeight, 2)
      const light = (on: boolean) => { U.uNight.value = on ? 1 : 0; c.style.background = on ? '#141519' : '#f7f7f9' }
      const run = (t: number) => { for (let i = 0; i < t * 60; i++) box.step(1 / 60); box.draw() }
      const make = (m: string) => { box.leave(); run(2); box.show(m); box.arrive() }
      light(night); make(q.get('m') ?? 'reader'); run(+(q.get('t') ?? 3)); Object.assign(window, { box, run, make, night: light }); document.title = 'ready'
    })
    return () => { dead = true; s?.dispose(); c.remove() }
  }, [])
  return <div ref={ref} />
}
