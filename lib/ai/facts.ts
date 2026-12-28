import 'server-only'
import { contributions, links, resend } from '../facts'
import { say, until, year } from '../activity'
import { PROJECTS, type ProjectId } from './projects'

const n = (x: number) => x.toLocaleString('en')
const about = {
  who: 'Silke Pilon is a software developer in the Netherlands. On GitHub since April 2020 as SilkePilon.',
  interests: 'Interests: photography, nature, scouting, drones, 3D printing.',
  resend: `Contractor at Resend. Maintains Resend’s official n8n node (resend/n8n-nodes-resend). First pull request ${resend.first}. ${resend.prs} merged pull requests and ${resend.commits} commits, the most of any contributor. About ${resend.downloads} npm downloads a month.`,
  freelance: 'Freelance: websites and web apps for clients, among them Usance Interieurs (interior design) and Groepshike, a scouting hike at HIT Harderwijk.',
  worked: 'Has worked with n8n, Resend, Swisslog Healthcare, GitButler and Landstede. What the work for Swisslog Healthcare, GitButler and Landstede was is not known here.',
  study: 'Student at Windesheim, a university of applied sciences.',
  year: `${n(contributions)} contributions on GitHub in ${year}, up to ${say(until)}.`,
  blog: 'Writes a blog at silkepilon.dev/blog about what they learn while building things. It has an RSS feed at silkepilon.dev/rss.xml. Which posts there are is not known here.',
  contact: `Contact: ${links.mail}, github.com/SilkePilon, linkedin.com/in/silke-pilon, silkepilon.dev.`,
} as const
const more: Partial<Record<ProjectId, string>> = {
  opengaussian: 'Written with GTK4. Own GPU renderer in wgpu and Vulkan. Runs fully on your own machine. The building in the screenshots is Radio Kootwijk.',
  wayfarer: 'Written with GTK4. 10 stars.',
  homelab: 'Kubernetes with Argo CD. The machines sit in a KWS Rack v2, a 3D-printed 10-inch rack designed by KWS Labs. Whether the sites and tools on it are up is public at status.silkepilon.dev.',
  chimney: 'Drawn with build123d. 102 x 102 x 186 mm, 280 g of PETG.',
  storagebot: '6 stars.',
}
export const FACTS: Record<string, string> = {
  ...about,
  ...Object.fromEntries(PROJECTS.map(p => [p.id, `${p.name}${p.year || p.language ? ` (${[p.year, p.language].filter(Boolean).join(', ')})` : ''}: ${p.line} ${more[p.id] ?? ''}`.trim()])),
}
export const SHEET = Object.entries(FACTS).map(([k, v]) => `fact:${k} | ${v}`).join('\n')
export const UNKNOWN = 'Not known here: age, address, phone number, salary or rate, availability or start date, study programme and year, diplomas, dates of the contract at Resend, years of experience, private life, pronouns, which languages Silke speaks, and anything about other people.'

export const SKILLS = {
  rust: { name: 'Rust', from: ['OpenGaussian', 'RackScreen', 'Wayfarer', 'windesheim-mcp', 'OpenMicro'] },
  typescript: { name: 'TypeScript', from: ['Windesheim Readers', 'KnowledgeBook', 'Tide', 'StorageBot'] },
  react: { name: 'React', from: ['Windesheim Readers', 'RackScreen'] },
  python: { name: 'Python', from: ['Chimney 80'] },
  kotlin: { name: 'Kotlin', from: ['Windesheim for Wear OS'] },
  n8n: { name: 'n8n nodes', from: ['Resend'] },
  web: { name: 'Websites and web apps', from: ['Usance Interieurs', 'Groepshike'] },
  gtk: { name: 'GTK4 desktop apps', from: ['OpenGaussian', 'Wayfarer'] },
  gpu: { name: 'GPU rendering with wgpu and Vulkan', from: ['OpenGaussian'] },
  kubernetes: { name: 'Kubernetes', from: ['Homelab', 'RackScreen'] },
  gitops: { name: 'Argo CD, everything defined in Git', from: ['Homelab'] },
  pi: { name: 'Raspberry Pi', from: ['RackScreen', 'Homelab', 'Chimney 80'] },
  mcp: { name: 'MCP servers', from: ['windesheim-mcp'] },
  models: { name: 'Apps built on AI models', from: ['KnowledgeBook'] },
  wearos: { name: 'Wear OS', from: ['Windesheim for Wear OS'] },
  print: { name: '3D printing and CAD in code', from: ['Chimney 80'] },
} as const
export type SkillId = keyof typeof SKILLS
export const SKILL_IDS = Object.keys(SKILLS) as [SkillId, ...SkillId[]]

export const CONTACT = { mail: links.mail, github: links.github, linkedin: links.linkedin, site: 'https://silkepilon.dev' }
export const RESEND_REPO = links.n8n
