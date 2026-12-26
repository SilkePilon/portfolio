import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Back } from '@/components/icons'
import { day } from '@/lib/blog/post'
import { article, posts } from '@/lib/blog/posts'
import { RSS } from '@/lib/site'

type Props = { params: Promise<{ slug: string }> }
export const dynamicParams = false
export const generateStaticParams = async () => (await posts()).map(p => ({ slug: p.slug }))
const find = async ({ params }: Props) => { const { slug } = await params; return (await posts()).find(p => p.slug === slug) ?? notFound() }

export async function generateMetadata(props: Props): Promise<Metadata> {
  const p = await find(props)
  return {
    title: `${p.title}, Silke Pilon`, description: p.summary, alternates: { canonical: '/blog/' + p.slug, types: RSS },
    openGraph: { type: 'article', title: p.title, description: p.summary, publishedTime: p.date, authors: ['Silke Pilon'], images: [{ url: '/me/share.png', width: 1200, height: 630 }] },
  }
}

export default async function Post(props: Props) {
  const p = await find(props)
  return <>
    <header><Link href="/blog" scroll={false} className="round" data-b="back" aria-label="Back to the blog"><Back /></Link><h1><span data-b="head">{p.title}</span></h1></header>
    <article data-b="article"><time dateTime={p.date}>{day(p.date)}</time><div dangerouslySetInnerHTML={{ __html: await article(p.body) }} /></article>
    <footer><a href="/rss.xml" data-b="feed">RSS feed</a></footer>
  </>
}
