---
description: Where the page is in the site. The last step is the open page, steps without an address are text, and the separators are hidden from screen readers.
since: 0.2.0
---

# Breadcrumbs

Where the open page is in the site.

<Demo name="breadcrumbs-basic" />

::: code-group

<<< @/snippets/breadcrumbs-basic.tsx [React]

<<< @/snippets/breadcrumbs-basic.vue [Vue]

:::

## When to use

Use `Breadcrumbs` on sites with levels, such as a shop or a set of docs, so people see where they are and can go up. On a flat site with a few pages, they add nothing.

## Examples

### Steps

`items` go from the top of the site to the open page: `label`, and `href` for a step with a page of its own. A step without `href` is plain text, such as a section with no page. The last step is the open page.

### Separators and links

`separator` sets the sign between steps (`/` by default). Your router's link component goes in `linkAs`. With the parts, the steps and separators are yours.

## Accessibility

The breadcrumbs are a `nav` named by `label` (`Breadcrumb` by default), with an ordered list inside. The last step has `aria-current="page"`. The separators are hidden from screen readers: the list already says they are steps. Without steps nothing is drawn, since an empty `nav` would be read out too.

## Styling

| Part | Element | States |
|---|---|---|
| `breadcrumbs-root` | `<nav>` | |
| `breadcrumbs-list` | `<ol>` | |
| `breadcrumbs-item` | `<li>` | |
| `breadcrumbs-link` | `<a>`, or `<span>` without `href` | `data-state="active"` on the open page |
| `breadcrumbs-separator` | `<span>` | |

## API

<!--@include: ../.generated/breadcrumbs.md-->
