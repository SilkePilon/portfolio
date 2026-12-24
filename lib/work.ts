import shots from './shots.json'
import type { Shot } from '@/engine/rows'

type Entry = { key: string; name: string; line: string; tags: string[]; link: string; model: string }
const own = 'https://github.com/SilkePilon/'

const list: Entry[] = [
  { key: 'n8n', name: 'n8n node for Resend', line: 'My work at Resend: the official node that sends email from n8n. 111 merged pull requests.', tags: ['TypeScript', 'work'], link: 'https://github.com/resend/n8n-nodes-resend', model: 'n8n' },
  { key: 'splat', name: 'OpenGaussian', line: 'A Linux studio that turns photos into a 3D scene you can light, animate and export.', tags: ['Rust', 'app'], link: own + 'OpenGaussian', model: 'splat' },
  { key: 'rackscreen', name: 'RackScreen', line: 'Four round displays in my server rack that show what the cluster is doing.', tags: ['Rust', 'hardware'], link: own + 'RackScreen', model: 'rackscreen' },
  { key: 'chimney', name: 'Chimney 80', line: 'A case to 3D print that turns a Raspberry Pi 5 into a small NAS. Three parts, four screws.', tags: ['Python', 'hardware'], link: own + 'chimney80', model: 'chimney' },
  { key: 'reader', name: 'Windesheim Readers', line: 'Turns a course reader into lessons, flashcards and live quiz battles.', tags: ['TypeScript', 'app'], link: own + 'windesheim-readers', model: 'reader' },
  { key: 'rack', name: 'Homelab', line: 'Seven small computers in one Kubernetes cluster, with everything defined in Git.', tags: ['Kubernetes', 'hardware'], link: own + 'homelab', model: 'rack' },
  { key: 'watch', name: 'Windesheim for Wear OS', line: 'My timetable and the train home, on a watch.', tags: ['Kotlin', 'app'], link: own + 'windesheim-wearos', model: 'watch' },
  { key: 'book', name: 'KnowledgeBook', line: 'Describe a step in words and an AI writes the node for your Minecraft bot.', tags: ['TypeScript', 'app'], link: own + 'KnowledgeBook', model: 'book' },
  { key: 'key', name: 'Keyshift', line: 'Switches coding agents to a backup key when the subscription runs out.', tags: ['Rust', 'app'], link: own + 'keyshift', model: 'key' },
]
export type Work = Entry & { shots: Shot[] }
export const work: Work[] = list.map(e => ({ ...e, shots: ((shots as Record<string, Omit<Shot, 'src'>[]>)[e.key] ?? []).map(s => ({ ...s, src: `/work/${e.key}-${s.id}` })) }))
