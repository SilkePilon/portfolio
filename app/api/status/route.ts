import { status } from '@/lib/status'
export const dynamic = 'force-dynamic'
export async function GET() {
  return Response.json(await status(), { headers: { 'Cache-Control': 'public, max-age=0, s-maxage=30, stale-while-revalidate=30' } })
}
