import type { Track } from '@/engine/pole/part'

const env = () => ({ id: process.env.SPOTIFY_CLIENT_ID, secret: process.env.SPOTIFY_CLIENT_SECRET, refresh: process.env.SPOTIFY_REFRESH_TOKEN })
export const SCOPES = 'user-read-currently-playing user-read-recently-played'
export const HOME = 'http://127.0.0.1:4400'

let token = '', until = 0
let kept: { at: number; body: Music } | null = null, busy: Promise<Music> | null = null

export type Music = { connected: boolean; track: Track | null; played?: string; problem?: 'expired' | 'busy' | 'error' }

export async function exchange(form: Record<string, string>) {
  const { id, secret } = env()
  return fetch('https://accounts.spotify.com/api/token', { method: 'POST', headers: { Authorization: 'Basic ' + Buffer.from(`${id}:${secret}`).toString('base64'), 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(form), cache: 'no-store', signal: AbortSignal.timeout(6000) })
}

async function access() {
  if (token && Date.now() < until) return token
  const r = await exchange({ grant_type: 'refresh_token', refresh_token: env().refresh! })
  if (r.status === 400 || r.status === 401) throw new Error('expired')
  if (!r.ok) throw new Error('error')
  const d = await r.json() as { access_token: string; expires_in: number }
  token = d.access_token; until = Date.now() + (d.expires_in - 60) * 1000
  return token
}

type Item = { name: string; duration_ms: number; external_urls?: { spotify?: string }; artists?: { name: string }[]; album?: { name: string; images?: { url: string; width: number }[] } }
const shape = (i: Item, playing: boolean, progress: number): Track => ({
  title: i.name, artist: (i.artists ?? []).map(a => a.name).join(', '), album: i.album?.name, url: i.external_urls?.spotify,
  cover: [...(i.album?.images ?? [])].sort((a, b) => a.width - b.width).find(x => x.width >= 300)?.url ?? i.album?.images?.[0]?.url ?? null,
  playing, progress, length: i.duration_ms, at: Date.now(),
})

async function ask(): Promise<Music> {
  if (!env().id || !env().secret || !env().refresh) return { connected: false, track: null }
  try {
    const get = async (path: string) => fetch('https://api.spotify.com/v1/me/player/' + path, { headers: { Authorization: 'Bearer ' + await access() }, cache: 'no-store', signal: AbortSignal.timeout(6000) })
    const now = await get('currently-playing')
    if (now.status === 401) { token = ''; return { connected: true, track: null, problem: 'expired' } }
    if (now.status === 429) return { connected: true, track: kept?.body.track ?? null, problem: 'busy' }
    if (now.status === 200) {
      const d = await now.json() as { is_playing: boolean; progress_ms: number | null; item: Item | null; currently_playing_type: string }
      if (d.item && d.currently_playing_type === 'track') return { connected: true, track: shape(d.item, d.is_playing, d.progress_ms ?? 0) }
    }
    const old = await get('recently-played?limit=1')
    if (old.ok) { const d = await old.json() as { items: { track: Item; played_at: string }[] }; const l = d.items[0]; if (l) return { connected: true, track: shape(l.track, false, 0), played: l.played_at } }
    return { connected: true, track: null }
  } catch (e) { return { connected: true, track: null, problem: (e as Error).message === 'expired' ? 'expired' : 'error' } }
}

export async function music(): Promise<Music> {
  if (kept && Date.now() - kept.at < 5000) return kept.body
  busy ??= ask().then(body => { kept = { at: Date.now(), body }; return body }).finally(() => { busy = null })
  return busy
}
