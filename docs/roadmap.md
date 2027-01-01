---
description: What is done in Shapeon, what comes next, and what has to be true before 1.0.
---

# Roadmap

Shapeon grows in stages. Each stage is a set of components that apps need together. Everything is in 0.x until 1.0: the API may still change in a minor version, and the [releases](/releases) page says how to update.

## Done

| Stage | What |
|---|---|
| Prototype | Button, Input with Field, Dialog, Select |
| 0.1 Basics | Checkbox, RadioGroup, Switch, Textarea, Tabs, Menu, Tooltip, Toast, Alert, ConfirmDialog, Avatar, Pagination |
| 0.2 Complex inputs | Progress, Breadcrumbs, CheckboxGroup, NumberInput, MaskInput, PinInput, Combobox, MultiSelect, DatePicker with ranges, FileUpload |
| Texts and languages | Every component in Uzbek, Russian or your own words, with dates and numbers that are the same in every browser |
| Long lists | Combobox, Select and MultiSelect load their items page by page, with your own spinner |
| Calendar buttons | The buttons of the calendar are parts: your icons, in any order |
| Flexibility | Every piece of every component can be replaced: texts, icons, the loading and empty states. Control [from outside](/guide/outside) with `api`, the same names in every component, and your `style` wins over ours. |
| Kit | [A ready look](/guide/kit) for every component in one CSS file: black and white, a dark mode and colour themes. Card, Tag, Skeleton and EmptyState, the components that are only looks. |
| Dates as typed | A date keeps its shape and stays a real day while typed, in your own `format` |
| 0.3 Table | [DataTable](/components/data-table) on a core of its own, with no table library under it: sorting, search, filters, selection and pages, done in the browser or on a server with the same state, kept in the address of the page. Large lists stay fast with virtual scrolling. A guide to [build your own kit](/guide/own-kit). |
| 0.4 Review | The components the review found missing first: [Accordion](/components/accordion) and [Slider](/components/slider). Virtual lists in Select, Combobox and MultiSelect. A security review with fuzz tests, the [adapter contract](/guide/adapters), and an [MCP server](/guide/ai#an-mcp-server) for AI assistants. |
| 0.5 The first app | What an app that used the kit every day asked for: a [Select](/components/select#clearing-the-choice), a [Combobox](/components/combobox#clearing-the-value) and [date pickers](/components/date-picker#clearing-the-value) that clear, [tags](/components/tag#removable) that go, several values in a [Combobox](/components/combobox#several-values), a range of so many days, and typed days that cannot be chosen kept and marked. |
| 0.6 Panels and steps | [Popover](/components/popover), [Drawer](/components/drawer), [PasswordInput](/components/password-input) and [Steps](/components/steps), for the admin pages and the checkout of the first app. A [skill](/guide/ai#a-skill) for AI assistants. |
| 0.7 Small controls | [RatingGroup](/components/rating-group), [ToggleGroup](/components/toggle-group) and [Timer](/components/timer): a rating for a shop, buttons that stay pressed, and the countdown before a code is sent again. |
| 0.8 Time, slides and places | [TimeInput](/components/time-input), [Carousel](/components/carousel) and [CascadeSelect](/components/cascade-select): a time typed in its parts, pictures of a shop, and places chosen region by region. A [theme builder](/theme), and a configurator on the pages of components. |
| 0.9 Drag and drop | [SortableList](/components/sortable-list) and [Kanban](/components/kanban) on a drag and drop engine of our own, with no library: a mouse, a finger, a pen and the keys, each step said aloud. Kanban with lanes, virtual columns for thousands of cards, several cards moved together and a form for a new card. The [theme builder](/theme) starts from presets, sets the tokens of components, reads the CSS of a theme and writes the `tokens.css` of [your own kit](/guide/own-kit). |
| On npm | 0.9.0 as `@shapeon/react`, `@shapeon/vue`, `@shapeon/core`, `@shapeon/kit` and `@shapeon/mcp` |

## Next

In this order. Each step comes from a real need of the apps that use Shapeon.

| Step | What |
|---|---|
| Flagship components | Components few libraries give, or give only for a fee, so that 1.0 is strong from its first day. The drag and drop engine and the Kanban board came in 0.9. Next, a time engine of our own (a time axis, repeating rules, time zones), and on it and the drag and drop engine: a Calendar with day, week, month and year views and events and notes you drag and resize, and a resource timeline for work schedules (people, rooms). Then, as apps need them: Gantt, a picker of free time slots, and on the DataTable core an editable DataGrid, a tree grid and a pivot table. |
| Checks by hand | VoiceOver and NVDA on every component. |
| Release candidate | The API as it will be in 1.0, used every day in real apps. |

## Later

| Stage | What |
|---|---|
| More frameworks | Adapters on the adapter contract, first plain JavaScript (for pages from a server, such as Laravel Blade, with or without Alpine.js), then others such as Svelte, Solid and Angular. The core already runs without a framework, so a new adapter does not change it. |
| 1.0 | No new components. The API is frozen, and these docs come in Uzbek and Russian too. |
| After 1.0 | The components that the review finds missing come in minor versions, 1.1, 1.2 and on: each one adds, and nothing breaks. In view now: TreeView, TagsInput, NavigationMenu, HoverCard, Clipboard, ColorPicker, SignaturePad, ImageCropper, Tour, QrCode and Editable. |
| Figma kit | A Figma file with the same tokens and components as the kit, so that design and code speak one language. A plugin builds it from the kit's tokens: variables with light and dark modes, text styles, and each component with its variants and states. When a token changes, the plugin runs again and updates the file. It comes out free in the Figma Community, in a version after 1.0; which one is not set yet. |

## Before 1.0

1.0 comes when all of this is true, not on a date:

- The 0.1, 0.2 and 0.3 components and the kit are done.
- The first flagship components are done: the Calendar, the resource timeline and the Kanban board.
- At least two real apps, one in React and one in Vue, have used it every day.
- The last two minor versions did not break the API.
- The whole public API has been read through once more: names, defaults, extra exports.
- The keyboard, axe, server rendering, memory and size tests pass, and VoiceOver and NVDA have been checked by hand.
- These docs and a guide for moving from 0.x are ready.
- Search engines and AI assistants find what each page is, and comparison pages set Shapeon next to the libraries people weigh it against (Ark UI, Radix UI and shadcn/ui, Reka UI, Headless UI, React Aria, Naive UI, PrimeVue), with facts that are measured or sourced and the date they were checked.
- The security review is done, its findings are fixed, and the fuzz tests run with the others.
- PageSpeed Insights gives these docs 100 in performance, accessibility, best practices and SEO, on phones and on computers, and a check in CI keeps them there.
- The adapter contract is documented, and the shared adapter tests pass for React and Vue.

After 1.0, code that works keeps working until the next major version.

## Not planned

Charts, a text editor ([Writeon](https://writeon.onlibs.dev) is one), maps, icon sets and form validation are outside Shapeon.
