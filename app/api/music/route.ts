import { music } from '@/lib/spotify'
export const dynamic = 'force-dynamic'
export async function GET() {
  return Response.json(await music(), { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=5, stale-while-revalidate=10' } })
}
