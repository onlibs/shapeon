---
description: Slides that scroll with the browser's own scroll snapping, such as banners, a row of cards or the photos of a product with thumbnails. Infinite or rewinding loops, autoplay that stops for the user, and a row out to the screen's edges with faded sides.
---

<script setup>
import { carousel } from '../configurators/carousel'
import CarouselPreview from '../configurators/CarouselPreview.vue'
</script>

# Carousel

Slides that scroll: banners, a row of cards, the photos of a product.

<Demo name="carousel-basic" />

::: code-group

<<< @/snippets/carousel-basic.tsx [React]

<<< @/snippets/carousel-basic.vue [Vue]

:::

## When to use

Use `Carousel` for things of one kind that do not all fit and are fine to see a few at a time: offers on a home page, the photos of a product, related products. Content that everyone must see, such as an important message, does not belong in one: most people see only the first slide. For a short list that fits, show it all.

## How it works

The slides are a row that the browser scrolls, with its own scroll snapping: a finger swipes it, a trackpad scrolls it, and it works before the scripts have loaded. The arrows, the indicators and the keys move it a page at a time.

## Examples

### Try the options

Choose how many slides, how it goes round and how it looks, and copy the code: only what differs from the defaults is written.

<Configurator :schema="carousel" v-slot="{ props, attrs, style }">
  <CarouselPreview v-bind="{ ...props, ...attrs }" :style="style" />
</Configurator>

### A row of cards

`slidesPerPage` sets how many slides show at a time, `spacing` the space between them (pixels, or a length such as `1rem`). A page moves by as many slides as show; `slidesPerMove` moves by fewer.

<Demo name="carousel-cards" />

::: code-group

<<< @/snippets/carousel-cards.tsx [React]

<<< @/snippets/carousel-cards.vue [Vue]

:::

### Arrows over the slides

`data-controls="overlay"` puts the arrows over the sides of the slides, as the photos of a product often have them; an arrow with nothing to show hides. By default they stand under the slides, beside the indicators.

<Demo name="carousel-overlay" />

::: code-group

<<< @/snippets/carousel-overlay.tsx [React]

<<< @/snippets/carousel-overlay.vue [Vue]

:::

### Autoplay

`autoplay` moves on by itself every 4 seconds, or `{ delay: 6000 }`. It goes round without end (`loop="infinite"`): after the last page comes the first, from the same side. It stays fair to the user:

- It does not start where the user asked the system to reduce motion; the play button starts it.
- It stops while the pointer is over the carousel and goes on when it leaves; its button starts it at once.
- It stops for good once the focus comes into the carousel, until the user starts it again with the button.
- It stops while the tab is hidden and goes on when the tab is shown.
- The play and pause button always shows with `autoplay`, named from the texts.

<Demo name="carousel-autoplay" />

::: code-group

<<< @/snippets/carousel-autoplay.tsx [React]

<<< @/snippets/carousel-autoplay.vue [Vue]

:::

### Round and round

`loop="infinite"` goes on as if the slides went round: after the last page comes the first, from the same side, and back from the first comes the last. The carousel copies the first slides after the last one and glides onto them, then stands on the slides themselves, the same picture; the copies are hidden from screen readers and never take the focus.

A press moves by the same number of slides all the way round. Five slides two at a time go 1–2, 3–4, 5–1, 2–3, 4–5: the carousel can stop at every slide then, and has an indicator for each. Six slides two at a time stop at every second one and have three.

<Demo name="carousel-infinite" />

::: code-group

<<< @/snippets/carousel-infinite.tsx [React]

<<< @/snippets/carousel-infinite.vue [Vue]

:::

### Back to the start

`loop` (or `loop="rewind"`) scrolls back over every slide from the last page to the first, and from the first to the last. Without `loop` the arrows stop at the ends.

<Demo name="carousel-rewind" />

::: code-group

<<< @/snippets/carousel-rewind.tsx [React]

<<< @/snippets/carousel-rewind.vue [Vue]

:::

### Out to the screen's edges, faded

`data-bleed` lets the row go on past the page's column to the screen's edges: the slides stop at the column's edges, as the rest of the page, and the next ones show beside it. `data-fade` fades that part out, from the column's edge to nothing at the screen's edge. Here `--shapeon-carousel-gutter` stops it at the edges of the example's box; in a page leave it out.

The row is as wide as the screen with its scrollbar: give the page `body { overflow-x: clip }`, or Windows shows a sideways scroll of a few pixels.

