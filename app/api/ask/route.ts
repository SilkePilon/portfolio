import { after } from 'next/server'
import { ask, state, type Deps } from '@/lib/ai/answer'
import { human } from '@/lib/ai/guard'
import { pickModels } from '@/lib/ai/models'
import { store } from '@/lib/ai/store'
import { loadWork } from '@/lib/ai/work'

export const maxDuration = 45
const deps = (): Deps => ({ models: pickModels(), store: store(), work: loadWork, human, log: console.info })

export const GET = (req: Request) => state(req, deps())
export async function POST(req: Request) {
  const { response, done } = await ask(req, deps())
  after(() => done)
  return response
}
