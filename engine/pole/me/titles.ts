export const AXIS = [-0.0713, -0.307] as const

export function fitted(text: string, wide: number, high: number) {
  const words = text.toUpperCase().replace(/\s+/g, ' ').trim().split(' ').flatMap(w => w.match(new RegExp(`.{1,${wide}}`, 'gsu')) ?? []), rows: string[] = []
  for (const w of words) { const last = rows.length - 1; if (last >= 0 && [...rows[last], ...w].length < wide) rows[last] += ' ' + w; else rows.push(w) }
  if (rows.length > high) { rows.length = high; rows[high - 1] = [...rows[high - 1]].slice(0, wide - 2).join('').trimEnd() + '..' }
  return Array.from({ length: high }, (_, i) => { const row = [...(rows[i] ?? '')]; return row.join('') + ' '.repeat(wide - row.length) }).join('')
}
