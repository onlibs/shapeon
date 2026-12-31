---
description: Pages of a long list. Buttons that stay in place, no ellipsis for a single page, and links for search engines with href.
since: 0.2.0
---

<script setup>
import { Pagination } from '@shapeon/vue/pagination'
import { pagination } from '../configurators/pagination'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Pagination

Pages of a long list.

<Demo name="pagination-basic" />

::: code-group

<<< @/snippets/pagination-basic.tsx [React]

<<< @/snippets/pagination-basic.vue [Vue]

:::

## When to use

Use `Pagination` for a list that has pages: search results, a table, a catalogue. For a feed people only scroll down, load more as they reach the end instead.

## Examples

### Try the options

Choose how many pages, the page at first and which pages show around it and at the ends, and copy the code: the number of pages is always written, the rest only where it differs from the defaults.

<Configurator :schema="pagination" v-slot="{ props }">
  <FreshPreview :of="Pagination" v-bind="props" />
</Configurator>

### Buttons that stay in place

There are as many buttons on every page, so the button under the pointer does not move when the page changes. A single hidden page is shown as itself, never as `…`. `siblings` and `boundaries` set how many pages stand around the current one and at the ends.

### Links for search engines

With `href`, the pages are links and the address decides the page. `{page}` in it becomes the number: `href="?page={page}"`. Your router's link component goes in `linkAs`.

::: code-group

```tsx [React]
<Pagination pageCount={20} page={page} href="/catalog?page={page}" linkAs={Link} />
```

```vue [Vue]
<Pagination :page-count="20" :page="page" href="/catalog?page={page}" :link-as="RouterLink" />
```

:::

### Names

The navigation is named by `label` (`Pagination` by default), and each button by `pageLabel` (`Page {page}`), `previousLabel` and `nextLabel`.

## Accessibility

Every page is a button, or a link with `href`, in the tab order. The current one has `aria-current="page"`. On the last page, "next" is `aria-disabled`, not `disabled`: the focus does not jump to the top of the page when it is reached.

## Styling

| Part | Element | States |
|---|---|---|
| `pagination-root` | `<nav>` | `data-disabled` |
| `pagination-previous` | `<button>`, or `<a>` | `data-disabled` |
| `pagination-page` | `<button>`, or `<a>` | `data-state="active"` / `"inactive"` |
| `pagination-ellipsis` | `<span>` | |
| `pagination-next` | `<button>`, or `<a>` | `data-disabled` |

## API

<!--@include: ../.generated/pagination.md-->
