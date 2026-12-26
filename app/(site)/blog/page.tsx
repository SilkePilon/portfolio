import type { Metadata } from 'next'
import Link from 'next/link'
import { Back } from '@/components/icons'
import { day } from '@/lib/blog/post'
import { posts } from '@/lib/blog/posts'
import { RSS } from '@/lib/site'

export const metadata: Metadata = { title: 'Blog, Silke Pilon', description: 'What I learn while building things.', alternates: { canonical: '/blog', types: RSS } }

export default async function Blog() {
  const all = await posts()
  return <>
    <header><Link href="/" className="round" data-b="back" aria-label="Back to the start"><Back /></Link><h1><span data-b="head">Blog</span></h1></header>
    {all.length ? <ul>{all.map(p => <li key={p.slug} data-b="row"><Link href={'/blog/' + p.slug} scroll={false}><b>{p.title}</b><time dateTime={p.date}>{day(p.date)}</time><span>{p.summary}</span></Link></li>)}</ul> : <p className="none">Nothing here yet.</p>}
    <div className="bench-spot" />
    <footer><a href="/rss.xml" data-b="feed">RSS feed</a></footer>
  </>
}
