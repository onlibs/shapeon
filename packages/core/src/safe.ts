/**
 * Guards for what comes from outside: a server, an address, a paste, a file of words. They keep
 * the library safe even where the app trusts its data more than it should.
 */

/** The longest text that a parser reads. A longer one is no value: reading it would only cost time. */
export const maxText = 4096

/** Text cut to what a parser reads. */
export const clip = (text: string): string =>
  text.length > maxText ? text.slice(0, maxText) : text

/**
 * Whether a name has something to see: not only spaces, line breaks and marks that are not drawn,
 * as a zero-width space or a direction mark. A name of those alone is an item no one can read.
 */
export const visibleText = (text: string): boolean => /[^\p{White_Space}\p{Cf}]/u.test(text)

/** Schemes that run code, or open a document made of the address or of the page's own data. */
const unsafeScheme = /^(javascript|vbscript|data|blob|filesystem):/i

/**
 * An address that a link may open, or `undefined`: no `javascript:`, `vbscript:`, `data:`, `blob:`
 * or `filesystem:`,
 * also with the case, spaces, tabs or control characters by which browsers still run them.
 */
export function safeHref(href: string | undefined): string | undefined {
  if (typeof href !== 'string' || href === '') return undefined
  // Browsers drop control characters and spaces in front, and tabs and line ends anywhere.
  // biome-ignore lint/suspicious/noControlCharactersInRegex: these are the characters to drop
  const bare = href.replace(/[\u0000- \u007f-\u009f]/g, '')
  return unsafeScheme.test(bare) ? undefined : href
}
