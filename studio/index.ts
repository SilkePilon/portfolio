import type { Piece } from './kit'
export const projects: Record<string, () => Promise<{ pieces: Piece[] }>> = {
  n8n: () => import('./n8n'), splat: () => import('./splat'), rackscreen: () => import('./rackscreen'), chimney: () => import('./chimney'), rack: () => import('./rack'),
  reader: () => import('./reader'), watch: () => import('./watch'), book: () => import('./book'), key: () => import('./key'),
}
