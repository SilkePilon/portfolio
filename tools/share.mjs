import { execFileSync } from 'node:child_process'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { open } from './shot.mjs'
const b = await open(), p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 2 }), big = join(mkdtempSync(join(tmpdir(), 'share-')), 'share.png')
await p.addInitScript(() => { localStorage.setItem('quiet', '1'); sessionStorage.setItem('worked', '1') })
await p.route('**/api/music', r => r.fulfill({ json: { track: null } }))
await p.goto((process.env.SITE ?? 'http://127.0.0.1:4401') + '/?day&still'); await p.waitForFunction(() => document.querySelector('main[data-ready=true]') && !document.documentElement.dataset.open, null, { timeout: 25000 })
await p.addStyleTag({ content: '.wall { visibility: hidden }' }); await p.waitForTimeout(900); await p.screenshot({ path: big }); await b.close()
execFileSync('magick', [big, '-filter', 'Lanczos', '-resize', '1200x630', '-strip', 'public/me/share.png'])
