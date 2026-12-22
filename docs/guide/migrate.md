---
description: Update from an earlier 0.x version of Shapeon to the newest, and on to 1.0 - every name that changed, with the old and the new code side by side.
---

# Update from 0.x

Each version of 0.x says what changed in [releases](/releases). This page has all of it in one place, for code written against any 0.x version.

## The way to update

1. Change the names that are already gone, as the table below says: TypeScript names each one when you update.
2. Update to the newest 0.x version.
3. Open the app in development and read the console: a name that changed in a recent version still works, and says once what it is now (``[shapeon] `prevLabel` is now `previousLabel` ``). Change each one, until the console is quiet.
4. Then 1.0 changes nothing that your code uses: the names that still work under an old name lose it, and nothing else.

## Names that changed

| Component | Before | Now | The old name |
|---|---|---|---|
| DatePicker, DateRangePicker | `days`, `setDays(['2026-12-18'])` | `value`, `setValue('2026-12-18')`; a range: `setValue({ start, end })` | Gone in 0.3.0 |
| PinInput | `clearValue()` | `clear()` | Gone in 0.3.0 |
| FileUpload | `open()` | `openFilePicker()`: `open` is whether a popup is open, in the others | Gone in 0.3.0 |
| MultiSelect | `removeValue(value)` | `remove(value)` | Gone in 0.3.0 |
| DatePicker, DateRangePicker | `prevLabel` | `previousLabel`, as in Pagination | Works, and goes in 1.0 |

## Words of your own

A language written as a whole `Texts` object, not put over `en`, `uz` or `ru`, needs every word of the version: TypeScript names the ones that are missing. Since 0.2.2 that includes `emptyState: { title: '…' }`. Words put over a language with `withTexts` or `ShapeonProvider` need nothing.
