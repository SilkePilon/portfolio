const STEP = 150
const FAR = 0.6
const NEAR = 0.3
const QUIET = 110
const AGAIN = 340

export class Ring {
  at = 0
  off = 0
  held = false
  private last = -1e9; private went = -1e9; private sum = 0; private pace = 0; private done = false
  get goal() { return this.at + this.off }
  private go(by: number) { this.at += by; this.off = this.sum = 0; return by }

  wheel(px: number, t: number) {
    if (t - this.last > QUIET) { this.sum = this.pace = 0; this.done = false }
    this.last = t; const a = Math.abs(px)
    if (this.done && t - this.went > AGAIN && a > 6 && a >= this.pace * 0.97) { this.done = false; this.sum = 0 }
    this.pace = this.pace ? this.pace * 0.7 + a * 0.3 : a
    if (this.done) return 0
    if (px * this.sum < 0) this.sum = 0
    this.sum += px; this.off = this.sum / STEP
    if (Math.abs(this.off) < FAR) return 0
    this.done = true; this.went = t; return this.go(Math.sign(px))
  }
  rest(t: number) { return this.held || !this.off || t - this.last <= QUIET ? 0 : this.go(Math.abs(this.off) >= NEAR ? Math.sign(this.off) : 0) }

  drag(cards: number) { this.held = true; this.off = cards }
  drop(speed = 0) { this.held = false; const f = this.off + speed * 0.12; return this.go(Math.abs(f) < NEAR ? 0 : Math.sign(f) * Math.max(1, Math.round(Math.abs(f)))) }
}

export const wrap = (i: number, n: number) => ((i % n) + n) % n

export function stand(i: number, x: number, n: number) {
  const d = wrap(i - x + n / 2, n) - n / 2, a = (d / n) * Math.PI * 2, back = 1 - Math.cos(a)
  return { x: 106 * Math.sin(a), z: -113 * back, turn: 53 * Math.sin(a), light: 1 - 0.367 * back, order: Math.round(100 - back * 40) }
}
