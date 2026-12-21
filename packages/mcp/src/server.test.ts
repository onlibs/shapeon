import { describe, expect, it } from 'vitest'
import { findPage, forFramework, readPages, search } from './docs'
import { handle } from './server'

const full = `# Shapeon

Intro.

---

Source: https://shapeon.onlibs.dev/guide/forms

# Forms

Give every control a \`name\`.

## Required

\`required\` stops the form.

---

Source: https://shapeon.onlibs.dev/components/select

# Select

One choice from a list.

## Examples

\`\`\`tsx [React]
<Select items={cities} />
\`\`\`

\`\`\`vue [Vue]
<Select :items="cities" />
\`\`\`

## In a form

Give \`name\`, and the form sends the value. \`required\` too.
`
const pages = readPages(full)
const call = (name: string, args: unknown) =>
  handle(
    { jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } },
    pages,
  ) as {
    result?: { content: { text: string }[]; isError?: boolean }
    error?: { code: number }
  }

describe('docs', () => {
  it('cuts llms-full.txt into pages, and finds one by its path, its last part or its title', () => {
    expect(pages.map((page) => [page.path, page.title])).toEqual([
      ['guide/forms', 'Forms'],
      ['components/select', 'Select'],
    ])
    expect(findPage(pages, 'select')?.title).toBe('Select')
    expect(findPage(pages, '/Components/Select.md')?.title).toBe('Select')
    expect(findPage(pages, 'forms')?.path).toBe('guide/forms')
    expect(findPage(pages, '')).toBeUndefined()
    expect(findPage(pages, '../../etc/passwd')).toBeUndefined()
  })

  it('keeps the examples of one framework', () => {
    const select = findPage(pages, 'select')?.text ?? ''
    expect(forFramework(select, 'react')).toContain('items={cities}')
    expect(forFramework(select, 'react')).not.toContain(':items')
    expect(forFramework(select, 'vue')).toContain(':items')
    expect(forFramework(select, 'vue')).not.toContain('items={cities}')
    expect(forFramework(select, undefined)).toBe(select)
    // A fence closed by a longer one is still closed: the text after it stays.
    const longer = '```vue [Vue]\n<Select />\n````\n\nAfter.'
    expect(forFramework(longer, 'react')).toBe('\nAfter.')
  })

  it('finds the sections that answer best, a heading counting more', () => {
    const found = search(pages, 'required form')
    expect(found[0]?.heading).toBe('Required')
    expect(found.map((item) => item.heading)).toContain('In a form')
    expect(search(pages, '   ')).toEqual([])
    expect(search(pages, 'x'.repeat(5000))).toEqual([])
  })
})

describe('server', () => {
  it('answers initialize, ping and the list of tools', () => {
    const init = handle(
      { jsonrpc: '2.0', id: 0, method: 'initialize', params: { protocolVersion: '2025-03-26' } },
      pages,
    ) as { result: { protocolVersion: string; capabilities: object } }
    expect(init.result.protocolVersion).toBe('2025-03-26')
    expect(init.result.capabilities).toEqual({ tools: {} })
    expect(handle({ jsonrpc: '2.0', id: 2, method: 'ping' }, pages)).toEqual({
      jsonrpc: '2.0',
      id: 2,
      result: {},
    })
    const list = handle({ jsonrpc: '2.0', id: 3, method: 'tools/list' }, pages) as {
      result: { tools: { name: string }[] }
    }
    expect(list.result.tools.map((tool) => tool.name)).toEqual([
      'shapeon_pages',
      'shapeon_page',
      'shapeon_search',
    ])
    // A notification gets no answer.
    expect(handle({ jsonrpc: '2.0', method: 'notifications/initialized' }, pages)).toBeUndefined()
  })

  it('gives the pages, one page for a framework, and a search', () => {
    expect(call('shapeon_pages', {}).result?.content[0]?.text).toBe(
      '- Forms: guide/forms\n- Select: components/select',
    )
    const page = call('shapeon_page', { name: 'select', framework: 'vue' }).result?.content[0]?.text
    expect(page).toMatch(/^Source: https:\/\/shapeon\.onlibs\.dev\/components\/select/)
    expect(page).toContain(':items')
    expect(page).not.toContain('items={cities}')
    expect(call('shapeon_search', { query: 'required' }).result?.content[0]?.text).toContain(
      '(Required)',
    )
  })

  it('says what is wrong with an argument, and refuses what is not a request', () => {
    expect(call('shapeon_page', {}).result?.isError).toBe(true)
    expect(call('shapeon_page', { name: 'x'.repeat(101) }).result?.isError).toBe(true)
    expect(call('shapeon_page', { name: 'select', framework: 'svelte' }).result?.isError).toBe(true)
    expect(call('shapeon_page', { name: 'nothing' }).result?.isError).toBe(true)
    expect(call('shapeon_search', { query: 42 }).result?.isError).toBe(true)
    expect(call('nothing', {}).error?.code).toBe(-32602)
    expect(
      (handle({ jsonrpc: '2.0', id: 4, method: 'nothing' }, pages) as { error: { code: number } })
        .error.code,
    ).toBe(-32601)
    expect((handle('text', pages) as { error: { code: number } }).error.code).toBe(-32600)
    expect((handle(null, pages) as { error: { code: number } }).error.code).toBe(-32600)
    // Arguments that are not an object count as none.
    expect(call('shapeon_page', ['select']).result?.isError).toBe(true)
  })
})
