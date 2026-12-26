const EVENTS = ['pointerdown', 'mousedown', 'touchstart', 'touchmove', 'wheel', 'keydown', 'click', 'auxclick', 'dblclick'] as const
const BARE = ['Shift', 'Control', 'Alt', 'Meta']

export function guard(over: () => boolean, skip: () => void) {
  let eat = false, last = 0
  const on = (e: Event) => {
    if (e.target instanceof Element && e.target.closest('.hear')) return
    const key = e instanceof KeyboardEvent ? e : null, m = e as MouseEvent
    if (!over()) { if (key && BARE.includes(key.key)) return; eat = true; skip() }
    else if (!eat) return
    else if (e.type === 'pointerdown' || (key && !key.repeat) || (e.type === 'wheel' && e.timeStamp - last > 220)) { eat = false; return }
    last = e.timeStamp; e.stopImmediatePropagation()
    if (e.cancelable && !m.ctrlKey && !m.metaKey && !m.altKey && key?.key !== 'Tab') e.preventDefault()
  }
  for (const n of EVENTS) addEventListener(n, on, { capture: true, passive: false })
  return () => { for (const n of EVENTS) removeEventListener(n, on, { capture: true }) }
}

export function armed(over: () => boolean, skip: () => void) {
  let on = false; const arm = (e: Event) => { if (!(e as KeyboardEvent).repeat) on = true }, kinds = ['pointerdown', 'keydown', 'wheel'] as const
  for (const k of kinds) addEventListener(k, arm, { capture: true, passive: true })
  const free = guard(() => !on || over(), skip)
  return () => { free(); for (const k of kinds) removeEventListener(k, arm, { capture: true }) }
}
