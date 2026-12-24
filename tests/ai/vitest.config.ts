import path from 'node:path'
import { defineConfig } from 'vitest/config'

const root = path.join(import.meta.dirname, '../..')
export default defineConfig({ root, resolve: { alias: { '@': root, 'server-only': path.join(import.meta.dirname, 'empty.ts') } }, test: { include: ['tests/ai/**/*.test.{ts,tsx}'], testTimeout: 10_000 } })
