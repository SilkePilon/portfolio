import data from './activity.json'

const DAY = 864e5, first = Date.UTC(data.year, 0, 1), lead = new Date(first).getUTCDay(), length = (Date.UTC(data.year + 1, 0, 1) - first) / DAY
const TONES = [1, 4, 12, 40]

export type Day = { date: Date; count: number | null; tone: number }
export const calendar: (Day | null)[][] = Array.from({ length: Math.ceil((lead + length) / 7) }, (_, w) => Array.from({ length: 7 }, (_, d) => {
  const i = w * 7 + d - lead; if (i < 0 || i >= length) return null
  const count = data.counts[i] ?? null; return { date: new Date(first + i * DAY), count, tone: TONES.filter(t => (count ?? 0) >= t).length }
}))
export const year = data.year, until = new Date(`${data.until}T00:00:00Z`)
export const total = data.counts.reduce((a, b) => a + b, 0)
export const weeks = calendar.filter(w => w.some(d => d && d.count !== null)).map(w => w.reduce((n, d) => n + (d?.count ?? 0), 0))
export const say = (d: Date, o: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'long' }) => d.toLocaleDateString('en-GB', { ...o, timeZone: 'UTC' })
