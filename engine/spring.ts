export class Spring {
  x: number; v = 0; to: number
  constructor(x = 0, public k = 170, public c = 22) { this.x = x; this.to = x }
  step(dt: number) {
    const n = Math.max(1, Math.ceil(dt / 0.004)), h = dt / n
    for (let i = 0; i < n; i++) { this.v += (this.k * (this.to - this.x) - this.c * this.v) * h; this.x += this.v * h }
    return this.x
  }
  get still() { return Math.abs(this.v) < 0.001 && Math.abs(this.to - this.x) < 0.0005 }
  set(x: number) { this.x = this.to = x; this.v = 0 }
}
