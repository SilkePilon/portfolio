import { readdirSync, readFileSync } from 'node:fs'
import { expect, test } from 'vitest'
import { boardLines, day, feed, html, newest, parse, type Post } from '@/lib/blog/post'

const file = (head: string, body = 'Hi.') => `---\n${head}\n---\n\n${body}\n`
const GOOD = 'title: A post\nsummary: What it says.\ndate: 2026-12-26'
const post = (o: Partial<Post> = {}): Post => ({ ...parse('a-post', file(GOOD)), ...o })

test('a post is a head and a text', () => {
  expect(parse('a-post', file(GOOD))).toEqual({ slug: 'a-post', title: 'A post', summary: 'What it says.', date: '2026-12-26', board: 'A post', draft: false, body: 'Hi.' })
  expect(parse('a-post', file('title: "Rust: why"\nsummary: \'Yes\'\ndate: 2026-01-02\nboard: Short\ndraft: true').replaceAll('\n', '\r\n'))).toMatchObject({ title: 'Rust: why', summary: 'Yes', board: 'Short', draft: true })
  expect(parse('a-post', file(GOOD, 'One\n\n---\n\nTwo')).body).toBe('One\n\n---\n\nTwo')
})
test('a mistake in a post is named with its file', () => {
  for (const [slug, text, say] of [
    ['a-post', 'Just text', 'has to start with a block'], ['A Post', file(GOOD), 'small letters'], ['a-post', file('title: A\ndate: 2026-12-26'), 'summary is missing'],
    ['a-post', file(GOOD.replace('2026-12-26', '2026-02-30')), 'date has to be a day'], ['a-post', file(GOOD.replace('2026-12-26', '26-12-2026')), 'date has to be a day'], ['a-post', file(GOOD + '\ntags: rust'), '"tags: rust" is not one of'],
  ]) { expect(() => parse(slug, text)).toThrow(say); expect(() => parse(slug, text)).toThrow(`content/blog/${slug}.md`) }
})
test('every post in the repo can be read', () => {
  const all = readdirSync('content/blog').filter(f => f.endsWith('.md')); expect(all.length).toBeGreaterThan(0)
  for (const f of all) expect(() => parse(f.slice(0, -3), readFileSync('content/blog/' + f, 'utf8'))).not.toThrow()
})
test('newest first, and the board shows titles or the date', () => {
  const old = post({ slug: 'old', date: '2026-01-01', board: 'Old' }), fresh = post({ slug: 'fresh', date: '2027-01-01', board: 'Fresh' })
  expect([old, fresh].sort(newest)).toEqual([fresh, old])
  expect(day('2026-12-06')).toBe('6 December 2026')
  expect(boardLines([])).toEqual(['First post soon']); expect(boardLines([old])).toEqual(['Old', '1 January 2026']); expect(boardLines([fresh, old])).toEqual(['Fresh', 'Old']); expect(boardLines(Array(9).fill(old))).toHaveLength(5)
})
test('Markdown becomes safe HTML', async () => {
  expect(await html('[a](/work) [b](https://x.dev/?a=1&b=2 "T")')).toBe('<p><a href="/work">a</a> <a href="https://x.dev/?a=1&amp;b=2" title="T" target="_blank" rel="noreferrer">b</a></p>\n')
  expect(await html('![a "b"](/i.png)')).toBe('<p><img src="/i.png" alt="a &quot;b&quot;" loading="lazy" decoding="async"></p>\n')
  expect(await html('```ts\na < b\n```')).toBe('<pre tabindex="0"><code>a &lt; b</code></pre>\n')
  expect(await html('```rs\nfn a\n```', async (code, l) => [[[l + '<', 'keyword'], [code, 'plain']]])).toBe('<pre tabindex="0"><code><span data-k="keyword">rust&lt;</span>fn a</code></pre>\n')
})
test('the feed escapes text and makes every address whole', () => {
  const x = feed('https://silkepilon.dev', [{ post: post({ title: 'A & <b>' }), html: '<a href="/work">w</a><img src="/i.png"><a href="//cdn.x">c</a>]]>' }])
  expect(x).toContain('<title>A &amp; &lt;b&gt;</title>'); expect(x).toContain('<guid isPermaLink="true">https://silkepilon.dev/blog/a-post</guid>'); expect(x).toContain('<pubDate>Sat, 26 Dec 2026 08:00:00 GMT</pubDate>')
  expect(x).toContain('<a href="https://silkepilon.dev/work">w</a><img src="https://silkepilon.dev/i.png"><a href="//cdn.x">c</a>]]]]><![CDATA[>]]></content:encoded>')
  expect(x).toContain('<atom:link href="https://silkepilon.dev/rss.xml" rel="self"'); expect(feed('https://silkepilon.dev', [])).not.toContain('lastBuildDate')
})
