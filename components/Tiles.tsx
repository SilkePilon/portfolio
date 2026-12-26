import type { CSSProperties, ReactNode } from 'react'

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinejoin: 'round', strokeLinecap: 'round' } as const
const Draw = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 20 20" aria-hidden="true">{children}</svg>
const ART: Record<string, { file?: string; draw?: ReactNode; name: string }> = {
  resend: { file: 'resend.svg', name: 'Resend' }, n8n: { file: 'n8n.svg', name: 'n8n' }, windesheim: { file: 'windesheim.svg', name: 'Windesheim' },
  linux: { file: 'linux.svg', name: 'Linux' }, gtk: { file: 'gtk.svg', name: 'GTK' }, rust: { file: 'rust.svg', name: 'Rust' },
  typescript: { file: 'typescript.svg', name: 'TypeScript' }, react: { file: 'react.svg', name: 'React' }, kotlin: { file: 'kotlin.svg', name: 'Kotlin' }, python: { file: 'python.svg', name: 'Python' },
  kubernetes: { file: 'kubernetes.svg', name: 'Kubernetes' }, argo: { file: 'argo.svg', name: 'Argo CD' },
  rack: { name: 'My own rack', draw: <Draw><rect x="3" y="1.800" width="14" height="16.400" rx="2.600" {...line} /><path d="M3.200 7.300h13.600M3.200 12.700h13.600" {...line} />{[4.6, 10, 15.4].map(y => <circle key={y} cx="6.500" cy={y} r="1.150" fill="currentColor" />)}</Draw> },
  website: { name: 'Websites', draw: <Draw><rect x="1.800" y="3" width="16.400" height="14" rx="2.800" {...line} /><path d="M2.200 7.400h15.600" {...line} /><rect x="5" y="10.200" width="10" height="3.600" rx="1" fill="currentColor" /></Draw> },
  printer: { name: '3D printer', draw: <Draw><path d="M2.800 17.800V3.600c0-.9.700-1.600 1.600-1.600h11.200c.9 0 1.600.7 1.600 1.600v14.200M1.600 17.800h16.800M3 5.800h14" {...line} /><path d="M8 5.800h4v2.400L10 10.200 8 8.200ZM6.600 17.600V13h6.800v4.600Z" fill="currentColor" /></Draw> },
  blog: { name: 'Blog', draw: <Draw><rect x="3" y="1.800" width="14" height="16.400" rx="2.600" {...line} /><path d="M6.400 6.200h7.200M6.400 10h7.200M6.400 13.800h4" {...line} /></Draw> },
  work: { name: 'My work', draw: <Draw><rect x="1.800" y="6" width="16.400" height="11.200" rx="2.600" {...line} /><path d="M7 5.800V4.200c0-.8.600-1.400 1.400-1.400h3.200c.8 0 1.400.6 1.400 1.400v1.600M2 11.200h16" {...line} /><rect x="5.200" y="9.600" width="2.400" height="3.400" rx=".7" fill="currentColor" /><rect x="12.400" y="9.600" width="2.400" height="3.400" rx=".7" fill="currentColor" /></Draw> },
}
const TILT = [-7, 6, -4, 8]

export function Tiles({ of, from = 0 }: { of: string[]; from?: number }) {
  return <span className="tiles" aria-hidden="true" style={{ '--m': of.length } as CSSProperties}>{of.map((id, i) => <i key={id} data-name={ART[id].name} style={{ '--i': i, '--t': `${TILT[(from + i) % TILT.length]}deg` } as CSSProperties}>
    <u>{ART[id].draw ?? <img src={'/tiles/' + ART[id].file} alt="" draggable={false} decoding="async" />}</u>
  </i>)}</span>
}
