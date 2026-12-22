# Changelog

## 0.4.2

### Patch Changes

- Updated dependencies
  - @shapeon/core@0.4.2

## 0.4.1

### Patch Changes

- @shapeon/core@0.4.1

## 0.4.0

### Minor Changes

- 897187a: New: Accordion, sections that open and close under their headings. One open at a time by default, which closes again; `multiple` opens several, and `collapsible={false}` keeps one open. Each trigger stands in a heading (`<h3>`, or `headingLevel` 2 to 6), the arrow keys, Home and End move between the triggers, and only open content is drawn unless `keepMounted`. Values may be numbers. Parts (`AccordionRoot`, `AccordionItem`, `AccordionHeading`, `AccordionTrigger`, `AccordionContent`, `AccordionIndicator`) and `useAccordion` for your own markup; the kit draws it with a chevron.
- a1f95be: New: Slider, a number or a range chosen by dragging a thumb along a track or with the keys. A number gives one thumb and a list several, and the change handler gets back the shape it was given; `onValueChangeEnd` (React) or `valueChangeEnd` (Vue) comes once when a drag or a key press ends. It works in a `Field` (its label names the thumbs, its hint and error describe them) and in a form (each thumb's number under `name`), writes the value for screen readers in the language of the texts with `formatOptions`, and names the two thumbs of a range "Minimum" and "Maximum" (`uz`: "Eng kami", "Eng ko‘pi"; `ru`: "Минимум", "Максимум") or by `thumbLabels`. Thumbs stand on their value already in the server's HTML. Values that are not numbers, a range the wrong way round and a step of zero or less fall back to sound ones. Parts, `useSlider`, `marks`, `showValue`, and kit styles.
- 65e1936: Select, Combobox and MultiSelect take `virtual`: the list draws only the items in view and a few around them, so thousands of items open and scroll as fast as a few. The keyboard reaches every item (the list scrolls to it), and screen readers hear where it stands among all (`aria-posinset`, `aria-setsize`). `virtual` as `{ itemHeight, overscan }` tunes it; the item height is measured from the first items drawn.

### Patch Changes

- 71f6d2a: DatePicker and DateRangePicker take `previousLabel`, as Pagination does. `prevLabel` still works and says once in development what it is now; it goes in 1.0. A new guide, "Update from 0.x", has every name that changed in 0.x, with the old and the new code.
- c58bbfe: Hostile input is safer. Breadcrumbs and Pagination make no link of an `href` that runs code (`javascript:`, `vbscript:`, `data:`, `blob:`, `filesystem:`, in any case and with the spaces or control characters that browsers ignore). `withTexts` takes only the groups of words that exist, so a file of words cannot carry `__proto__`. Numbers, dates, masks and each value of the data table's address read text of a bounded length, so a huge paste costs no time. Fuzz tests feed the parsers random and hostile text. SECURITY.md says how to report a problem privately.
- Updated dependencies [897187a]
- Updated dependencies [71f6d2a]
- Updated dependencies [c58bbfe]
- Updated dependencies [a1f95be]
- Updated dependencies [65e1936]
  - @shapeon/core@0.4.0

## 0.3.1

### Patch Changes

- The docs show the Shapeon logo, with favicons and a picture for shared links, and the getting started page installs with npm. No change to the packages.
- Updated dependencies
  - @shapeon/core@0.3.1

## 0.3.0

### Minor Changes

- DataTable: rows ordered by a column, found by a search, filtered by your own fields and on pages, with the query in the address of the page. Rows selected with boxes and sent with a form; rows from a server with a total or a cursor; virtual scrolling for a hundred thousand rows; a table wider than the screen scrolls across in its box. The kit draws it, with `data-size="sm"` for rows close together, and the text of success and warning is darker in light mode.
  
  Breaking: the old names of 0.2 are gone. DatePicker `days` and `setDays` (use `value` and `setValue`), PinInput `clearValue` (use `clear`), FileUpload `open` (use `openFilePicker`) and MultiSelect `removeValue` (use `remove`).

### Patch Changes

- Updated dependencies
  - @shapeon/core@0.3.0

## 0.2.2

### Patch Changes

- The kit (`@shapeon/kit`): a ready look for every component in one CSS file, black and white by default, with a dark mode and colour themes. Card, Tag, Skeleton and EmptyState. DatePicker: typing keeps the shape of a real date, and `format` sets the shape with any signs. See the releases page of the docs.
- Updated dependencies
  - @shapeon/core@0.2.2

## 0.2.1

### Patch Changes

- Control from outside: every component with state takes `api`, the return of its hook. The same names everywhere (`value`, `setValue`, `clear`, `remove`, `focus`, `goToPrev`, `goToNext`, `canGoPrev`, `canGoNext`), with the old ones working until 0.3. Your `style` wins over Shapeon's few inline styles, and every sign can be replaced in the simple forms too. What changed and how to update: https://shapeon.onlibs.dev/releases
- Updated dependencies
  - @shapeon/core@0.2.1

## 0.2.0

The first version on npm. What it brings: https://shapeon.onlibs.dev/releases
