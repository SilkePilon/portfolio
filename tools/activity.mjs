import { writeFileSync } from 'node:fs'
const year = +(process.argv[2] ?? new Date().getUTCFullYear()), user = 'SilkePilon'
const html = await fetch(`https://github.com/users/${user}/contributions?from=${year}-01-01&to=${year}-12-31`).then(r => { if (!r.ok) throw new Error(`GitHub says ${r.status}`); return r.text() })
const said = new Map([...html.matchAll(/<tool-tip[^>]*\bfor="([^"]+)"[^>]*>\s*(No|[\d,]+) contributions?\b/g)].map(m => [m[1], m[2] === 'No' ? 0 : +m[2].replaceAll(',', '')]))
const days = [...html.matchAll(/data-date="([\d-]+)"\s+id="([^"]+)"\s+data-level="(\d)"/g)].map(m => ({ date: m[1], count: said.get(m[2]), level: +m[3] })).filter(d => d.date.startsWith(`${year}-`)).sort((a, b) => (a.date < b.date ? -1 : 1))
const today = new Date().toISOString().slice(0, 10), past = days.filter(d => d.date <= today)
if (past.length < 1 || past.some(d => d.count === undefined)) throw new Error('The page looks different now, nothing is written.')
past.forEach((d, i) => { if (d.date !== new Date(Date.UTC(year, 0, 1 + i)).toISOString().slice(0, 10)) throw new Error(`A day is missing before ${d.date}.`) })
const total = past.reduce((n, d) => n + d.count, 0), head = +(html.match(/([\d,]+)\s+contributions?\s+in\s+\d{4}/)?.[1].replaceAll(',', '') ?? total)
writeFileSync(new URL('../lib/activity.json', import.meta.url), `${JSON.stringify({ year, until: past.at(-1).date, counts: past.map(d => d.count), levels: past.map(d => d.level).join('') })}\n`)
console.log(`${past.length} days up to ${past.at(-1).date}, ${total} contributions, GitHub itself says ${head}`)
