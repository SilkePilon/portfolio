type P = { size?: number }
const Svg = ({ size = 18, children, box = 20 }: P & { children: React.ReactNode; box?: number }) => <svg width={size} height={size} viewBox={`0 0 ${box} ${box}`} fill="none" aria-hidden="true">{children}</svg>
const s = { stroke: 'currentColor', strokeWidth: 1.7, strokeLinecap: 'round', strokeLinejoin: 'round' } as const
export const Github = (p: P) => <Svg {...p} box={24}><path fill="currentColor" d="M12 1.8a10.4 10.4 0 0 0-3.3 20.3c.5.1.7-.2.7-.5v-1.9c-2.9.6-3.5-1.3-3.5-1.3-.5-1.2-1.2-1.5-1.2-1.5-.9-.7.1-.7.1-.7 1 .1 1.6 1.1 1.6 1.1 1 1.6 2.5 1.2 3.1.9.1-.7.4-1.2.7-1.4-2.3-.3-4.8-1.2-4.8-5.2 0-1.1.4-2.1 1.1-2.8-.1-.3-.5-1.4.1-2.8 0 0 .9-.3 2.9 1.1a9.8 9.8 0 0 1 5.2 0c2-1.4 2.9-1.1 2.9-1.1.6 1.4.2 2.5.1 2.8.7.7 1.1 1.7 1.1 2.8 0 4-2.5 4.9-4.8 5.2.4.3.7 1 .7 1.900v2.900c0 .3.2.6.7.500A10.4 10.4 0 0 0 12 1.800Z" /></Svg>
export const Linkedin = (p: P) => <Svg {...p} box={24}><path fill="currentColor" d="M4.7 3A1.7 1.7 0 0 0 3 4.700v14.600A1.7 1.7 0 0 0 4.7 21h14.600a1.7 1.7 0 0 0 1.7-1.700V4.700A1.7 1.7 0 0 0 19.3 3H4.700Zm3.6 15.200H5.700V9.900h2.600v8.300ZM7 8.700a1.5 1.5 0 1 1 0-3 1.5 1.5 0 0 1 0 3Zm11.3 9.500h-2.600v-4c0-1 0-2.2-1.3-2.200s-1.6 1-1.6 2.100v4.100h-2.500V9.900h2.400V11h.1c.3-.600 1.2-1.3 2.4-1.3 2.6 0 3.1 1.7 3.1 3.900v4.600Z" /></Svg>
export const Mail = (p: P) => <Svg {...p}><rect x="2.5" y="4" width="15" height="12" rx="2.6" {...s} /><path d="m3.5 6 5.3 4.300a1.9 1.9 0 0 0 2.4 0L16.5 6" {...s} /></Svg>
export const SoundOn = (p: P) => <Svg {...p}><path d="M3 8.200v3.600c0 .5.4.9.9.9h1.700l3.2 2.700c.4.3 1 .1 1-.5V5.100c0-.6-.6-.8-1-.5L5.6 7.300H3.900c-.5 0-.9.4-.9.9Z" fill="currentColor" {...s} /><path d="M13 7.700a3.3 3.3 0 0 1 0 4.600M15.3 5.500a6.4 6.4 0 0 1 0 9" {...s} /></Svg>
export const SoundOff = (p: P) => <Svg {...p}><path d="M3 8.200v3.600c0 .5.4.9.9.9h1.700l3.2 2.700c.4.3 1 .1 1-.5V5.100c0-.6-.6-.8-1-.5L5.6 7.300H3.900c-.5 0-.9.4-.9.9Z" fill="currentColor" {...s} /><path d="m13.2 8.2 3.6 3.600m0-3.6-3.6 3.6" {...s} /></Svg>
export const Moon = (p: P) => <Svg {...p}><path d="M16.7 11.700A6.9 6.9 0 0 1 8.3 3.300a7 7 0 1 0 8.4 8.400Z" fill="currentColor" {...s} /></Svg>
export const Sun = (p: P) => <Svg {...p}><circle cx="10" cy="10" r="3.3" fill="currentColor" {...s} /><path d="M10 2.300v1.200M10 16.500v1.200M2.3 10h1.200M16.5 10h1.200M4.6 4.600l.8.800M14.6 14.600l.8.800M4.6 15.400l.8-.800M14.6 5.400l.8-.800" {...s} /></Svg>
export const Back = (p: P) => <Svg {...p}><path d="m11.7 5-5 5 5 5" {...s} strokeWidth={2} /></Svg>
export const Out = (p: P) => <Svg {...p}><path d="M7 5.500h7.500V13M14 6l-8.5 8.5" {...s} /></Svg>
export const Copy = (p: P) => <Svg {...p}><rect x="7" y="7" width="9.5" height="9.5" rx="2.4" {...s} /><path d="M13 7V5.900a2.4 2.4 0 0 0-2.4-2.400H5.900a2.4 2.4 0 0 0-2.4 2.400v4.700A2.4 2.4 0 0 0 5.9 13H7" {...s} /></Svg>
export const Check = (p: P) => <Svg {...p}><path d="m4.5 10.5 3.7 3.7 7.3-8" {...s} strokeWidth={2} /></Svg>
export const Merge = (p: P) => <Svg {...p}><circle cx="5.5" cy="4.8" r="1.9" {...s} /><circle cx="5.5" cy="15.2" r="1.9" {...s} /><circle cx="14.5" cy="10.8" r="1.9" {...s} /><path d="M5.5 6.700v6.600M5.7 6.800c.8 2.7 3 4 6.9 4" {...s} /></Svg>
export const Down = (p: P) => <Svg {...p}><path d="M10 4v11.5M5 10.8l5 5 5-5" {...s} strokeWidth={2} /></Svg>
export const Up = (p: P) => <Svg {...p}><path d="M10 16V4.500M5 9.200l5-5 5 5" {...s} strokeWidth={2} /></Svg>
export const Stop = (p: P) => <Svg {...p}><rect x="5.5" y="5.5" width="9" height="9" rx="2" fill="currentColor" /></Svg>
export const Close = (p: P) => <Svg {...p}><path d="m5.5 5.5 9 9m0-9-9 9" {...s} strokeWidth={1.9} /></Svg>
