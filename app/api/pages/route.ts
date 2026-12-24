import { removePage } from '@/lib/ai/pages'
import { store } from '@/lib/ai/store'

export const dynamic = 'force-dynamic'
export const DELETE = (req: Request) => removePage(req, store(), process.env.STICKER_ADMIN_KEY)
