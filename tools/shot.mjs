import { chromium } from 'playwright-core'
export const open = (o = {}) => chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome', args: ['--headless=new', ...(process.env.ANGLE !== 'vk' ? ['--use-angle=gl-egl'] : ['--use-angle=vulkan', '--enable-features=Vulkan']), '--ignore-gpu-blocklist', '--enable-gpu', '--autoplay-policy=no-user-gesture-required'], ...o })
if (process.argv[1].endsWith('shot.mjs')) {
  const [, , path, out, w = 1440, h = 900, dpr = 2, js] = process.argv
  const b = await open(), p = await b.newPage({ viewport: { width: +w, height: +h }, deviceScaleFactor: +dpr })
  p.on('console', m => ['error', 'warning'].includes(m.type()) && console.log(m.type(), m.text().slice(0, 400))); p.on('pageerror', e => console.log('PAGE', String(e).slice(0, 600)))
  await p.goto((process.env.SITE ?? 'http://127.0.0.1:4400') + path, { waitUntil: 'load' })
  await p.waitForFunction(() => document.title === 'ready' || document.querySelector('main[data-ready=true]'), null, { timeout: 25000 }).catch(() => console.log('not ready'))
  if (js) console.log(await p.evaluate(js))
  await p.waitForTimeout(250); await p.screenshot({ path: out }); await b.close()
}
