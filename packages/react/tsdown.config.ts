import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/*.tsx', '!src/*.test.tsx'],
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
  // Every component has state or handlers: Next.js loads them as client components.
  outputOptions: { banner: "'use client';" },
})
