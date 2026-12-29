import { Button } from '@shapeon/vue/button'
import { Pagination } from '@shapeon/vue/pagination'
import { describe, expect, it } from 'vitest'
import { type Component, createSSRApp, h } from 'vue'
import { renderToString } from 'vue/server-renderer'
import FreshPreview from '../.vitepress/theme/FreshPreview'

const draw = (props: { of: Component } & Record<string, unknown>, children?: () => string) =>
  renderToString(
    createSSRApp({
      render: () => h(FreshPreview, props, children ? { default: children } : undefined),
    }),
  )

describe('the preview of a configurator', () => {
  it('a component given no children draws its own parts', async () => {
    const html = await draw({ of: Pagination, pageCount: 5 })
    expect(html).toContain('data-shapeon="pagination-page"')
    expect(html).toContain('data-shapeon="pagination-next"')
  })

  it('children are passed on', async () => {
    expect(await draw({ of: Button }, () => 'Copy link')).toContain('Copy link')
  })
})
