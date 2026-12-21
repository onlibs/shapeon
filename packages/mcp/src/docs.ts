/**
 * The docs that the server answers from: llms-full.txt, which the docs build writes from the same
 * sources as the site (docs/scripts/llms.mjs), cut into pages and sections.
 */

export interface Page {
  /** The page on the site. */
  url: string
  /** Its path without the site: `components/select`, `guide/forms`. */
  path: string
  title: string
  /** The page as Markdown. */
  text: string
}

export type Framework = 'react' | 'vue'

const site = /^https:\/\/[^/]+\//

/** The pages of llms-full.txt, in its order. */
export function readPages(full: string): Page[] {
  const pages: Page[] = []
  for (const chunk of full.split(/\n---\n\nSource: /).slice(1)) {
    const end = chunk.indexOf('\n')
    const url = (end < 0 ? chunk : chunk.slice(0, end)).trim()
    const text = end < 0 ? '' : chunk.slice(end + 1).trim()
    const title = text.match(/^# (.+)$/m)?.[1]?.trim() ?? url
    pages.push({ url, path: url.replace(site, '').replace(/\/$/, ''), title, text })
  }
  return pages
}

/** A page by its path or its last part, `select` or `components/select`; any case. */
export function findPage(pages: readonly Page[], name: string): Page | undefined {
  const wanted = name
    .trim()
    .toLowerCase()
    .replace(/^\/+|\/+$/g, '')
    .replace(/\.md$/, '')
  if (!wanted) return undefined
  return (
    pages.find((page) => page.path === wanted) ??
    pages.find((page) => page.path.endsWith(`/${wanted}`)) ??
    pages.find((page) => page.title.toLowerCase() === wanted)
  )
}

/** The page without the examples of the other framework: blocks marked `[React]` or `[Vue]`. */
export function forFramework(text: string, framework: Framework | undefined): string {
  if (!framework) return text
  const other = framework === 'react' ? 'vue' : 'react'
  const lines = text.split('\n')
  const kept: string[] = []
  let skipping = false
  let fence = ''
  for (const line of lines) {
    if (!fence) {
      const open = line.match(/^(`{3,}|~{3,})(.*)$/)
      if (open) {
        fence = open[1] as string
        skipping = new RegExp(`\\[${other}\\]`, 'i').test(open[2] ?? '')
        if (!skipping) kept.push(line)
        continue
      }
      kept.push(line)
      continue
    }
    // A fence closes with a run of the same sign, at least as long, and nothing after it.
    const close = line.match(/^(`{3,}|~{3,})\s*$/)?.[1]
    if (close && close[0] === fence[0] && close.length >= fence.length) {
      if (!skipping) kept.push(line)
      fence = ''
      skipping = false
      continue
    }
    if (!skipping) kept.push(line)
  }
  return kept.join('\n')
}

export interface Found {
  page: Page
  heading: string
  text: string
}

/** Words of a query: a few, not empty, as anyone may send any text. */
const wordsOf = (query: string) =>
  [...new Set(query.toLowerCase().split(/[^\p{L}\p{N}-]+/u))]
    .filter((word) => word.length > 1)
    .slice(0, 8)

const count = (text: string, word: string) => {
  let found = 0
  for (let at = text.indexOf(word); at >= 0; at = text.indexOf(word, at + word.length)) found++
  return found
}

/**
 * The sections that answer a query best: by its words, more for a word in a heading or the page's
 * title, and more for a section that has them all.
 */
export function search(pages: readonly Page[], query: string, limit = 5): Found[] {
  const words = wordsOf(query)
  if (words.length === 0) return []
  const scored: (Found & { score: number })[] = []
  for (const page of pages) {
    const title = page.title.toLowerCase()
    for (const section of page.text.split(/\n(?=## )/)) {
      const heading = section.match(/^#{1,2} (.+)$/m)?.[1]?.trim() ?? page.title
      const lower = section.toLowerCase()
      const head = heading.toLowerCase()
      // A word counts up to three times: a long table that repeats it is no better answer.
      let score = 0
      let all = true
      for (const word of words) {
        const times = Math.min(3, count(lower, word))
        if (times === 0) all = false
        score += times + (head.includes(word) ? 4 : 0) + (title.includes(word) ? 3 : 0)
      }
      // A section with every word answers more than one that repeats a few.
      if (all && words.length > 1) score += 3 * words.length
      if (score > 0) scored.push({ page, heading, text: section.trim(), score })
    }
  }
  return scored.sort((a, b) => b.score - a.score).slice(0, limit)
}
