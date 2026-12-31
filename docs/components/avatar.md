---
description: A photo, or initials when there is none or it fails. The image is in the server's HTML, and the initials work in any language.
since: 0.2.0
---

# Avatar

A photo of a person, or their initials.

<Demo name="avatar-basic" />

::: code-group

<<< @/snippets/avatar-basic.tsx [React]

<<< @/snippets/avatar-basic.vue [Vue]

:::

## When to use

Use `Avatar` wherever a person stands for something: an author, a member, a message. Pair it with the name in text where there is room.

## Examples

### Photo and initials

The `<img>` is in the server's HTML, so the photo starts loading before any JavaScript. The initials show only while there is no photo, or when it fails to load. A new `src` starts over.

The initials are the first letter or digit of the first and last word of `name`, in capitals for every language the same way, so the server and the browser write the same: "Ali oʻgʻli Valiyev" is "AV".

### Your own fallback

`fallback` (React) or the `fallback` slot (Vue) replaces the initials, for example with an icon. `imageProps` go to the `<img>`, such as `loading="lazy"`.

## Accessibility

`name` is the name for screen readers. When the name is written next to the avatar, give `alt=""`, so it is not read twice.

## Styling

| Part | Element | States |
|---|---|---|
| `avatar-root` | `<span>` | `data-state="loading"` / `"loaded"` / `"error"` |
| `avatar-image` | `<img>` | `data-state` |
| `avatar-fallback` | `<span>` | `data-state` |

## API

<!--@include: ../.generated/avatar.md-->
