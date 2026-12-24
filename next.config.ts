import type { NextConfig } from 'next'

const headers = [
  ['Content-Security-Policy', "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self' mailto:"],
  ['X-Content-Type-Options', 'nosniff'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
].map(([key, value]) => ({ key, value }))
const day = [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }]

const config: NextConfig = {
  output: 'standalone',
  devIndicators: false,
  allowedDevOrigins: ['127.0.0.1'],
  reactStrictMode: true,
  poweredByHeader: false,
  headers: async () => [
    { source: '/:path*', headers },
    { source: '/:folder(work|dials|me|tiles)/:file(.+\\.\\w+)', headers: day },
  ],
  outputFileTracingRoot: import.meta.dirname,
  outputFileTracingIncludes: { '/api/ask': ['./lib/ai/data/**'] },
  turbopack: { root: import.meta.dirname },
}
export default config
