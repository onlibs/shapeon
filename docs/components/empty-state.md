---
description: What a list, a table or a search shows when it has nothing, with a title from the texts, a few words and an action. Only a look, drawn by the kit.
since: 0.2.2
---

# EmptyState

What a list, a table or a search shows when it has nothing.

<Demo name="empty-state-basic" />

::: code-group

<<< @/snippets/empty-state-basic.tsx [React]

<<< @/snippets/empty-state-basic.vue [Vue]

:::

## When to use

Use `EmptyState` in the place of a list, a table or results that are empty, to say why and what to do next. It has no behaviour: it is only a look.

## Examples

### Title and icon

Without `title`, the title comes from the [texts](/guide/texts): "Nothing here yet", or its words in Uzbek and Russian. `title={null}` in React, or `title=""`, shows none. `icon` takes your icon or picture: Shapeon has no icons of its own (in Vue, the `#icon` slot).

::: code-group

```tsx [React]
<EmptyState icon={<SearchIcon />} title="No results" description="Try other words." />
```

```vue [Vue]
<EmptyState title="No results" description="Try other words.">
  <template #icon><SearchIcon /></template>
</EmptyState>
```

:::

## Accessibility

The icon has `aria-hidden="true"`: the title says what it means. When the empty state comes after a search, say the number of results in a live region, as Combobox does.

## Styling

| Part | Element | States |
|---|---|---|
| `empty-state` | `<div>` | |
| `empty-state-icon` | `<div>` | |
| `empty-state-title` | `<div>` | |
| `empty-state-description` | `<div>` | |

## API

<!--@include: ../.generated/empty-state.md-->
