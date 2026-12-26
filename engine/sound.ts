type Name = 'hover' | 'press' | 'sign' | 'switch' | 'pop' | 'index' | 'whoosh' | 'wait' | 'go' | 'open' | 'back' | 'key' | 'corner' | 'drop' | 'grab' | 'swing'

export class Sound {
  private ctx: AudioContext | null = null
  private out: GainNode | null = null
  private noise: AudioBuffer | null = null
  private last = 0
  on = true

  constructor() { try { this.on = localStorage.getItem('sound') !== 'off' } catch {} }
  get blocked() { return this.on && this.ctx?.state !== 'running' }
  close() { void this.ctx?.close(); this.ctx = null }
  wake() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return }
    this.ctx = new AudioContext(); this.out = this.ctx.createGain(); this.out.gain.value = this.on ? 0.5 : 0
    const squash = this.ctx.createDynamicsCompressor(); squash.threshold.value = -16; squash.ratio.value = 4
    this.out.connect(squash).connect(this.ctx.destination)
    const n = this.ctx.sampleRate, b = this.ctx.createBuffer(1, n, n), d = b.getChannelData(0)
    let seed = 7; for (let i = 0; i < n; i++) { seed = (seed * 16807) % 2147483647; d[i] = seed / 1073741823.5 - 1 }
    this.noise = b
  }
  set(on: boolean) { this.on = on; try { localStorage.setItem('sound', on ? 'on' : 'off') } catch {} this.wake(); if (this.out && this.ctx) this.out.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.02) }

  private tone(f: number, at: number, len: number, vol: number, type: OscillatorType = 'sine', to?: number) {
    const c = this.ctx!, o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g).connect(this.out!); o.start(t); o.stop(t + len + 0.02)
  }
  private hiss(f: number, q: number, at: number, len: number, vol: number, to?: number, attack = 0.001, type: BiquadFilterType = 'bandpass') {
    const c = this.ctx!, s = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + at
    s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len)
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    s.connect(b).connect(g).connect(this.out!); s.start(t, (f * 0.37) % 0.8); s.stop(t + len + 0.02)
  }
  private ratel(at = 0, pitch = 1, vol = 1) { this.tone(1180 * pitch, at, 0.028, 0.2 * vol, 'triangle', 760 * pitch); this.tone(2650 * pitch, at, 0.011, 0.07 * vol); this.hiss(3300 * pitch, 1.2, at, 0.012, 0.2 * vol) }

  play(name: Name | string, amount = 0) {
    if (!this.on || !this.ctx || this.ctx.state !== 'running') return
    const now = this.ctx.currentTime
    if ((name === 'hover' || name === 'index') && now - this.last < 0.035) return
    this.last = now
    switch (name) {
      case 'hover': this.ratel(0, 1, 0.75); break
      case 'index': this.ratel(0, 1.25 - amount * 0.055, 0.8); break
      case 'key': this.ratel(0, 1.4 + (amount % 3) * 0.04, 0.35); break
      case 'pop': this.tone(330 * Math.pow(1.0905, amount * 1.6), 0, 0.09, 0.16, 'triangle', 495 * Math.pow(1.0905, amount * 1.6)); this.ratel(0, 0.9 + amount * 0.05, 0.4); break
      case 'press': this.tone(210, 0, 0.09, 0.5, 'sine', 62); this.hiss(900, 0.8, 0, 0.018, 0.4); this.ratel(0.085, 1.1, 0.4); break
      case 'sign':
        this.hiss(2400, 0.7, 0, 0.02, 0.4)
        for (const [f, v, l] of [[392, 0.17, 0.5], [1034, 0.1, 0.38], [1711, 0.07, 0.26], [2787, 0.04, 0.16]]) this.tone(f, 0, l, v, 'sine', f * 0.985)
        break
      case 'switch': this.hiss(2100, 1.4, 0, 0.012, 0.5); this.tone(540, 0, 0.03, 0.2, 'square', 240); this.hiss(1500, 1.4, 0.07, 0.014, 0.45); this.tone(120, 0.075, 0.3, 0.05, 'sawtooth'); break
      case 'whoosh': this.tone(150, 0, 0.12, 0.45, 'sine', 46); this.hiss(320, 0.9, 0.05, 0.55, 0.3, 2600, 0.22); this.tone(98, 0.6, 0.1, 0.3, 'sine', 52); break
      case 'back': this.tone(120, 0, 0.1, 0.35, 'sine', 52); this.hiss(2300, 0.9, 0.02, 0.45, 0.22, 300, 0.12); break
      case 'open': this.hiss(1400, 0.9, 0, 0.09, 0.14, 2600, 0.03); this.tone(420, 0.02, 0.07, 0.08, 'triangle', 610); break
      case 'wait': this.ratel(0, 0.78, 0.8); break
      case 'corner': this.ratel(0, 1.5, 0.3); break
      case 'drop': this.ratel(0, 1.12, 0.45); this.tone(300, 0.004, 0.05, 0.07, 'triangle', 210); break
      case 'grab': this.tone(170, 0, 0.07, 0.24, 'sine', 90); this.hiss(700, 0.9, 0, 0.03, 0.14); break
      case 'swing': this.hiss(240, 0.8, 0.12, 0.95, 0.2, 1700, 0.5); this.tone(88, 0.9, 0.22, 0.2, 'sine', 54); break
      case 'go': for (let i = 0; i < 7; i++) this.ratel(i * 0.068, 1.05, 0.7 - i * 0.05); break
    }
  }
}
