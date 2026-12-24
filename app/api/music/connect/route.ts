import { randomBytes } from 'node:crypto'
import { SCOPES, HOME } from '@/lib/spotify'
export async function GET() {
  if (process.env.NODE_ENV !== 'development') return new Response('Not found', { status: 404 })
  const id = process.env.SPOTIFY_CLIENT_ID
  if (!id || !process.env.SPOTIFY_CLIENT_SECRET) return new Response('Add SPOTIFY_CLIENT_ID and SPOTIFY_CLIENT_SECRET to .env.local first.', { status: 400 })
  const state = randomBytes(16).toString('hex')
  const to = 'https://accounts.spotify.com/authorize?' + new URLSearchParams({ client_id: id, response_type: 'code', redirect_uri: HOME + '/api/music/callback', scope: SCOPES, state })
  return new Response(null, { status: 302, headers: { Location: to, 'Set-Cookie': `spotify_state=${state}; HttpOnly; SameSite=Lax; Path=/api/music; Max-Age=600` } })
}
