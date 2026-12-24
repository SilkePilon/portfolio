import 'server-only'

const foreign = (req: Request) => { const from = req.headers.get('sec-fetch-site'); return from != null && from !== 'same-origin' && from !== 'none' }

export async function human(req: Request): Promise<boolean> {
  if (foreign(req)) return false
  return true
}
export async function readJson(req: Request, max: number): Promise<{ body: Record<string, unknown> } | 'too_long' | null> {
  if (!/^application\/json\b/i.test(req.headers.get('content-type') ?? '')) return null
  if (Number(req.headers.get('content-length') ?? 0) > max) return 'too_long'
  const reader = req.body?.getReader()
  if (!reader) return null
  const parts: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.length
    if (size > max) { await reader.cancel().catch(() => {}); return 'too_long' }
    parts.push(value)
  }
  try { const v = JSON.parse(Buffer.concat(parts).toString('utf8')); return v && typeof v === 'object' && !Array.isArray(v) ? { body: v } : null } catch { return null }
}
