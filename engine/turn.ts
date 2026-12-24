let now = -1, count = 0, taken = false
const waiting = new Map<object, number>()

export function turn(who: object, stamp: number) {
  if (stamp !== now) { now = stamp; count++; taken = false; for (const [w, asked] of waiting) if (asked < count - 1) waiting.delete(w) }
  const first = waiting.keys().next()
  if (taken || (!first.done && first.value !== who)) { waiting.set(who, count); return false }
  waiting.delete(who); taken = true; return true
}

export class Fresh {
  private last: number[] = []; private more = 0
  constructor(private repeat = 3) {}
  stale(now: number[]) { const l = this.last; return now.length !== l.length || now.some((v, i) => Math.abs(v - l[i]) > 0.0008) || this.more > 0 }
  drawn(now: number[]) { const l = this.last, moved = now.length !== l.length || now.some((v, i) => Math.abs(v - l[i]) > 0.0008); this.more = moved ? this.repeat : this.more - 1; this.last = now }
  forget() { this.last = [] }
}
