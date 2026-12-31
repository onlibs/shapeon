---
description: A grey shape in the place of content that is still loading, that pulses, waves, shimmers or breathes. Screen readers skip it. Only a look, drawn by the kit.
since: 0.2.2
---

<script setup>
import { skeleton } from '../configurators/skeleton'
import SkeletonPreview from '../configurators/SkeletonPreview.vue'
</script>

# Skeleton

A grey shape in the place of content that is still loading.

<Demo name="skeleton-basic" />

::: code-group

<<< @/snippets/skeleton-basic.tsx [React]

<<< @/snippets/skeleton-basic.vue [Vue]

:::

## When to use

Use `Skeleton` where the shape of the content is known before it comes: a line of text, a picture, a row. The page then does not jump when the content arrives. For a wait with no known shape, use a spinner or [Progress](./progress).

## Examples

### Size and shape

A skeleton takes its size from your CSS or `style`, such as `inline-size: 60%` for a line, or a square with `border-radius: 50%` for an avatar.

### How it moves

`animation` chooses how a skeleton moves while the content loads. Choose one here, tune it, and copy the code: only what differs from the defaults is written.

<Configurator :schema="skeleton" v-slot="{ props, style }">
  <SkeletonPreview v-bind="props" :style="style" />
</Configurator>

| `animation` | Moves |
|---|---|
| `pulse` (default) | The whole shape fades a little and back. |
| `wave` | A soft band of light goes over the shape, the way of reading. |
| `shimmer` | One light for the whole page: every skeleton shows it at the same place, as if one light passed over the page. |
| `breathe` | The colour of the shape, not its opacity, so it looks the same on any background. |
| `none` | Still. |

Where the reader asks for less motion (`prefers-reduced-motion`), every kind stands still, and the light of `shimmer` is gone. On iOS Safari, which does not fix a background to the screen, `shimmer` moves on each shape on its own.

`pulse` and `wave` move on the graphics card. `shimmer` and `breathe` draw each shape again at every frame: for a long list of skeletons on a slow phone, `pulse` or `wave` cost less.

### Tuning

The kit reads these CSS variables. Set them on a skeleton, or on any element around skeletons: they are inherited, so one rule tunes a whole card or a whole page.

| Variable | Default | Changes |
|---|---|---|
| `--shapeon-skeleton-duration` | `1.6s` | How long one round takes. `shimmer` takes a quarter more. |
| `--shapeon-skeleton-delay` | `0s` | When it starts. A larger delay on each next shape moves them one after the other, down a list. |
| `--shapeon-skeleton-angle` | `90deg` | The slant of the light of `wave` and `shimmer`, between `45deg` and `135deg`: the light goes across, so near `0deg` it would be a line that does not move. |
| `--shapeon-skeleton-band` | `60%` | How wide the light is: of the shape for `wave`, of the screen for `shimmer`. |
| `--shapeon-skeleton-strength` | `0.07` | How strong the light of `wave` and `shimmer` is, and how deep `breathe` goes: a share of the text colour, so darker than the shape in light mode and lighter in dark mode. |

::: code-group

```tsx [React]
<ul className="rows">
  {rows.map((row, index) => (
    <li key={row}>
      <Skeleton animation="wave" style={{ '--shapeon-skeleton-delay': `${index * 90}ms` } as CSSProperties} />
    </li>
  ))}
</ul>
```

```vue [Vue]
<ul class="rows">
  <li v-for="(row, index) in rows" :key="row">
    <Skeleton animation="wave" :style="{ '--shapeon-skeleton-delay': `${index * 90}ms` }" />
  </li>
</ul>
```

:::

## Accessibility

A skeleton has `aria-hidden="true"`: screen readers skip it. Tell them that the region is loading with `aria-busy="true"` on it, and take it off when the content is there.

## Styling

| Part | Element | States |
|---|---|---|
| `skeleton` | `<span>` | `data-animation` with any kind but `pulse` |

## API

<!--@include: ../.generated/skeleton.md-->
