// @vitest-environment node
import { createMarkdownRenderer } from 'vitepress'
import { describe, expect, it } from 'vitest'
import { isNew, isOut, isVersion, markSince, sinceIn, sinceLine } from './since'

describe('since', () => {
  it('keeps a component new through the minor it came in, its patches included', () => {
    expect(isNew('0.9.0', '0.9.0')).toBe(true)
    expect(isNew('0.9.0', '0.9.4')).toBe(true)
    expect(isNew('0.9.0', '0.10.0')).toBe(false)
    expect(isNew('0.8.0', '0.9.0')).toBe(false)
    expect(isNew('0.9.0', '1.0.0')).toBe(false)
    expect(isNew('1.0.0', '1.0.2')).toBe(true)
  })

  it('calls new what is not out yet, as the dev site shows it before its release', () => {
    expect(isNew('0.9.0', '0.8.2')).toBe(true)
    expect(isNew('1.0.0', '0.9.3')).toBe(true)
    expect(isOut('0.9.0', '0.8.2')).toBe(false)
    expect(isOut('0.9.0', '0.9.0')).toBe(true)
    expect(isOut('0.2.2', '0.10.0')).toBe(true)
    expect(isOut('0.10.0', '0.9.9')).toBe(false)
  })

  it('takes only a version like 0.9.0', () => {
    expect(isVersion('0.9.0')).toBe(true)
    for (const odd of ['0.9', 'v0.9.0', '0.9.0-next', 0.9, undefined, ''])
      expect(isVersion(odd)).toBe(false)
    expect(() => isNew('0.9', '0.9.0')).toThrow('is not a version')
  })

  it('writes the line under the title', () => {
    expect(sinceLine('0.9.0', '0.9.1')).toBe(
      '<p class="page-since">Since 0.9.0 <span class="VPBadge tip new-badge">New</span></p>',
    )
    expect(sinceLine('0.9.0', '0.8.2')).toBe(
      '<p class="page-since">Coming in 0.9.0 <span class="VPBadge tip new-badge">New</span></p>',
    )
    expect(sinceLine('0.2.0', '0.9.0')).toBe('<p class="page-since">Since 0.2.0</p>')
  })
})

describe('sinceIn', () => {
  it('reads since from the frontmatter as YAML writes it', () => {
    expect(sinceIn('---\ndescription: A board.\nsince: 0.9.0\n---\n\n# Kanban')).toBe('0.9.0')
    expect(sinceIn('---\r\nsince: "0.9.0"\r\ndescription: A board.\r\n---\r\n')).toBe('0.9.0')
    expect(sinceIn("---\nsince: '0.9.0' # the 0.9 stage\n---")).toBe('0.9.0')
  })

  it('finds none outside the frontmatter or without the key', () => {
    expect(sinceIn('# Kanban\n\nsince: 0.9.0')).toBeUndefined()
    expect(sinceIn('---\ndescription: A board.\n---\nsince: 0.9.0')).toBeUndefined()
    expect(sinceIn('---\nnot_since: 0.9.0\n---')).toBeUndefined()
    expect(sinceIn('---\nsince:\n---')).toBe('')
  })
})

describe('markSince', async () => {
  const md = await createMarkdownRenderer(process.cwd())
  markSince(
    md,
    new Map([
      ['kanban', '0.9.0'],
      ['button', '0.2.0'],
    ]),
    '0.9.1',
  )
  const render = (text: string, relativePath: string) => md.render(text, { relativePath })

  it('puts the line under the title of a component page only', () => {
    const page = render('# Kanban\n\nA board.', 'components/kanban.md')
    expect(page).toContain(
      '</h1>\n<p class="page-since">Since 0.9.0 <span class="VPBadge tip new-badge">New</span></p>',
    )
    expect(render('# Button', 'components/button.md')).toContain(
      '<p class="page-since">Since 0.2.0</p>',
    )
    expect(render('# Guide', 'guide/kanban.md')).not.toContain('page-since')
    expect(() => render('## No title', 'components/kanban.md')).toThrow('no # title')
  })

  it('marks the links to new components in the list of components', () => {
    const list = render(
      '| Component |\n|---|\n| [Kanban](./kanban) |\n| [Button](./button) |\n\nSee [Kanban](./kanban) and [x](https://example.com).',
      'components/index.md',
    )
    expect(list.match(/new-badge/g)).toHaveLength(2)
    expect(list).toContain('Kanban</a> <span class="VPBadge tip new-badge">New</span>')
    expect(list).not.toContain('Button</a> <span')
    expect(render('[Kanban](./kanban)', 'guide/index.md')).not.toContain('new-badge')
  })
})
