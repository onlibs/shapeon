import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

const react18 = process.env.REACT === '18'
const copy = (name: string) => fileURLToPath(new URL(`node_modules/${name}`, import.meta.url))

export default defineConfig({
  plugins: [react(), vue()],
  // Apart for each kind of run, so that the tests also work while `pnpm dev` is open.
  cacheDir: `node_modules/.vite${react18 ? '-react18' : ''}${process.env.E2E ? '-e2e' : ''}`,
  resolve: {
    // Run the packages from source: a change there shows at once.
    conditions: ['@shapeon/source', 'module', 'browser', 'development|production'],
    alias: react18 ? { 'react-dom': copy('react-dom-18'), react: copy('react-18') } : {},
  },
})
