import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
const out = {}
for (const f of readdirSync('studio/out').filter(f => f.endsWith('.json')).sort()) out[f.slice(0, -5)] = JSON.parse(readFileSync('studio/out/' + f, 'utf8'))
writeFileSync('lib/shots.json', JSON.stringify(out, null, 1)); console.log(Object.entries(out).map(([k, v]) => k + ' ' + v.length).join(', '))
