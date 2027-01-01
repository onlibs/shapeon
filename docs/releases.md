---
description: What each Shapeon version brings, and how to update from the one before.
---

# Releases

Each release lists what is new, what is fixed and, while in 0.x, how to update code that a change breaks. The same notes are on [GitHub](https://github.com/onlibs/shapeon/releases), one release for each version. 0.2.0 is the first version on npm; 0.1 was a stage in the repository.

## 0.9.0

Two components on a drag and drop engine of our own, and a theme builder that starts from a preset and reads the theme you have.

- **[SortableList](/components/sortable-list)**: a list put in order by hand, with a mouse, a finger, a pen or the keys, on a drag and drop engine of our own (no library). The order is the app's (`value`, `v-model` in Vue), and `onValueChange` gets the new order with the move once the item is put down. A copy follows the pointer, the list scrolls near an edge, and each step is said aloud, in English, Uzbek and Russian. `canMove` passes over places an item may not go to, and `name` sends the order with a form.
- **[Kanban](/components/kanban)**: a board of columns with cards, on the same engine. Cards move within a column and to another one, columns along the board, by the pointer and by the keys. A column can have a `limit` and can be collapsed, and `onMove` can save a move in the background: if saving fails, the card goes back and the board says so. On top of it: lanes (`lanes`) that split the board into rows, such as teams; `virtual` columns for thousands of cards; several cards picked and moved together (`multiple`); and a form for a new card under each column (`onAdd`).
- **Fixed**: under React, a slide of a [Carousel](/components/carousel) that had left the view could stay marked as in view (`data-inview`).

The docs:

- **The [theme builder](/theme)** starts from a preset (Kit, Soft, Brutal or High contrast) and sets the tokens of components too: round buttons and tags, the hover, the thumb of a slider, the stars of a rating, a Kanban column and a skeleton. **Import CSS** reads the CSS of a theme you have back into its controls, and the result can be written as the `tokens.css` of [your own kit](/guide/own-kit).
- **New components are marked** in the sidebar, the overview and under their title while their version is the latest, and every component page says the version it came in.

Nothing to change in your code: update when you like.

## 0.8.2

No change in the packages. The docs:

- **The picture of the "framework-free core" card on the home page stays inside its card.** It ran out of the card's bottom edge.

Nothing to change in your code: update when you like.

## 0.8.1

- **A closed popup leaves memory in Vue**: every Vue popup (Select, Combobox, Menu, Dialog, Tooltip and the others) kept the content it had last shown, out of the page, until it opened again. On a page with many popups that adds up: in the playground it was 2575 nodes and 393 listeners. React was not affected.

The docs:

- **The [theme builder](/theme)'s text stands in the page's column**, beside its controls, on a wide screen and a narrow one. It ran to the edges of the screen.

Nothing to change in your code: update when you like.

## 0.8.0

Three components that the apps asked for, Skeleton in more ways to move, and docs that show and shape the kit.

- **[TimeInput](/components/time-input)**: a time of day typed in its parts, with a list of times to choose from. The value and the form get the time as `14:30` (`14:30:05` with `seconds`), with no day and no time zone; the text follows the clock of the locale, `02:30 PM` in English and `14:30` in Uzbek and Russian, or `hourCycle` 12 or 24. While typed it keeps the shape of a time, a pasted time is read loosely (`9:5`, `0930`, `2:30 pm`), and a time out of `min` and `max` keeps its text, marked, with the reason. `list` adds a list of times every `step` minutes, or your own `times`.
- **[Carousel](/components/carousel)**: slides that scroll with the browser's own scroll snapping, such as banners, a row of cards or the photos of a product. `loop` rewinds, and `loop="infinite"` goes round. `autoplay` does not start where motion is reduced, holds under the pointer and stops for good once the focus comes in. Every slide stays readable to screen readers, named "3 of 5" in the language of the texts. In the kit: arrows under the slides or over them, dots or thumbnails, and a row out to the screen's edges with faded sides.
- **[CascadeSelect](/components/cascade-select)**: a choice in a tree, level by level, such as a region, its district and its mahalla, on an engine of its own. The value is the path from the top, and a form gets its last value. Levels can load from a server when they open, with a state for loading and a button that asks again after a failure. `searchable` finds an item at every level with its path, whatever the shape of the Uzbek apostrophe. In the kit the levels stand side by side, and one at a time on a narrow screen.
- **[Skeleton](/components/skeleton) moves in more ways**: `animation` is `pulse` (the default, as before), `wave`, `shimmer`, `breathe` or `none`, tuned by the kit's `--shapeon-skeleton-*` variables, and still where less motion is asked for.
- **Fixed in the kit**: the marks of an upright Slider stand beside its track, each beside its value (they were under it, one on top of the other); the check of a done step in Steps stands in the middle of its circle (it stood up to 7px above).

The docs:

- **A configurator on the pages of components**: change the props and the kit's variables of a component live and copy the code, for React or Vue, with only what differs from the defaults.
- **A [theme builder](/theme)**: the kit's colours, corners, type, density, shadows and motion set by eye, in light and dark, with a contrast check for every pair the kit checks, and the CSS of what differs from the kit to copy or download. A link shares the theme.
- **A new home page**: Shapeon's components at a glance, what it gives, one behaviour in two looks, and an assistant writing it.
- **For search engines and assistants**: every page says what it is in its title, its own description, address and preview, and structured data. Its text is at its address with `.md`, and a **Copy page** button beside its title copies it for an assistant, or opens it in one.

Nothing to change in your code: update when you like.

## 0.7.0

Three small controls, and a Combobox that keeps what the user did right after opening it.

- **[RatingGroup](/components/rating-group)**: a rating with stars, chosen with the pointer or the arrow keys, in halves with `allowHalf`. It works in a `Field` and in a form: the rating is sent under `name`, nothing while there is none, and `required` stops the form with the browser's own question. The stars are named in the language of the texts. In the kit an empty star is an outline as visible as a field's border.
- **[ToggleGroup](/components/toggle-group)**: buttons that stay pressed, one of them (a radio group) or several with `multiple`. The group is one stop for Tab, on the pressed button, and the arrow keys move between the buttons at once.
- **[Timer](/components/timer)**: a countdown, such as "send the code again in 0:30", or a stopwatch, with buttons to start, pause, resume and reset it. A countdown completes as it shows its end.
- **Combobox after opening**: on a slow device or under load, the frame that opens the list undid what the user did meanwhile. An arrow key, Home or End went back to the selected item, an emptied input got it highlighted again, and Ctrl+A with Backspace took one letter instead of the whole text. What the user does first now wins.

Nothing to change in your code: update when you like.

## 0.6.1

- **Enter picks the first result from a server**: in a Combobox, an Enter right after results from a server came picked nothing, and with `multiple` it also emptied the input. Now it picks the first result as a click would, where the engine was about to highlight it. A list opened again without typing, older results and results still loading stay as they were.
- **A pick empties the input at once**: in a Combobox with `multiple`, the text typed right after a pick went after the old text, so a quick next search found nothing.
- **No shade behind a dialog that is not modal**: `modal={false}` on a Dialog draws no backdrop, as its docs say. `DialogApi` (and `useDialog`) tells it with `modal`.
- **Disabled boxes look disabled**: in the kit, a disabled Combobox, DatePicker, NumberInput or PasswordInput fades as a whole, as a disabled Input or Select does.

Nothing to change in your code: update when you like.

## 0.6.0

Panels and steps for the admin pages and the checkout of the first app, and a skill for AI assistants.

- **[Popover](/components/popover)**: a panel next to a button with things to read or to use, such as filters or a share link. Focus goes into it and back; Tab keeps the order of the page; it closes on Escape, a click or focus outside, or `PopoverClose`. A Select or a Combobox inside closes first and leaves the popover open. `modal` keeps focus inside like a dialog.
- **[Drawer](/components/drawer)**: a panel that slides in from an edge, for the details of a row or a form next to a list. `side` is `end`, `start`, `top` or `bottom`, and follows the direction of the text. Like a dialog it keeps focus inside and stops the page from scrolling; `modal={false}` leaves the page usable. A swipe back to its edge closes it on a touch screen, and the app hears of a close once.
- **[PasswordInput](/components/password-input)**: a password input with a button that shows it as text, named "Show password" / "Hide password" in the language of the texts. It works like an `Input` in a `Field` and a form, and the password is hidden again when its form is sent or reset.
- **[Steps](/components/steps)**: the steps of a longer task such as a checkout, an ordered list where the open step has `aria-current="step"` and a done step says so. Steps go in order by default, every content stays on the page so a form keeps what was typed, and a step out of range from a URL is brought into it.
- **Typed dates kept**: in DatePicker, text typed right after a day was chosen is no longer written over, and a day typed and refused right after another keeps its text and mark.
- **A skill for AI assistants**: [a skill](/guide/ai#a-skill) that tells an assistant how to write Shapeon code, as a Claude Code plugin that also brings the MCP server, or for any assistant that reads skills.

Nothing to change in your code: update when you like.

## 0.5.2

- **Enter picks a match after a hover**: in a Combobox, after a hover or the arrows, typing that kept the same matches left none highlighted, so Enter picked nothing and emptied the input. The first match is highlighted now, as when the matches change. Results from a server and an emptied input stay as they were.

Nothing to change in your code: update when you like.

## 0.5.1

- **Combobox and dates clear**: `clearable` gives Combobox, DatePicker and DateRangePicker the button of Select that empties the value. It stands before the button that opens the list or the calendar and shows only while there is something to clear. A combobox loses its text with the value, a picker a typed day it refused; the focus goes to the input.
- **No clear button that does nothing**: `ComboboxClearTrigger` and `DatePickerClearTrigger` hide in a disabled or read-only control, and in a combobox whose value has no item yet. The engine showed them there, though a click did nothing.

Nothing to change in your code: update when you like.

## 0.5.0

The asks of the first app that used the kit every day.

- **Select clears**: `clearable` shows a button over the end of the trigger that empties the choice, and gives the focus back to the trigger. A disabled or read-only select shows none. With the parts, `SelectControl` holds `SelectTrigger` and `SelectClearTrigger`.
- **Tags that go**: `onRemove` (`@remove` in Vue) gives a [Tag](/components/tag) a button that takes it out, named with its words ("Remove Toshkent"). When the tag is gone, now or after a request to a server, the focus moves on to the next tag.
- **Several values in a Combobox**: `multiple` makes the value a list. The picked items show as tags before the input; the list stays open after a pick; Backspace in the empty input takes out the last one. Search, results from a server and long lists work as with one value, and a picked item stays a tag when the results leave it out.
- **A range of so many days**: DateRangePicker takes `maxDays`. Once the first day is picked, the days too far from it cannot be the end, and a longer typed range is not taken.
- **Typed days that cannot be chosen**: a typed day before `min`, after `max` or unavailable is no longer moved to the nearest one that can be, nor dropped. Its text stays, the input is marked invalid, and the form does not go until it is mended, with the reason in the language of the texts.

To update:

- A whole `Texts` of your own needs four new words: `select.clear`, `tag.remove`, `datePicker.unavailable` and `datePicker.tooLong`. Words given with `withTexts` or a provider's `texts` need nothing.
- A typed day outside `min` and `max` was moved inside them; now it stays and is invalid. Code or tests that counted on the move need the day inside.

## 0.4.2

- **Lists above a dialog**: in the kit, the lists of Select, MultiSelect and Combobox, the calendar of DatePicker, menus and tooltips open above a dialog. Under it, a click on an option hit the dialog's backdrop and closed the dialog. `--shapeon-popup-z-index` sets their layer, 10 above `--shapeon-dialog-z-index` by default.
- **Drops on the list**: FileUpload takes a file dropped on its list of files, or anywhere else in the component, as on its zone. It was lost there.

No change to the API: update when you like.

## 0.4.1

- **The MCP server starts**: `npx @shapeon/mcp` runs it. 0.4.0 went up without its command.

No change to the other packages: update when you like.

## 0.4.0

- **Accordion**: sections that open and close under their headings, one at a time or several (`multiple`), one that stays open (`collapsible={false}`). Each trigger stands in a heading (`headingLevel`), the arrow keys, Home and End move between them, and only open content is drawn unless `keepMounted`.
- **Slider**: a number, or a range of numbers, chosen by dragging a thumb or with the keys. A number gives one thumb, a list several, and the change handler gets back the shape it was given; `onValueChangeEnd` once at the end of a drag. In a Field and in a form, numbers in the language of the texts with `formatOptions`, the two thumbs of a range named "Minimum" and "Maximum" (Uzbek and Russian too), thumbs in place already in the server's HTML.
- **Thousands of items**: Select, Combobox and MultiSelect take `virtual`, and draw only the items in view; the keyboard reaches every one, and screen readers hear where it stands among all.
- **Safe against hostile input**: links that run code are refused (`javascript:`, `data:` and the others, however they are written), long text is cut where parsers read it, the words of a language come only for known groups, and the parsers of dates, numbers, masks and the query are fuzz tested. `SECURITY.md` says how to report a problem.
- **An MCP server**: [`@shapeon/mcp`](/guide/ai#an-mcp-server) answers AI assistants about Shapeon from the docs of its own version, without the network.
- **Write an adapter**: [a guide](/guide/adapters) to the contract of the core, with a framework-free example and the browser tests for any adapter.
- **Update from 0.x**: [a guide](/guide/migrate) to the names that changed.

To update: DatePicker and DateRangePicker take `previousLabel` for the button to the month before, as Pagination names it; `prevLabel` still works, says so once in development, and goes in 1.0.

## 0.3.1

- **The logo**: the docs show the Shapeon mark in their bar, with favicons for the browser and the home screen, and a picture when a link to the docs is shared.
- **Install with npm**: the getting started page says `npm install`; pnpm, Yarn and Bun work the same way.

No change to the packages: update when you like.

## 0.3.0

- **DataTable**: rows ordered by a column, found by a search (every word, any Uzbek apostrophe), filtered by your own fields, on pages; the query in the address of the page with `queryToSearchParams` and `queryFromSearchParams`. Rows selected with boxes (`selectable`), kept across pages and sent with a form (`name`). Rows from a server (`server`: a total, or a cursor), with `loading` and a `signal` for each query. Virtual scrolling (`virtual`): a hundred thousand rows in one box, only those in view drawn, the row with the focus kept. A table wider than the screen scrolls across in its box, which the keyboard reaches; `empty` in React, as `#empty` in Vue, for a Skeleton while the rows load; `data-size="sm"` in the kit for rows close together.
- **Kit**: in light mode the text of success and warning, in tags and in alerts and toasts, is a little darker: on the tinted background of a tag it had less than the 4.5:1 contrast that the kit keeps. A test now checks every tag.
- **Build your own kit**: a [guide](/guide/own-kit), step by step, for a company kit over this one or from its tokens.

### How to update

The old names of 0.2.1 are gone: each one is now only under its new name.

| Component | Before | Now |
|---|---|---|
| DatePicker, DateRangePicker | `days`, `setDays(['2026-12-18'])` | `value`, `setValue('2026-12-18')`; a range: `setValue({ start, end })` |
| PinInput | `clearValue()` | `clear()` |
| FileUpload | `open()` | `openFilePicker()` |
| MultiSelect | `removeValue(value)` | `remove(value)` |

## 0.2.2

- **The kit**: `@shapeon/kit`, a ready look for every component in one CSS file, black and white by default, with a dark mode and colour themes (`blue`, `green`, `violet`, `orange`, `rose`). Your classes and Tailwind win over it. See [the kit](/guide/kit).
- **Typing a date keeps its shape**: DatePicker and DateRangePicker take only digits, put the signs between the parts in by themselves and stop after the year. Each part keeps its place while you edit in the middle, and a month or a day cannot be typed past its last (`13`, `32`, `31` in April). A sign after one digit closes the part (`1/5/2026` is `01/05/2026`, typed or pasted), and pasted ISO text becomes its day.
- **A date in your own format**: DatePicker and DateRangePicker take `format`, such as `dd/mm/yyyy`, `yyyy-mm-dd` or `dd | mm | yyyy`: the order of the parts and any signs between them. The value and the form stay ISO.
- **Card, Tag, Skeleton and EmptyState**: components that are only a look, with no behaviour. Card has a title, a description and a footer; Tag a colour (`accent`, `info`, `success`, `warning`, `error`); Skeleton stands for content that loads and is hidden from screen readers; EmptyState has a title from the [texts](/guide/texts) ("Nothing here yet", in Uzbek and Russian too), an icon and actions.

### How to update

A language of your own, written as a whole `Texts` object, needs one more word: `emptyState: { title: '…' }`. TypeScript names it. Words put over `en`, `uz` or `ru` with `withTexts` or `ShapeonProvider` need nothing.

## 0.2.1

- **Your style wins**: a `style` you give a part goes over the few inline styles Shapeon sets to make it work, property by property. The [styling guide](/guide/styling#the-styles-shapeon-sets) lists them.
- **Signs and icons in the simple forms**: NumberInput takes `increment` and `decrement`, Pagination `previous`, `next` and `ellipsis`, Toaster `close`, DateRangePicker `separator` (slots of the same names in Vue).
- **The same names everywhere**: `value`, `setValue` and `clear` for a value, `remove` for one of many, `focus`, and `goToPrev`, `goToNext`, `canGoPrev`, `canGoNext` for the calendar. Components that lacked them have them now: `clear` in Select, Combobox, MultiSelect, NumberInput, DatePicker and MaskInput; `focus` in Select, MultiSelect, MaskInput, Checkbox and Switch; `setValue` in MaskInput; `value` and `setValue` in DatePicker.
- **Control from outside**: every component with state takes `api`, the return of its hook. The component works on that state, and the page reads it and calls its actions from any button: `setOpen`, `setValue`, `focus` and the rest. See [Control from outside](/guide/outside).

### How to update

Old names worked until 0.3.0, and said once in development what they are now.

| Component | Before | Now |
|---|---|---|
| DatePicker, DateRangePicker | `days`, `setDays(['2026-12-18'])` | `value`, `setValue('2026-12-18')`; a range: `setValue({ start, end })` |
| PinInput | `clearValue()` | `clear()` |
| FileUpload | `open()` | `openFilePicker()`: `open` is whether a popup is open, in the others |
| MultiSelect | `removeValue(value)` | `remove(value)` |

## 0.2.0

On npm as `@shapeon/react`, `@shapeon/vue` and `@shapeon/core`.


Complex inputs, for apps with many forms.

- **Progress**: how much of a task is done, or an unknown amount. The length comes from CSS, through `--shapeon-progress`.
- **Breadcrumbs**: where the page is in the site, with the current page marked.
- **CheckboxGroup**: several values under one `name`, in the order of the items.
- **NumberInput**: a number or `null`. The form gets the plain number (`1234.5`), whatever the screen shows (`$1,234.50`).
- **MaskInput**: text in a fixed shape, such as `+998 (##) ###-##-##`. The form gets only the typed characters.
- **PinInput**: a code in boxes, with SMS autofill (`otp`) and `autoSubmit`.
- **Combobox**: one choice found by typing. The search ignores case, marks and the kind of apostrophe (`fargona` finds Fargʻona), or the app searches on a server.
- **MultiSelect**: several choices from a list, sent under one `name` in the order of the items. The list stays open while you pick.
- **DatePicker** and **DateRangePicker**: a day or a range, typed or chosen in a calendar. The value and the form get ISO dates (`2026-12-18`), the same day in every time zone; typed text is read strictly, in the order of the locale.
- **FileUpload**: files dropped on a zone or picked, with limits by kind, number and size, and a reason for each refused file. The files go with the form.
- **Texts and languages**: every component in Uzbek, Russian or your own words, from one `ShapeonProvider`. Uzbek and Russian dates are the same in every browser and on the server, also in Chromium, which has no Uzbek dates of its own. So are numbers: NumberInput now writes and reads them itself, and is 10 kB smaller.
- **Calendar buttons**: the header of the calendar is made of parts (`DatePickerViewControl`, `DatePickerPrevTrigger`, `DatePickerViewTrigger`, `DatePickerNextTrigger`, `DatePickerTable`), and the simple forms take your icons for its buttons (`prevTrigger`, `nextTrigger`; the `prev-trigger` and `next-trigger` slots in Vue).
- **Long lists**: Combobox, Select and MultiSelect load their items page by page as the list is scrolled (`hasMore`, `onLoadMore`), with your own spinner in the loading part; each search and page gets a signal that the next one ends.

## 0.1

The basics that almost every app needs.

- Forms: **Checkbox**, **RadioGroup**, **Switch**, **Textarea**.
- Overlays: **Menu** (with nested menus), **Tooltip**, **ConfirmDialog** (waits for its work).
- Messages: **Toast** (`toaster.success('Saved')` from anywhere), **Alert**.
- **Tabs**, **Avatar**, **Pagination** (links for search engines with `href`).

## Prototype

The architecture, tested on the simplest and the hardest cases: **Button**, **Input** with **Field**, **Dialog**, **Select**. One core drives React and Vue with the same DOM, and everything renders on the server.
