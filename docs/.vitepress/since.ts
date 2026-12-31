// When a component came, for the docs: "New" beside it while its minor version is the latest one,
// and "Since 0.9.0" on its page for good. New components come only in a minor version, never in
// a patch, so a patch leaves the mark as it is.

import type { MarkdownRenderer } from 'vitepress'

/** How many minor versions something stays new: the one it came in, and this many less one after it. */
export const newForMinors = 1

const versionRE = /^(\d+)\.(\d+)\.(\d+)$/

/** Whether a value is a version like 0.9.0, as `since` in a page's frontmatter must be. */
export const isVersion = (value: unknown): value is string =>
  typeof value === 'string' && versionRE.test(value)

/** A version as its numbers; anything else stops the build. */
function numbers(version: string): [number, number, number] {
  const match = versionRE.exec(version)
  if (!match) throw new Error(`[docs] "${version}" is not a version like 0.9.0`)
  return [Number(match[1]), Number(match[2]), Number(match[3])]
}

/**
 * Whether what came in `since` is new in `version`: within the last `newForMinors` minors of the
 * same major, or not out yet (on the dev site, before its release). A new major starts afresh:
 * nothing of the one before it is new there.
 */
export function isNew(since: string, version: string): boolean {
  const [major, minor] = numbers(since)
  const [nowMajor, nowMinor] = numbers(version)
  if (major !== nowMajor) return major > nowMajor
  return minor > nowMinor - newForMinors
}

/** Whether what came in `since` is out in `version`, or still waits for its release. */
export function isOut(since: string, version: string): boolean {
  const was = numbers(since)
  const now = numbers(version)
  const at = was.findIndex((part, index) => part !== now[index])
  return at < 0 || (was[at] as number) < (now[at] as number)
}

/** The mark itself, as the theme's own badge draws it. */
export const newBadge = '<span class="VPBadge tip new-badge">New</span>'

/** The line under the title of a component's page. */
export const sinceLine = (since: string, version: string): string =>
  `<p class="page-since">${isOut(since, version) ? `Since ${since}` : `Coming in ${since}`}${
    isNew(since, version) ? ` ${newBadge}` : ''
  }</p>`

/**
 * The `since` of a page, as its frontmatter writes it, without quotes or a comment; `undefined`
 * when it has none.
 */
export function sinceIn(page: string): string | undefined {
  const head = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(page)?.[1]
  const line = head?.split(/\r?\n/).find((one) => /^since:/.test(one))
  if (line === undefined) return undefined
  return line
    .slice('since:'.length)
    .replace(/\s#.*$/, '')
    .trim()
    .replace(/^(["'])(.*)\1$/, '$2')
}

/** Whether a link (`/components/kanban`, `./kanban`) names a component that is new. */
export const isNewLink = (
  since: ReadonlyMap<string, string>,
  version: string,
  link: string,
): boolean => {
  const at = since.get(link.replace(/^(?:\/components\/|\.\/)/, ''))
  return !!at && isNew(at, version)
}

/**
 * Marks the pages as they are made: a component's page gets its "Since" line under its title, and
 * the list of components "New" after the link to a new one. `since` holds every component's
 * version by the name of its page.
 */
export function markSince(
  md: MarkdownRenderer,
  since: ReadonlyMap<string, string>,
  version: string,
): void {
  md.core.ruler.push('shapeon-since', (state) => {
    const path: unknown = state.env?.relativePath
    if (typeof path !== 'string' || !path.startsWith('components/')) return
    const name = path.slice('components/'.length, -'.md'.length)
    const at = since.get(name)
    if (at) {
      const title = state.tokens.findIndex(
        (token) => token.type === 'heading_close' && token.tag === 'h1',
      )
      if (title < 0) throw new Error(`[docs] ${path}: no # title to put "Since ${at}" under`)
      const line = new state.Token('html_block', '', 0)
      line.content = `${sinceLine(at, version)}\n`
      state.tokens.splice(title + 1, 0, line)
      return
    }
    if (name !== 'index') return
    for (const token of state.tokens) {
      const children = token.children
      if (token.type !== 'inline' || !children) continue
      let fresh = false
      for (let index = 0; index < children.length; index++) {
        const child = children[index]
        if (child?.type === 'link_open')
          fresh = isNewLink(since, version, child.attrGet('href') ?? '')
        if (child?.type !== 'link_close' || !fresh) continue
        const badge = new state.Token('html_inline', '', 0)
        badge.content = ` ${newBadge}`
        children.splice(index + 1, 0, badge)
        fresh = false
      }
    }
  })
}
