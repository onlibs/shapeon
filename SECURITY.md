# Security

## Reporting a problem

Please do not open a public issue. Report it privately on GitHub: the **Security** tab of this repository, then **Report a vulnerability**. Say what an attacker can do, with the smallest code or steps that show it.

You get an answer within 7 days. A confirmed problem is fixed in a patch release of every supported version, then made public in a GitHub security advisory that names you, if you wish.

## Supported versions

Until 1.0, the last minor version (0.x) gets security fixes. From 1.0, the last minor version of each major version that is less than a year old.

## What Shapeon does

- **No HTML from text.** Shapeon never turns a string into markup: no `innerHTML`, `dangerouslySetInnerHTML` or `v-html`. Labels, texts and values are rendered as text.
- **Links that cannot run code.** An `href` given to Breadcrumbs or Pagination that starts with `javascript:`, `vbscript:`, `data:`, `blob:` or `filesystem:`, in any case and with the spaces or control characters that browsers ignore, is no link, also with a router's link component.
- **Addresses read safely.** `queryFromSearchParams` takes filter keys from the address as own properties: `f.__proto__` cannot reach a prototype. Words from a file (`withTexts`) are taken for the groups that exist only.
- **Bounded parsers.** Numbers, dates and masks read text of a bounded length, and so does the table's address, each value of it, so a huge paste or link costs no time. Fuzz tests (`packages/core/src/fuzz.test.ts`) feed them random and hostile text on every run.
- **Supply chain.** Few dependencies at run time: Zag.js and `@internationalized/date`. Workflow actions are pinned to commits. Packages are published from GitHub Actions with npm trusted publishing (no token) and carry npm provenance. A dependency version is installed only a day after it was published.

## What is left to the app

Shapeon checks what it reads, but the server is the one to trust. Check every value again on the server, files above all (type, size, content): the `accept` of FileUpload and the checks in the browser only help the user. Content that you render inside Shapeon components (your own HTML, Markdown, rich text) is yours to sanitize.
