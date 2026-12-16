import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/button.tsx', 'src/dialog.tsx', 'src/field.tsx', 'src/input.tsx', 'src/select.tsx'],
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
  // Every component has state or handlers: Next.js loads them as client components.
  outputOptions: { banner: "'use client';" },
})