<Demo name="carousel-bleed" />

::: code-group

<<< @/snippets/carousel-bleed.tsx [React]

<<< @/snippets/carousel-bleed.vue [Vue]

:::

### Slides of their own width

`autoSize` gives each slide the width of its content, for a row of categories or tags. Those widths are known only in the browser, so leave the indicators out, as here: the server cannot know how many there will be. `data-fade` alone fades a strip of `--shapeon-carousel-fade` (3rem) on a side that has more to see.

<Demo name="carousel-chips" />

::: code-group

<<< @/snippets/carousel-chips.tsx [React]

<<< @/snippets/carousel-chips.vue [Vue]

:::

### A column

`orientation="vertical"` stacks the slides; the up and down arrows move them. The kit gives the column a height of `--shapeon-carousel-height` (18rem).

<Demo name="carousel-vertical" />

::: code-group

<<< @/snippets/carousel-vertical.tsx [React]

<<< @/snippets/carousel-vertical.vue [Vue]

:::

### Thumbnails

With the parts, an indicator can hold a picture of its slide: a gallery with thumbnails. The kit draws the thumbnail of the page that shows clear and ringed.

<Demo name="carousel-thumbnails" />

::: code-group

<<< @/snippets/carousel-thumbnails.tsx [React]

<<< @/snippets/carousel-thumbnails.vue [Vue]

:::

### From outside

`page` and `onPageChange` (React), or `v-model` (Vue), control the page. `CarouselProgressText` writes "3 / 5". Two carousels, such as a large one and a row of thumbnails, follow each other through one page.

<Demo name="carousel-controlled" />

::: code-group

<<< @/snippets/carousel-controlled.tsx [React]

<<< @/snippets/carousel-controlled.vue [Vue]

:::

### Dragging with a mouse

A finger swipes the slides and a trackpad scrolls them; `allowMouseDrag` lets a mouse drag them too. It is off by default: a drag over a slide would start where the user meant to select text or press a link.

<Demo name="carousel-drag" />

::: code-group

<<< @/snippets/carousel-drag.tsx [React]

<<< @/snippets/carousel-drag.vue [Vue]

:::

### Pictures

Give the slides' pictures `loading="lazy"` and their size, so the browser loads them as they come near and the row does not jump. A zoom or a full-screen view is a [Dialog](./dialog) with a carousel in it.

## Accessibility

| Key | Does |
|---|---|
| <kbd>→</kbd>, <kbd>←</kbd> | On an indicator: the next or the previous page (up and down in a column). Right to left with `dir="rtl"`. |
| <kbd>Home</kbd>, <kbd>End</kbd> | On an indicator: the first or the last page. |
| <kbd>Tab</kbd> | Through the buttons, and into the slides' own links and buttons; the browser scrolls a slide into view as its content takes the focus. |

The carousel is a `region` described as a carousel; name it with `aria-label`. Each slide is a `group` named from the texts, "3 of 5" (`uz` "5 tadan 3-slayd", `ru` "3 из 5"), and every slide stays readable: none is hidden from screen readers, as they all are in view a scroll away. The arrows, the indicators ("Go to slide 3", with `aria-current` on the one that shows) and the autoplay button are named from the texts. The copies of `loop="infinite"` are hidden from screen readers and never take the focus.

## Styling

| Part | Element | States |
|---|---|---|
| `carousel-root` | `<div>` | `data-orientation`, `data-can-scroll-prev`, `data-can-scroll-next`; `data-controls`, `data-bleed`, `data-fade` for the kit |
| `carousel-item-group` | `<div>` | `data-orientation`, `data-dragging` |
| `carousel-item` | `<div>` | `data-index`, `data-inview` (once the page runs) |
| `carousel-item-clone` | `<div>` | `data-index` of the slide it copies |
| `carousel-control` | `<div>` | |
| `carousel-prev-trigger`, `carousel-next-trigger` | `<button>` | `disabled` with nothing to show |
| `carousel-indicator-group` | `<div>` | |
| `carousel-indicator` | `<button>` | `aria-current="true"`, `data-current` |
| `carousel-autoplay-trigger` | `<button>` | `data-pressed` while it plays, `hidden` without `autoplay` |
| `carousel-progress-text` | `<span>` | |

Kit tokens: `--shapeon-carousel-gutter`, `--shapeon-carousel-fade`, `--shapeon-carousel-height`, and the icons `--shapeon-icon-play` and `--shapeon-icon-pause`.

## API

<!--@include: ../.generated/carousel.md-->
