import 'server-only'
import { createHighlighterCore, type HighlighterCore, type LanguageRegistration, type ThemeRegistration } from '@shikijs/core'
import { createJavaScriptRegexEngine } from '@shikijs/engine-javascript'
import type { CodeKind, CodeMark } from './types'

const LANGUAGES: Record<string, () => Promise<{ default: LanguageRegistration[] }>> = {
  bash: () => import('@shikijs/langs/shellscript'), c: () => import('@shikijs/langs/c'), cpp: () => import('@shikijs/langs/cpp'), css: () => import('@shikijs/langs/css'), docker: () => import('@shikijs/langs/docker'),
  glsl: () => import('@shikijs/langs/glsl'), graphql: () => import('@shikijs/langs/graphql'), html: () => import('@shikijs/langs/html'), java: () => import('@shikijs/langs/java'), javascript: () => import('@shikijs/langs/javascript'),
  json: () => import('@shikijs/langs/json'), jsx: () => import('@shikijs/langs/jsx'), just: () => import('@shikijs/langs/just'), kotlin: () => import('@shikijs/langs/kotlin'), make: () => import('@shikijs/langs/make'),
  markdown: () => import('@shikijs/langs/markdown'), mdx: () => import('@shikijs/langs/mdx'), nix: () => import('@shikijs/langs/nix'), python: () => import('@shikijs/langs/python'), rust: () => import('@shikijs/langs/rust'),
  sql: () => import('@shikijs/langs/sql'), swift: () => import('@shikijs/langs/swift'), systemd: () => import('@shikijs/langs/systemd'), terraform: () => import('@shikijs/langs/terraform'), toml: () => import('@shikijs/langs/toml'),
  tsx: () => import('@shikijs/langs/tsx'), typescript: () => import('@shikijs/langs/typescript'), wgsl: () => import('@shikijs/langs/wgsl'), yaml: () => import('@shikijs/langs/yaml'),
}

const KINDS: Record<CodeKind, string[]> = {
  punctuation: ['punctuation', 'meta.brace', 'keyword.operator', 'storage.type.function.arrow'],
  keyword: ['keyword', 'storage', 'variable.language', 'constant.language.import-export-all', 'entity.name.tag', 'keyword.operator.new', 'keyword.operator.expression', 'keyword.operator.logical.python', 'support.type.primitive', 'markup.heading', 'keyword.control.at-rule', 'punctuation.definition.keyword.css'],
  string: ['string', 'punctuation.definition.string', 'constant.other.symbol', 'markup.inline.raw', 'markup.fenced_code', 'constant.character.escape', 'string.unquoted'],
  number: ['constant.numeric', 'constant.language', 'constant.other.color', 'keyword.other.unit', 'constant.other.caps', 'variable.other.constant.wgsl', 'support.constant', 'punctuation.definition.constant.css'],
  function: ['entity.name.function', 'support.function', 'entity.other.attribute-name', 'support.type.property-name', 'entity.name.tag.yaml', 'variable.other.key.toml', 'support.type.property-name.toml', 'meta.function-call.generic.python', 'markup.underline.link', 'variable.parameter.function-call.python'],
  type: ['entity.name.type', 'entity.name.class', 'entity.other.inherited-class', 'support.type', 'support.class', 'entity.name.namespace', 'entity.name.type.lifetime', 'punctuation.definition.lifetime'],
  comment: ['comment', 'punctuation.definition.comment', 'string.quoted.docstring', 'markup.quote'],
  plain: ['punctuation.definition.template-expression', 'meta.template.expression', 'meta.embedded', 'source.css entity.name.tag.reference', 'string variable', 'meta.interpolation'],
}
const names = Object.keys(KINDS) as CodeKind[], colour = (i: number) => '#' + (i + 1).toString(16).padStart(6, '0').toUpperCase()
const theme: ThemeRegistration = { name: 'kinds', type: 'dark', fg: colour(names.indexOf('plain')), bg: '#000000', settings: names.map((k, i) => ({ scope: KINDS[k], settings: { foreground: colour(i) } })) }

let made: Promise<HighlighterCore> | null = null
const highlighter = () => made ??= createHighlighterCore({ engine: createJavaScriptRegexEngine(), themes: [theme], langs: [] })

export async function marks(file: string, language: string, from: number, shown: string[]): Promise<CodeMark[][] | null> {
  if (!Object.hasOwn(LANGUAGES, language)) return null
  try {
    const h = await highlighter()
    await h.loadLanguage(LANGUAGES[language]())
    const text = file.split('\n').slice(0, from - 1 + shown.length).join('\n').replaceAll('\t', '  '), lines = h.codeToTokensBase(text, { lang: language === 'bash' ? 'shellscript' : language, theme: 'kinds' }).slice(from - 1)
    return shown.map((line, i) => {
      const tokens = lines[i] ?? [], whole = tokens.map(t => t.content).join(''), start = whole.indexOf(line), out: CodeMark[] = []
      if (start < 0) return []
      let at = -start
      for (const t of tokens) {
        const a = Math.max(0, at), b = Math.min(line.length, at += t.content.length)
        if (b <= a) continue
        const last = out.at(-1), kind = names[parseInt(t.color?.slice(1) ?? '0', 16) - 1] ?? 'plain'
        if (last && (last[1] === kind || !line.slice(a, b).trim())) last[0] += b - a
        else out.push([b - a, kind])
      }
      return out
    })
  } catch { made = null; return null }
}
