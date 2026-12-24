import { strip } from '@/engine/pole/walk'

const COUNT = 14, W = 80, H = 100
const film = strip(COUNT, W, 96).map(d => d.shapes.map(s => `<path d="${s}"/>`).join('') + `<path stroke="none" d="${d.shoulder}"/><circle cx="${d.head[0]}" cy="${d.head[1]}" r="84"/>`).join('')

export function Waiting() {
  return <div className="waiting" aria-hidden="true"><div><svg viewBox={`0 0 ${COUNT * W * 10} ${H * 10}`} width={COUNT * 56} height={70} dangerouslySetInnerHTML={{ __html: film }} /></div></div>
}
