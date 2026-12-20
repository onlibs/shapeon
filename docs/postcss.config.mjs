import { postcssIsolateStyles } from 'vitepress'

// The examples carry `vp-raw`: VitePress' reset (base.css) and the styles of the page text
// (vp-doc.css: tables, lists, links) stay out of them, so the kit draws them as in an app.
export default {
  plugins: [postcssIsolateStyles({ includeFiles: [/base\.css/, /vp-doc\.css/] })],
}
