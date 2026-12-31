---
description: A short label next to something, such as a status or a category, in one of six colours. Only a look, drawn by the kit.
since: 0.2.2
---

<script setup>
import { Tag } from '@shapeon/vue/tag'
import { tag } from '../configurators/tag'
import FreshPreview from '../.vitepress/theme/FreshPreview'
</script>

# Tag

A short label next to something: a status, a category.

<Demo name="tag-basic" />

::: code-group

<<< @/snippets/tag-basic.tsx [React]

<<< @/snippets/tag-basic.vue [Vue]

:::

## When to use

Use `Tag` for a word or two that describe something next to them, such as a status, or a filter that is on. With `onRemove` it gets a button that takes it out; to add tags while typing, a tags input will come after 1.0.

## Examples

### Try the options

Choose what it says, and copy the code: the kit gives each its colour.

<Configurator :schema="tag" v-slot="{ props }">
  <FreshPreview :of="Tag" v-bind="props">Paid</FreshPreview>
</Configurator>

### Colours

`type` is `accent`, `info`, `success`, `warning` or `error`, and your CSS sees it as `data-type`. Without it, the tag is grey.

### Removable

`onRemove` (`@remove` in Vue) adds a button with a cross at the end of the tag, and is called when it is pressed: take the tag out of your list there. The button is named by `removeLabel` (default: the provider's texts, `Remove`) followed by the tag's words, so a screen reader says "Remove Toshkent".

::: code-group

```tsx [React]
{filters.map((filter) => (
  <Tag key={filter} onRemove={() => setFilters(filters.filter((f) => f !== filter))}>
    {filter}
  </Tag>
))}
```

```vue [Vue]
<Tag v-for="filter in filters" :key="filter" @remove="filters = filters.filter((f) => f !== filter)">
  {{ filter }}
</Tag>
```

:::

When the tag is gone, the focus moves to the remove button of the next tag in the same parent, or of the one before, so a keyboard user can go on taking tags out. That works when you take it out after a request to a server too, for up to 10 seconds. If the tag stays, the focus stays too.

The button can be pressed again while your request is on its way: if `onRemove` sends one, ignore a second call for the same tag. A click on the button also reaches the tag's own click handler, as any click inside it does.

## Accessibility

A colour means nothing to a screen reader, and some people do not see it: let the word say it too, such as "Paid" or "Late", not only green or red.

## Styling

| Part | Element | States |
|---|---|---|
| `tag` | `<span>` | `data-type` |
| `tag-label` | `<span>` around the words, with `onRemove` | |
| `tag-remove` | `<button>`, with `onRemove`; draws a cross while empty | |

## API

<!--@include: ../.generated/tag.md-->
