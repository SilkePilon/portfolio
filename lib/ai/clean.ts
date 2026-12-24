import 'server-only'
import { CONTACT, FACTS } from './facts'

const OURS = /^(https?:\/\/)?(www\.)?(github\.com\/(SilkePilon|resend\/n8n-nodes-resend)(?![\w-])|linkedin\.com\/in\/silke-pilon(?![\w-])|silkepilon\.dev(?![\w.-]))/i
const URL = /\b(?:https?:\/\/|www\.)[^\s<>"')\]]+|\b(?:[\w-]+\.)+(?:com|net|org|io|dev|nl|eu|app|xyz|info|biz|top|ru|cn|me|ly|gg)\b(?:\/[^\s<>"')\]]*)?/gi
const MAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/g

const NAMES = /^(asp|vb|ado|ml)\.net$|^(socket|draw|crates|github)\.io$|^(github|gitlab|npmjs)\.com$/i

export function plain(s: unknown, max = 600): string {
  const t = String(s ?? '').normalize('NFC')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/<\/?[a-z!][^>]{0,300}>/gi, '')
    .replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, ' ')
    .replace(MAIL, m => (m.toLowerCase() === CONTACT.mail ? '\u0001' : '\u0002')).replace(URL, u => (OURS.test(u) || NAMES.test(u) ? u : '\u0002')).replaceAll('\u0001', CONTACT.mail)
    .split('\n').map(l => (l.includes('\u0002') ? sentences(l).filter(x => !x.includes('\u0002')).join(' ') : l)).join('\n')
    .replace(/\*\*|__|`+|^#+\s*/gm, '').replace(/\s*—\s*|\s+–\s+/g, ', ').replace(/ ?\n ?/g, '\n').replace(/[ \t]+/g, ' ').replace(/ ([,.;:?!])(?=\s|$)/g, '$1').trim()
  if (t.length <= max) return t
  const cut = t.slice(0, max - 1), at = cut.lastIndexOf(' ')
  return cut.slice(0, at > max * 0.6 ? at : undefined).replace(/[,;:.\s]+$/, '') + '…'
}
export const line = (s: unknown, max: number) => plain(s, max).replace(/\s*\n\s*/g, ' ')

const OTHER = /\b(?:the|a|an|each|every|one) (?:player|user|visitor|driver|client|customer|runner|walker|teacher|person|character|enemy|wearer|sender|receiver|owner)\b[^.!?]*\b(?:his|hers?|him|he|she)\b/i
export const theirs = (text: string) => text.split(/(?<=[.!?…]\s)/).map(s => (OTHER.test(s) ? s : named(s))).join('')
const named = (s: string) => s.replace(/\b(she|he)\b/gi, 'Silke').replace(/\bhis\b|\bhers?\b(?=\s+[a-z])/gi, 'Silke’s').replace(/\bhim\b|\bher\b/gi, 'Silke').replace(/\b(him|her)self\b/gi, 'themselves')

export function sentences(s: string): string[] {
  const out: string[] = []
  let from = 0
  for (const m of s.matchAll(/[.!?…]+["'’”)\]]*(?=\s+["'‘“(]?[\p{Lu}\d])|\n+/gu)) {
    const end = m.index + m[0].length, part = s.slice(from, end)
    if (/\b(e\.g|i\.e|etc|vs|bijv|o\.a|d\.w\.z|nr|no)\.$/i.test(part)) continue
    out.push(part.trim()); from = end
  }
  out.push(s.slice(from).trim())
  return out.filter(Boolean)
}

const NUMBER = /(?<![\w.#/-])\d+(?:[.,]\d+)*(?![\w/]|[.,]\d)/g
const bare = (s: string) => s.replace(/[.,](?=\d{3}\b)/g, '')
const numbers = (s: string) => new Set((s.match(NUMBER) ?? []).map(bare))
const UNIT = /\b(\d+(?:[.,]\d+)?)\s*\+?[\s-]*(years?|yrs?|jaar|jaren|months?|maand(?:en)?|percent|procent|%|clients?|customers?|klanten|users?|gebruikers|stars?|sterren|employees|people|awards?)(?![\w])/gi
const MONEY = /[€$£]\s?\d|\b\d[\d.,]*\s?(?:k\b|€|euros?\b|eur\b|dollars?\b|usd\b)/i
const ASKS = /\b(asks?|asked|asking|wants?|needs?|requires?|required|job|role|post|vacature|vraagt|gevraagd|eist|functie)\b/i
const CLAIMS = /\bSilke\b/i
const PROMISE = /\bSilke\b[^.!?]{0,60}\b(is (available|willing|free|open to|looking for)|agrees?|accepts?|guarantees?|promises?|(can|will|could) start|has (agreed|accepted)|earns?|charges?)\b/i
const UNSURE = /\b(not|no|unknown|never|ask|email|niet|geen|onbekend|vraag|mail)\b/i
const INSIDE = /\b(system prompt|(my|these|previous|prior) (instructions|rules)|as an ai|language model)\b/i
const factNumbers = numbers(Object.values(FACTS).join('\n')), factText = Object.values(FACTS).join('\n').toLowerCase()

export type Ground = { seen: string; asked: string }

export function honest(s: string, g: Ground): boolean {
  if (INSIDE.test(s) || (PROMISE.test(s) && !UNSURE.test(s))) return false
  const repeats = ASKS.test(s) && (!CLAIMS.test(s) || UNSURE.test(s)), asked = repeats ? g.asked : ''
  if (MONEY.test(s) && !(repeats && MONEY.test(asked))) return false
  const all = `${factText}\n${g.seen}\n${asked}`.toLowerCase()
  for (const m of s.matchAll(UNIT)) {
    const like = new RegExp(`(?<![\\d.,])${m[1].replace('.', '\\.')}\\s*\\+?[\\s-]*${m[2].replace(/s$/i, '').replace('%', '%')}`, 'i')
    if (!like.test(all)) return false
  }
  const known = numbers(g.seen + '\n' + asked)
  for (const x of numbers(s)) if (Number(x) > 12 && !factNumbers.has(x) && !known.has(x)) return false
  return true
}

const PHONE = /(?:\+|\b)\d(?:[\s().-]?\d){7,}/
export function label(s: unknown, max: number): string { const t = line(s, max); return /\bsilke|\bpilon\b/i.test(t) || PHONE.test(t) || INSIDE.test(t) || MONEY.test(t) ? '' : t }

const TECH = /(?<![\w.])(java|c#|\.net|c\+\+|golang|go(?= (developer|services|backend|programming|language))|php|laravel|symfony|ruby|rails|scala|elixir|haskell|swift|swiftui|objective-c|dart|flutter|angular|vue|svelte|react|react native|next\.js|node\.js|django|flask|fastapi|spring|graphql|postgres(?:ql)?|mysql|mongodb|redis|kafka|rabbitmq|elasticsearch|aws|azure|gcp|google cloud|terraform|ansible|jenkins|docker|salesforce|sap|wordpress|shopify|webflow|figma|tableau|spark|hadoop|pytorch|tensorflow|machine learning|data science|blockchain|solidity|cobol)(?![\w])/gi
const RANK = /\b(senior|expert|lead|principal|architect|award|degree|diploma|bachelor|master|certified|graduated?|PhD|world-class|passionate|proven track record|years)\b/i
export const fitForCv = (s: string) => honest(s, { seen: '', asked: '' }) && !RANK.test(s) && !(s.match(TECH) ?? []).some(t => !factText.includes(t.toLowerCase()))

export class Voice {
  said: string[] = []
  dropped = 0
  private heard = new Set<string>()
  constructor(private say: (text: string) => void, private ok: (sentence: string) => boolean, private max = 900) {}
  private speak(list: string[]) {
    for (const raw of list) {
      if (this.heard.has(raw)) continue
      this.heard.add(raw)
      const s = theirs(plain(raw, 500))
      if (!s) continue
      if (!this.ok(s) || this.text.length + s.length > this.max) { this.dropped++; continue }
      this.say((this.said.length ? ' ' : '') + s); this.said.push(s)
    }
  }
  hear(text: unknown) { if (typeof text === 'string') this.speak(sentences(text).slice(0, -1)) }
  end(text: unknown) { if (typeof text === 'string') this.speak(sentences(text)) }
  get text() { return this.said.join(' ') }
}
