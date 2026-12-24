const all = [
  { id: 'n8n', name: 'Resend node for n8n', year: null, language: 'TypeScript', kinds: ['automation', 'tools'], repo: 'resend/n8n-nodes-resend', picture: 'n8n', line: 'Resend’s official n8n node, maintained by Silke.' },
  { id: 'opengaussian', name: 'OpenGaussian', year: 2026, language: 'Rust', kinds: ['apps', 'graphics'], repo: 'SilkePilon/OpenGaussian', picture: 'splat', line: 'A studio for Linux that turns photos or video into a 3D Gaussian splat you can inspect, light, animate and export.' },
  { id: 'rackscreen', name: 'RackScreen', year: 2026, language: 'Rust', kinds: ['hardware', 'infrastructure'], repo: 'SilkePilon/RackScreen', picture: 'rackscreen', line: 'Four round displays on a Raspberry Pi that show the live state of a Kubernetes cluster, from CPU load to where the ISS is.' },
  { id: 'homelab', name: 'Homelab', year: null, language: null, kinds: ['infrastructure'], repo: 'SilkePilon/homelab', picture: 'rack', line: 'Seven Kubernetes nodes, 3 HP minis and 4 Raspberry Pi 5s, with everything defined in Git.' },
  { id: 'chimney', name: 'Chimney 80', year: 2026, language: 'Python', kinds: ['hardware'], repo: 'SilkePilon/chimney80', picture: 'chimney', line: 'A 3D-printed NAS case for the Raspberry Pi 5: 3 printed parts, 4 screws, 4 or 5 SSDs, no supports.' },
  { id: 'wayfarer', name: 'Wayfarer', year: 2026, language: 'Rust', kinds: ['apps'], repo: 'SilkePilon/Wayfarer', picture: null, line: 'Plans drone survey flights on a map and exports them to DJI Fly or Litchi. Linux, Windows and macOS.' },
  { id: 'mcp', name: 'windesheim-mcp', year: 2026, language: 'Rust', kinds: ['ai', 'tools'], repo: 'SilkePilon/windesheim-mcp', picture: null, line: 'MCP server that lets AI assistants read a student’s timetable, assignments and grades.' },
  { id: 'readers', name: 'Windesheim Readers', year: 2026, language: 'TypeScript', kinds: ['web', 'ai'], repo: 'SilkePilon/windesheim-readers', picture: 'reader', line: 'Turns a course reader into lessons, flashcards and live quiz battles.' },
  { id: 'wearos', name: 'Windesheim for Wear OS', year: 2026, language: 'Kotlin', kinds: ['apps'], repo: 'SilkePilon/windesheim-wearos', picture: 'watch', line: 'Timetable and train times on your wrist.' },
  { id: 'knowledgebook', name: 'KnowledgeBook', year: 2024, language: 'TypeScript', kinds: ['ai', 'minecraft'], repo: 'SilkePilon/KnowledgeBook', picture: 'book', line: 'Uses open AI models to write reusable nodes for Minecraft bots. 57 stars.' },
  { id: 'openmicro', name: 'OpenMicro', year: 2026, language: 'Rust', kinds: ['hardware', 'tools', 'ai'], repo: 'SilkePilon/OpenMicro', picture: null, line: 'A macropad whose keys light up with what your coding agents are doing.' },
  { id: 'keyshift', name: 'Keyshift', year: null, language: 'Rust', kinds: ['tools', 'ai'], repo: 'SilkePilon/keyshift', picture: 'key', line: 'Switches coding agents to a backup key when the subscription runs out.' },
  { id: 'tide', name: 'Tide', year: 2026, language: 'TypeScript', kinds: ['web'], repo: 'SilkePilon/jellyfin-tide', picture: null, line: 'A streaming-app theme for Jellyfin.' },
  { id: 'storagebot', name: 'StorageBot', year: 2026, language: 'TypeScript', kinds: ['minecraft'], repo: 'SilkePilon/StorageBot', picture: null, line: 'Minecraft bot that indexes and fetches items.' },
] as const

export type ProjectId = (typeof all)[number]['id']
export type Language = 'Rust' | 'TypeScript' | 'Python' | 'Kotlin'
export type Kind = 'apps' | 'graphics' | 'hardware' | 'infrastructure' | 'web' | 'ai' | 'tools' | 'automation' | 'minecraft'
export type Project = { id: ProjectId; name: string; year: number | null; language: Language | null; kinds: readonly Kind[]; repo: string; picture: string | null; line: string }

export const PROJECTS: readonly Project[] = all
export const IDS = all.map(p => p.id) as [ProjectId, ...ProjectId[]]
export const LANGUAGES = ['Rust', 'TypeScript', 'Python', 'Kotlin'] as const satisfies readonly Language[]
export const KINDS = ['apps', 'graphics', 'hardware', 'infrastructure', 'web', 'ai', 'tools', 'automation', 'minecraft'] as const satisfies readonly Kind[]
export const project = (id: ProjectId) => PROJECTS.find(p => p.id === id)!
export const urlOf = (p: Project) => `https://github.com/${p.repo}`
