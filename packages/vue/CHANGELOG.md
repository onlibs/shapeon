# Changelog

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
