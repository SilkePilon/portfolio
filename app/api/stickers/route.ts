import { human } from '@/lib/ai/guard'
import { pickModels } from '@/lib/ai/models'
import { post, remove, wall, type WallDeps } from '@/lib/ai/stickers'
import { store } from '@/lib/ai/store'

export const maxDuration = 20
const deps = (): WallDeps => ({ models: pickModels(), store: store(), human, admin: process.env.STICKER_ADMIN_KEY, log: console.info })

export const dynamic = 'force-dynamic'
export const GET = (req: Request) => wall(deps())
export const POST = (req: Request) => post(req, deps())
export const DELETE = (req: Request) => remove(req, deps())
