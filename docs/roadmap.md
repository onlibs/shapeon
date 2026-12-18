---
description: What is done in Shapeon, what comes next, and what has to be true before 1.0.
---

# Roadmap

Shapeon grows in stages. Each stage is a set of components that apps need together. Everything is in 0.x until 1.0: the API may still change in a minor version, and the [releases](/releases) page says how to update.

## Done

| Stage | Components |
|---|---|
| Prototype | Button, Input with Field, Dialog, Select |
| 0.1 Basics | Checkbox, RadioGroup, Switch, Textarea, Tabs, Menu, Tooltip, Toast, Alert, ConfirmDialog, Avatar, Pagination |

## In progress: 0.2 Complex inputs

For apps with many forms.

| Component | Status |
|---|---|
| Progress, Breadcrumbs | Done |
| CheckboxGroup | Done |
| NumberInput | Done |
| MaskInput (phone, card) | Done |
| PinInput (codes from an SMS) | Done |
| Combobox | Done |
| MultiSelect | Next |
| DatePicker, with ranges | Planned |
| FileUpload | Planned |

## Later

| Stage | What |
|---|---|
| 0.3 Table | DataTable: sorting, selection, pages. The largest piece: Zag has no table, TanStack Table will be tried. |
| Kit | A finished, good-looking style for every component, and the components that are only looks: Card, Tag, Skeleton, EmptyState. |
| More frameworks | Adapters on the same core, such as plain JavaScript and Angular. The core already runs without a framework, so a new adapter does not change it. |
| 1.0 | No new components. The API is frozen, and these docs come in Uzbek and Russian too. |

Also planned before 1.0: an MCP server for AI assistants (`@shapeon/mcp`), and checks with VoiceOver and NVDA by hand.

## Before 1.0

1.0 comes when all of this is true, not on a date:

- The 0.1, 0.2 and 0.3 components and the kit are done.
- At least two real apps, one in React and one in Vue, have used it every day.
- The last two minor versions did not break the API.
- The whole public API has been read through once more: names, defaults, extra exports.
- The keyboard, axe, server rendering, memory and size tests pass, and VoiceOver and NVDA have been checked by hand.
- These docs and a guide for moving from 0.x are ready.

After 1.0, code that works keeps working until the next major version.

## Not planned

Charts, a text editor ([Writeon](https://writeon.onlibs.dev) is one), maps, carousels, icon sets and form validation are outside Shapeon.
