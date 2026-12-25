---
layout: home
description: Headless, accessible UI components on one framework-free core. Adapters for React and Vue today, more frameworks on the same core.
hero:
  name: Shapeon
  text: Accessible UI components, built for any framework
  tagline: Behaviour without styles, on a core that knows no framework. Adapters for React and Vue today render the same DOM from it, and more can follow. Your CSS decides how it looks, or the kit does.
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
  - title: A framework-free core
    details: Behaviour lives in a core without any framework, and each adapter renders the same attributes, ids and parts from it. One stylesheet works with React and with Vue, and a test compares them on every change.
  - title: Server rendering
    details: Works in Next.js server components and Nuxt. The content is in the server's HTML, and hydration gives no warnings.
  - title: A ready look, if you want one
    details: The kit is one CSS file for every component, in light and dark mode, with colour themes. Your classes and Tailwind win over it with no <code>!important</code>.
  - title: Small
    details: Every component is its own entry point. What you do not import is not in your bundle, and size limits run in CI.
---

::: warning In 0.x
The API may change in any minor version until 1.0; the [releases](/releases) say how to update. See the [roadmap](/roadmap).
:::

<HeroFinale />
