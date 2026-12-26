import { preload } from 'react-dom'
import { Site } from '@/components/Site'
import { Waiting } from '@/components/Waiting'
import { accentOf, paints } from '@/lib/accents'
import { boardLines } from '@/lib/blog/post'
import { posts } from '@/lib/blog/posts'
import { before } from '@/lib/light'
import './site.css'

const fonts = [new URL('@fontsource-variable/host-grotesk/files/host-grotesk-latin-wght-normal.woff2', import.meta.url), new URL('@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2', import.meta.url)]

export default async function Layout({ children }: { children: React.ReactNode }) {
  for (const f of fonts) preload(String(f), { as: 'font', type: 'font/woff2', crossOrigin: 'anonymous' })
  const root = Object.entries(paints(accentOf(null))).map(([k, v]) => `${k}:${v}`).join(';')
  return <><style>{`:root{${root}}`}</style><script dangerouslySetInnerHTML={{ __html: before }} /><Waiting /><Site board={boardLines(await posts())}>{children}</Site></>
}
