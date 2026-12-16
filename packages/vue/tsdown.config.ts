import { defineConfig } from 'tsdown'

export default defineConfig({
  entry: ['src/*.ts', '!src/*.test.ts'],
  format: 'esm',
  platform: 'neutral',
  target: 'es2019',
  dts: true,
  clean: true,
})
