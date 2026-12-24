import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { open } from './shot.mjs'
const [, , project, only] = process.argv, base = 'http://127.0.0.1:4400/studio?p=' + project
mkdirSync('public/work', { recursive: true })
const b = await open(), first = await b.newPage()
const ready = p => p.waitForFunction(() => document.documentElement.dataset.ready, null, { timeout: 25000 })
await first.goto(base); await ready(first)
const list = await first.evaluate(() => window.pieces); await first.close()
await Promise.all(list.filter(x => !only || x.id === only).map(async x => {
  const p = await b.newPage({ viewport: { width: x.w, height: x.h }, deviceScaleFactor: 2 })
  p.on('pageerror', e => console.log(x.id, String(e).slice(0, 300)))
  await p.goto(`${base}&i=${x.id}`); await ready(p)
  const name = `public/work/${project}-${x.id}`, dir = mkdtempSync(join(process.env.WORK_TMP ?? tmpdir(), 'work-')), clip = { x: 0, y: 0, width: x.w, height: x.h }
  if (x.loop) await p.evaluate(t => window.seek(t), x.poster ?? 0)
  await p.waitForTimeout(150); await p.screenshot({ path: `${dir}/still.png`, clip })
  execFileSync('magick', [`${dir}/still.png`, '-quality', '92', `${name}.webp`]); execFileSync('magick', [`${dir}/still.png`, '-resize', 'x800', '-quality', '90', `${name}-s.webp`])
  if (x.loop) {
    const n = Math.round(x.loop * 30)
    for (let i = 0; i < n; i++) { await p.evaluate(t => window.seek(t), i / 30); await p.screenshot({ path: `${dir}/${String(i).padStart(4, '0')}.png`, clip }) }
    execFileSync('ffmpeg', ['-v', 'error', '-y', '-framerate', '30', '-i', `${dir}/%04d.png`, '-vf', 'scale=-2:880:flags=lanczos', '-c:v', 'libx264', '-crf', process.env.CRF ?? '20', '-preset', 'slow', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', `${name}.mp4`])
  }
  await p.close(); console.log('ok', x.id, x.loop ? 'loop' : 'still')
}))
await b.close()
writeFileSync(`studio/out/${project}.json`, JSON.stringify(list.map(({ id, w, h, alt, loop }) => ({ id, w, h, alt, loop: !!loop })), null, 1))
