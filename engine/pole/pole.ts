import * as THREE from 'three'
import { View, U, Spring, solid, pipe, drum, type Num } from './kit'
import { contact, work, resend } from './signs'
import { accentOf, type Accent } from '@/lib/accents'
import { signal } from './signal'
import { HOI, TOP } from './me'
import { SIGN, type SignId } from '@/lib/signs'
import { ask, cable } from './ask'
import { poleStickers, signStickers } from './stickers'
import { ground } from './ground'
import type { Part, State, Data } from './part'

export type Id = 'me' | 'contact' | 'work' | 'resend' | 'signal' | 'ask'
export const POLE = 0.185
export const ARM = 0.5
export const SIDE = -0.42
export const ASK = -0.2
export const GROUND = -7

const BLUE: [string, string] = ['#0f6bff', '#0a4fc6'], AMBER: [string, string] = ['#ffb700', '#cb8900']

export class Pole {
  scene = new THREE.Scene()
  view: View
  focus = {} as Record<Id | 'pole' | 'box', Num>
  parts = {} as Record<Id, Part>
  box: Part
  loose: Part[] = []
  shaft = new THREE.Group()
  arm: THREE.Object3D; cable: Part; foot: Part
  side: THREE.Object3D
  all = new THREE.Group()
  private t = 0

  constructor(canvas: HTMLCanvasElement, o: { accent?: Accent; preserve?: boolean; small?: boolean; me?: SignId; board?: string[]; data?: Data } = {}) {
    this.view = new View(canvas, o)
    const { tint } = o.accent ?? accentOf(null), F = this.focus, all = this.all
    for (const id of ['me', 'contact', 'work', 'resend', 'signal', 'ask', 'pole', 'box'] as const) F[id] = { value: 1 }
    this.scene.add(all); all.add(this.shaft)
    const put = (part: Part, at: [number, number, number], yaw = 0, into: THREE.Object3D = all) => { part.root.position.set(...at); part.root.rotation.y = yaw; into.add(part.root); return part }
    const collar = (y: number, h = 0.17, r = POLE + 0.035) => { all.add(solid(drum(r, h, 0.03).translate(0, y, 0), { focus: F.pole, casts: true }), solid(drum(r + 0.012, 0.045, 0.015).translate(0, y + h / 2 - 0.035, 0), { focus: F.pole })) }

    all.add(solid(new THREE.CylinderGeometry(POLE, POLE, 14, 64, 1), { focus: F.pole }))
    this.loose.push(put(poleStickers({ work: AMBER }, F.pole, POLE), [0, 0, 0]))
    this.parts.me = put(TOP[o.me ?? SIGN](F.me, o.board ?? []), [-0.01, 1.4, POLE + 0.13], -0.26)

    const y = 0.42, low = -1.56
    collar(y); collar(low)
    const left = (this.arm = new THREE.Group()); left.position.y = y; left.rotation.y = ARM; all.add(left)
    left.add(solid(pipe([[0, 0, 0], [-2.3, 0, 0]], 0.03), { focus: F.pole, casts: true }))
    this.parts.contact = put(contact({ paint: BLUE }, F.contact, F.pole), [-1.3, 0, 0], 0, left)

    this.parts.work = put(work({ paint: AMBER }, F.work), [-0.02, -0.18, POLE + 0.13], -0.46)

    const right = (this.side = new THREE.Group()); right.rotation.y = SIDE; all.add(right)
    right.add(solid(pipe([[0, y + 0.02, 0], [1.08, y + 0.02, 0], [1.08, low, 0], [0, low, 0]], 0.04), { focus: F.pole, casts: true }))

    this.parts.ask = put(ask(tint, F.ask, POLE), [0, -2.05, 0], ASK)
    this.parts.resend = put(resend(F.resend, F.pole), [0.14, -0.43, 0], 0, this.parts.contact.root)
    const lights = signal(tint, F.signal); if (o.data) lights.set(o.data)
    this.parts.signal = put(lights, [1.08, -0.57, 0.16], 0, right)
    all.updateMatrixWorld()
    this.loose.push(this.cable = put(cable(tint, F.ask, right.localToWorld(new THREE.Vector3(0.66, low - 0.05, 0)), new THREE.Vector3(POLE + 0.03, -1.98, 0.06)), [0, 0, 0]))
    const end = ground(F.pole, F.box)
    this.loose.push(this.foot = put(end.foot, [0, GROUND, 0])); this.loose.push(this.box = put(end.box, [-1.25, GROUND, -0.25], 0.3))
    for (const on of ['me', 'contact', 'signal'] as const) this.loose.push(put(signStickers(on, F[on], on === 'me' ? HOI[o.me ?? SIGN] : undefined), [0, 0, 0], 0, this.parts[on].root))
    this.loose.push(put(signStickers('box', F.box), [0, 0, 0], 0, this.box.root))
    this.view.look.set(-0.1, -0.2, 0)
  }

  step(dt: number, over: Partial<State> = {}) {
    this.t += dt
    const s: State = { t: this.t, hover: 0, pointer: null, sub: null, pressed: Infinity, wind: Math.sin(this.t * 0.7) * 0.6 + Math.sin(this.t * 1.9) * 0.3, calm: false, night: U.uNight.value, ...over }
    for (const p of [...Object.values(this.parts), ...this.loose]) p.step?.(dt, s)
  }
  draw() { this.view.aim(); this.view.draw(this.scene) }
  dispose() { this.view.dispose() }
}
