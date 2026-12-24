import { readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import type { NextRequest } from 'next/server'
import { exchange, HOME } from '@/lib/spotify'
export async function GET(req: NextRequest) {
  if (process.env.NODE_ENV !== 'development') return new Response('Not found', { status: 404 })
  const q = req.nextUrl.searchParams, state = req.cookies.get('spotify_state')?.value
  if (!q.get('code') || !state || state !== q.get('state')) return new Response('This link is not valid any more. Start again at /api/music/connect.', { status: 400 })
  const r = await exchange({ grant_type: 'authorization_code', code: q.get('code')!, redirect_uri: HOME + '/api/music/callback' })
  if (!r.ok) return new Response('Spotify said no (' + r.status + '). Check the client id, the secret and the redirect address in the Spotify dashboard.', { status: 502 })
  const d = await r.json() as { refresh_token: string }, file = join(process.cwd(), '.env.local')
  const old = (await readFile(file, 'utf8').catch(() => '')).split('\n').filter(l => l && !l.startsWith('SPOTIFY_REFRESH_TOKEN=') && !l.startsWith('SPOTIFY_CONNECTED='))
  await writeFile(file, [...old, 'SPOTIFY_REFRESH_TOKEN=' + d.refresh_token, 'SPOTIFY_CONNECTED=' + new Date().toISOString().slice(0, 10), ''].join('\n'), { mode: 0o600 })
  return new Response('Connected. You can close this page. Connect again within 180 days, Spotify ends it after that.')
}
