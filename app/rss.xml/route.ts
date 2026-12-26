import { posts } from '@/lib/blog/posts'
import { feed, html } from '@/lib/blog/post'
import { SITE } from '@/lib/site'

export const dynamic = 'force-static'
export async function GET() {
  const all = await Promise.all((await posts()).slice(0, 30).map(async post => ({ post, html: await html(post.body) })))
  return new Response(feed(SITE, all), { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8', 'Cache-Control': 'public, max-age=1800' } })
}
