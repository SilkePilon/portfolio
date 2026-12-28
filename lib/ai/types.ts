import type { UIMessage } from 'ai'
import type { Drawing, Spot, Sticker } from '../stickers'
import type { Kind, Language, ProjectId } from './projects'

export type { Drawing, Shape, Spot, Sticker } from '../stickers'
export type { Kind, Language, Project, ProjectId } from './projects'

export type AskKind =
  | 'facts'
  | 'fit'
  | 'code'
  | 'cv'
  | 'draw'
  | 'control'
  | 'page'
  | 'outside'

export type Proof = { label: string; url: string | null }

export type FitRow = {
  need: string
  match: 'yes' | 'partly' | 'no'
  note: string
  proof: Proof[]
}
export type FitTable = { role: string; company: string | null; rows: FitRow[] }

export type CodeKind = 'plain' | 'keyword' | 'string' | 'number' | 'function' | 'type' | 'comment' | 'punctuation'
export type CodeMark = [length: number, kind: CodeKind]

export type CodeExcerpt = {
  repo: string
  path: string
  language: string
  from: number
  to: number
  lines: string[]
  marks: CodeMark[][] | null
  url: string
  why: string
}

export type CV = {
  name: string
  role: string
  summary: string
  work: { what: string; where: string; when: string | null; lines: string[] }[]
  projects: { id: ProjectId; name: string; year: number | null; language: Language | null; line: string; url: string }[]
  skills: { name: string; from: string[] }[]
  contact: { mail: string; github: string; linkedin: string; site: string }
}
export type EmailDraft = { to: string; subject: string; body: string; href: string }

export type SealedDrawing = { drawing: Drawing; seal: string }

export type PoleItem = 'blog' | 'contact' | 'work' | 'resend' | 'signal' | 'status' | 'git' | 'music' | 'ask'
export type SiteAction =
  | { do: 'light'; to: 'day' | 'night' }
  | { do: 'sound'; on: boolean }
  | { do: 'open'; page: 'work' | 'home' | 'blog' }
  | { do: 'scroll'; project: ProjectId }
  | { do: 'filter'; language: Language | null; kind: Kind | null }
  | { do: 'point'; at: PoleItem }

export type SavedPage = {
  id: string
  title: string
  text: string
  projects: ProjectId[]
  fit: FitTable | null
  cv: CV | null
  made: string
  expires: string
}
export type PageLink = { id: string; path: string; title: string; expires: string }

export type Step = { label: string; state: 'busy' | 'done' }

export type ErrorCode =
  | 'not_connected'
  | 'bad_request'
  | 'too_long'
  | 'busy'
  | 'visitor_hour'
  | 'visitor_day'
  | 'budget_day'
  | 'budget_month'
  | 'blocked'
  | 'timeout'
  | 'failed'

export type AskError = { code: ErrorCode; say: string; retry: number | null }

export type Left = { hour: number; day: number }
export type AskState = { on: boolean; left: Left; error: AskError | null }

export type AskData = {
  kind: { kind: AskKind }
  step: Step
  fit: FitTable
  code: CodeExcerpt
  cv: CV
  email: EmailDraft
  drawing: SealedDrawing
  action: SiteAction
  projects: { ids: ProjectId[] }
  page: PageLink
  sources: { list: Proof[] }
  problem: AskError
  left: Left
}
export type AskMessage = UIMessage<never, AskData>
export type AskPart = AskMessage['parts'][number]

export type AskRequest = { talk: string; text: string }

export type StickerPost = SealedDrawing & { name: string | null; spot: Spot }
export type StickerErrorCode =
  | 'bad_request'
  | 'not_ours'
  | 'bad_name'
  | 'refused'
  | 'unchecked'
  | 'wait'
  | 'day'
  | 'twice'
  | 'not_found'
  | 'wrong_key'
  | 'blocked'
  | 'failed'
export type StickerError = { code: StickerErrorCode; say: string; retry: number | null }
export type StickerPosted = { sticker: Sticker; key: string }
export type StickerList = { stickers: Sticker[] }
