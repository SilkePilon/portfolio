import type { Metadata, Viewport } from 'next'
import '@fontsource-variable/overpass'
import '@fontsource-variable/host-grotesk'
import '@fontsource-variable/outfit'
import { RSS, SITE } from '@/lib/site'
import './globals.css'

export const metadata: Metadata = {
  metadataBase: new URL(SITE),
  title: 'Silke Pilon', description: 'I build developer tools, mostly in Rust, TypeScript and plastic. Contractor at Resend, student at Windesheim.',
  alternates: { types: RSS },
  openGraph: { title: 'Silke Pilon', description: 'I build developer tools.', images: [{ url: '/me/share.png', width: 1200, height: 630 }] }, twitter: { card: 'summary_large_image' },
}
export const viewport: Viewport = { width: 'device-width', initialScale: 1, viewportFit: 'cover', themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#141519' }] }

export default function Root({ children }: { children: React.ReactNode }) {
  return <html lang="en" suppressHydrationWarning><body>{children}</body></html>
}
