export const SITE = process.env.SITE_URL ?? 'https://silkepilon.dev'
export const RSS = { 'application/rss+xml': [{ url: '/rss.xml', title: 'Silke Pilon' }] }
export type Page = 'home' | 'work' | 'blog'
export const pageOf = (path: string): Page => (path === '/work' ? 'work' : path === '/blog' || path.startsWith('/blog/') ? 'blog' : 'home')
