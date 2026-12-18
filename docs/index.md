---
layout: home
description: Headless, accessible UI components for React and Vue, with one core.
hero:
  name: Shapeon
  text: UI components for React and Vue
  tagline: Accessible behaviour without styles. One core, the same DOM in both frameworks. Your CSS decides how it looks.
  actions:
    - theme: brand
      text: Get started
      link: /guide/getting-started
    - theme: alt
      text: Components
      link: /components/
    - theme: alt
      text: Roadmap
      link: /roadmap
features:
  - title: One line, or every part
    details: "Write <code>&lt;Select label=\"City\" :items=\"cities\" /&gt;</code> for the usual case. When you need your own markup, use the parts (<code>SelectRoot</code>, <code>SelectTrigger</code>…) or the hook."
  - title: Accessible by default
    details: Focus, keyboard and ARIA come from Zag.js. Labels, descriptions and errors are wired for screen readers, and axe runs on every change.
  - title: Plain forms
    details: Every control takes a name and sends its value with an ordinary <code>&lt;form&gt;</code>. Reset works. No form library is needed, and any of them works.
  - title: Same DOM in React and Vue
    details: The same attributes, ids and parts in both. One stylesheet works for both, and a test compares them on every change.
  - title: Server rendering
    details: Works in Next.js server components and Nuxt. The content is in the server's HTML, and hydration gives no warnings.
  - title: Small
    details: Every component is its own entry point. What you do not import is not in your bundle, and size limits run in CI.
---

::: warning Not on npm yet
Shapeon is in 0.x and not published. The API may change in any minor version until 1.0. See the [roadmap](/roadmap).
:::
