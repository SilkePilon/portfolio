'use client'
import { useLayoutEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import * as THREE from 'three'
import { Ink, paint, shared } from '@/engine/toon'

export type Piece = {
  id: string
  w: number
  alt: string
  loop?: number
  poster?: number
  View: (p: { t: number }) => ReactNode
}
export const H = 640

type Look = Parameters<typeof paint>[1]
export type Kit = {
  scene: THREE.Scene
  camera: THREE.PerspectiveCamera
  THREE: typeof THREE
  add: (geo: THREE.BufferGeometry, look?: Look, at?: [number, number, number], turn?: [number, number, number], parent?: THREE.Object3D) => THREE.Mesh
}

export function Scene({ w, h = H, t = 0, build, style, ink, line = 1.7 }: { w: number; h?: number; t?: number; build: (k: Kit) => void | ((t: number) => void); style?: CSSProperties; ink?: string; line?: number }) {
  const box = useRef<HTMLDivElement>(null), live = useRef<{ draw: (t: number) => void; end: () => void } | null>(null)
  useLayoutEffect(() => {
    const canvas = document.createElement('canvas'); canvas.style.cssText = `position:absolute;inset:0;width:${w}px;height:${h}px`; box.current!.append(canvas)
    const eng = new Ink(canvas, { preserve: true }), scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(24, w / h, 50, 9000)
    eng.width = line; eng.size(w, h, 2); if (ink) eng.setInk(ink)
    camera.position.z = h / 2 / Math.tan((12 * Math.PI) / 180)
    shared.uNight.value = 0
    const add: Kit['add'] = (geo, look = {}, at = [0, 0, 0], turn = [0, 0, 0], parent = scene) => { const m = paint(geo, look); m.position.set(...at); m.rotation.set(...turn); parent.add(m); return m }
    const pose = build({ scene, camera, THREE, add })
    live.current = { draw: x => { pose?.(x); eng.render(scene, camera) }, end: () => { eng.dispose(); canvas.remove() } }
    live.current.draw(t)
    return () => { live.current?.end(); live.current = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w, h])
  useLayoutEffect(() => { live.current?.draw(t) }, [t])
  return <div ref={box} style={{ position: 'absolute', width: w, height: h, left: 0, top: 0, ...style }} />
}
