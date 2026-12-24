'use client'
import { Children, isValidElement, useLayoutEffect, useRef, type ReactNode } from 'react'

export function Lines({ children, as: Tag = 'p', className, start = 0 }: { children: ReactNode; as?: 'p' | 'h1' | 'h2'; className?: string; start?: number }) {
  const ref = useRef<HTMLElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!, words = [...el.querySelectorAll<HTMLElement>('.w,.tiles')]
    const set = () => { let mid = -99, n = -1; const at = words.map(w => w.offsetTop + w.offsetHeight / 2).map(y => { if (Math.abs(y - mid) > 9) { mid = y; n++ } return start + n }); words.forEach((w, i) => w.style.setProperty('--n', String(at[i]))) }
    set(); const o = new ResizeObserver(set); o.observe(el); return () => o.disconnect()
  }, [start])
  const split = (node: ReactNode, key = ''): ReactNode[] => Children.toArray(node).flatMap((c, i): ReactNode[] => {
    if (typeof c === 'string') return c.split(/(\s+)/).map((w, j) => (w.trim() ? <span className="w" key={key + i + '-' + j}><span>{w}</span></span> : w))
    if (isValidElement<{ children?: ReactNode; className?: string }>(c)) { const T = c.type as 'a', { children: kids, ...rest } = c.props; if (kids == null) return [c]; return [<T {...rest} key={key + i}>{split(kids, key + i + '.')}</T>] }
    return [c]
  })
  return <Tag ref={ref as never} className={'lines ' + (className ?? '')}>{split(children)}</Tag>
}
