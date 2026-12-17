import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/button.ts', 'src/dialog.ts', 'src/field.ts', 'src/input.ts', 'src/select.ts'],
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
})
