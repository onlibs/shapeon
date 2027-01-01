# Changelog

## 0.9.0

### Minor Changes

- 7947fad: New: Kanban, a board of columns with cards, on the same drag and drop engine as SortableList. A card is dragged within its column or to another one, a column along the board by its handle or header, with a mouse, a finger or a pen; on a handle, the keys move them too: up and down in a column, left and right to the next column, Home and End to the ends. The board is the app's: `value` (React) or `v-model` (Vue) is the columns in order with the values of their cards, and `onValueChange` gets the new board with the move once it is put down. A column with `limit` takes no more cards from other columns once full, and shows its count ("2 / 3"); `canMove` passes over places a card or a column may not go to; `disabled` locks a card, a column or the board. `onMove` can save a move in the background: while its promise waits the card is marked pending, and if it fails the card goes back and the board says so. A column's cards can be collapsed (`collapsed`, `v-model:collapsed`). Lanes (`lanes`) split the board into rows, such as teams or people: each card names its `lane`, the value has one entry for each lane's part of a column, a column moves in every lane, a `limit` counts a column in all its lanes, the keys go on to the next lane past the end of a part, and a lane's cards can be collapsed (`collapsedLanes`, `v-model:collapsedLanes`). With `virtual`, each column draws only the cards in view, for columns of thousands of cards; the cards are then one height, each says its place (`aria-posinset`), and the one being moved or with the focus is always drawn. With `multiple`, several cards can be picked (Ctrl or Command and a click, Shift and a click for the cards between, Shift and Space by the keys; `selected`, `v-model:selected`) and dragged together into one column: the app gets one `{ type: 'cards' }` move, `canMove` is still asked for each card, and the copy under the pointer shows how many cards it holds. With `onAdd`, a button under each column opens a field for a new card's name; the app gets `{ text, column, lane }` and adds the card, a promise makes the form wait, and a column at its `limit` takes no new card. A live region says each step, with the column's name, in English, Uzbek and Russian. Parts, `useKanban`, `renderCard` (React) or the `card` slot (Vue), and kit styles.
- 5bc2d2f: New: SortableList, a list put in order by hand, on a drag and drop engine of our own (no library). An item is dragged with a mouse, a finger or a pen, or moved with the keys from its handle. The order is the app's: `value` (React) or `v-model` (Vue) is the list of values, and `onValueChange` gets the new order, with the items and the move (`value`, `item`, `from`, `to`), once the item is put down; items the order leaves out come after it, values no item has are left out. A mouse or a pen drags after a few pixels, from the handle or the item; a finger on the handle drags at once, elsewhere it holds still for a moment so the page still scrolls. A copy follows the pointer, the list scrolls on near an edge, Escape puts the item back, and controls inside an item work as they do. On the handle, Space or Enter picks the item up and puts it down, the arrows move it the way the list is read (right to left too), Home and End go to the ends, Escape and Tab put it back; a live region says each step, in English, Uzbek and Russian. `canMove` passes over places an item may not go to, `disabled` locks an item or the list, `name` sends the order with a form (one hidden field for each item) and a reset brings the first order back. Items slide to their places in 150 ms, not at all with reduced motion. Parts, `useSortableList`, `renderItem` (React) or the `item` slot (Vue), and kit styles: a dashed place for an item held by a pointer, a lifted item held by the keys.

### Patch Changes

- Updated dependencies [7fec477]
- Updated dependencies [7947fad]
- Updated dependencies [5bc2d2f]
  - @shapeon/core@0.9.0

## 0.8.2

### Patch Changes

- No change in the code: this release puts the fixed docs online.
- Updated dependencies
  - @shapeon/core@0.8.2

## 0.8.1

### Patch Changes

- 008d0a4: Popups: a closed popup no longer stays in memory. Every popup kept the content it had last shown, out of the page, until it opened again; in the playground that was 2575 nodes and 393 listeners.
- @shapeon/core@0.8.1

## 0.8.0

### Minor Changes

- fe347bb: New: Carousel, slides that scroll with the browser's own scroll snapping: banners, a row of cards, the photos of a product. `slidesPerPage`, `slidesPerMove`, `spacing` and `padding` (pixels, a length, or a sum such as `calc()`, `max()` or `var()`; a `url()` and anything else that is not a length is left out), `orientation`, `autoSize`, `dir`, and the page from outside with `page` and `onPageChange` (React) or `v-model` (Vue). `loop` scrolls back over the slides from the last page to the first; `loop="infinite"` goes round, onto copies of the first slides and back, a press moving by the same number of slides all the way round, also where the count does not divide by it: five slides two at a time go 1–2, 3–4, 5–1, 2–3, 4–5, with an indicator for each stop. Presses that come while it goes round wait for it and land where they add up; it never glides back the way it came. `autoplay` (every 4 seconds, or `{ delay }`) goes round, does not start where motion is reduced, holds under the pointer, stops while the tab is hidden, and stops for good once the focus comes in, until its button starts it again. Every slide stays readable to screen readers, named "3 of 5" from the texts (`uz` "5 tadan 3-slayd", `ru` "3 из 5"); the copies are hidden and never take the focus. As many indicators in the server's HTML as once the page is measured, except with `autoSize`, whose widths only the browser knows. `allowMouseDrag` is off by default. Changes from the engine: slides out of view are no longer hidden from screen readers; the last page that ends short of a whole one is counted before the page is measured; a page change jumps where motion is reduced. Parts, `useCarousel`, and kit styles: arrows under the slides or over them (`data-controls="overlay"`), dots or thumbnails, `data-bleed` to let the row run on to the screen's edges and `data-fade` to fade its sides.
- 2da49f1: New: CascadeSelect, a choice in a tree level by level, such as a region, its district and its mahalla. Its own engine, with the popup of the popover. The value is the path from the top (`['tashkent', 'chilanzar', 'ch-1']`), the trigger names it by its labels (`Toshkent / Chilonzor / 1-mavze`, another `separator` if you like), and a form gets its last value through a native select that asks for one when `required`; a reset brings back `defaultValue`. Only a last item can be chosen, unless `anyLevel`. Items with `branch: true` get their items from `loadChildren(item, { signal })` when they open: a level that loads says so, one that loaded is kept, one left is called off and its late answer is not taken, one that failed has a button that asks again, and a value at first in a part that has not loaded loads its levels one after the other. `searchable` puts a search over the levels that finds an item at every level with its path, the text found in a `<mark>`, whatever the case and the shape of the Uzbek apostrophe (`oʻ`, `o'`, `o‘`, `o’`); `searchItems(text, { signal })` asks a server instead. The trigger is a `combobox` whose focus stays put while `aria-activedescendant` follows the keys (↑ ↓ within a level, → and ← in and out of levels, the other way in right-to-left text, Home, End, Enter, a letter, Escape); each level is a `listbox` named by its item, and a branch says it has more. Texts in English, Uzbek and Russian. With the kit the levels stand side by side, and on a screen narrower than 36rem only the last shows, with a back button.
- 6781dd8: Skeleton: `animation` chooses how it moves: `pulse` (the default, as before), `wave` (a soft band of light, the way of reading, the other way in right-to-left text), `shimmer` (one light for the whole page, fixed to the screen, so every skeleton shows it at the same place), `breathe` (its colour, not its opacity) or `none`. A word the kit does not know pulses. The kit reads `--shapeon-skeleton-duration`, `--shapeon-skeleton-delay` (one shape after the other), `--shapeon-skeleton-angle`, `--shapeon-skeleton-band` and `--shapeon-skeleton-strength`, inherited from any element around. Where less motion is asked for, every kind stands still and the light of `shimmer` is gone.
- 1978499: New: TimeInput, a time of day typed in its parts, with a list of times to choose from. The value and the form get the time as `14:30` (`14:30:05` with `seconds`), with no day and no time zone; the text follows the clock of the locale, `02:30 PM` in English and `14:30` in Uzbek and Russian, or `hourCycle` 12 or 24. While typed, the text keeps the shape of a time: the signs come by themselves, a first digit that no second can follow goes in with its zero, a second digit that makes no hour or minute is not taken, and a 12-hour clock reads a 24-hour time (`1830` is `06:30 PM`) and takes `a` or `p` for its period. Pasted text is read loosely (`9:5`, `0930`, `2:30 pm`). A time before `min` or after `max`, or a part of a time, is not moved or guessed: its text stays, marked `aria-invalid`, and the form does not go, with the reason from the texts. The arrow keys move the part at the caret, the minutes by `step`. `list` adds a list of times every `step` minutes, or the app's own `times`, which keeps the focus in the input and opens on the time of the value. `clearable`, `required`, form reset, a change handler that refuses a time, parts with `useTimeInput`, texts in English, Uzbek and Russian, and kit styles with a clock icon.

### Patch Changes

- Updated dependencies [fe347bb]
- Updated dependencies [2da49f1]
- Updated dependencies [6781dd8]
- Updated dependencies [1978499]
  - @shapeon/core@0.8.0

## 0.7.0

### Minor Changes

- 2e6a3bc: New: RatingGroup, a rating with stars chosen with the pointer or the arrow keys, in halves with `allowHalf`. The value is a number from 1 to `count` (5 by default, at most 100) or `null` for none, which is what the change handler gets when the arrow keys go below the first star or a form is reset. It works in a `Field` (its label names the stars and moves the focus to them, its hint and error describe them) and in a form: the rating is sent under `name`, nothing is sent while there is none, and `required` stops the form with the browser's own question. The stars are named for screen readers in the language of the texts ("3 stars", `uz`: "3,5 yulduz", `ru`: "2 звезды"). The keys work right after a click while the pointer still rests on the stars, and the focus stays on a star Tab can reach. A count or a value that is not a sound number falls back to a sound one. Parts, `useRatingGroup`, and kit styles: an empty star is an outline as visible as a field's border, a filled one solid.
- 57358db: New: Timer, a time that runs: a countdown from `startMs` to `targetMs`, or a stopwatch. `autoStart`, `interval`, `onTick` (React) or `tick` (Vue) with the time in milliseconds and in its parts, `onComplete` or `complete` as the timer shows its end. `controls` adds buttons to start, pause, resume and reset it, named from the texts and shown only while they would do something. It shows minutes and seconds, and hours and days when it can reach them, and names the time for screen readers in the language of the texts ("2 minutes 5 seconds", `uz`: "2 daqiqa 5 soniya", `ru`: "2 минуты 5 секунд"). Changes from the engine: a countdown completes as it shows its end, not a tick later; ticks tell the time on the page (in React they told the one before); a new `startMs` runs the timer only if it ran or `autoStart` is on; Reset stops the timer at its start, also after a countdown ended; times below zero, an interval of zero and an action it does not know no longer break the page. Parts, `useTimer`, and kit styles.
- 9e0f3df: New: ToggleGroup, buttons that stay pressed: one of them (a `radiogroup`, the value one value or `null`, a click on the pressed button leaves none unless `deselectable` is false) or several with `multiple` (a `group` of `aria-pressed` buttons, the value a list in the order of `items`). The change handler's second argument has the whole items. The group is one stop for Tab, on the pressed button or else the first one that can be pressed, already in the server's HTML; the arrow keys move the focus at once, past disabled buttons and round (`loopFocus`), right to left with `dir="rtl"`, up and down with `orientation="vertical"`, and Home and End go to the ends. A value with no item stays in the value; one that is not a string or a number is left out. Keys with a modifier (Alt+Left) are left to the browser. Parts, `useToggleGroup`, `renderItem` (React) or the `item` slot (Vue), and kit styles: a pressed button is filled with the accent.

### Patch Changes

- 2969a21: Combobox: what the user does right after opening the list is no longer undone by the frame that opens it, on a slow device or under load. An arrow key, Home or End pressed before that frame keeps its item (the frame took the highlight back to the selected one), an input emptied before it gets no highlight, and text selected before it stays selected (Ctrl+A and Backspace took one letter, not the whole text).
- Updated dependencies [2969a21]
- Updated dependencies [2e6a3bc]
- Updated dependencies [57358db]
- Updated dependencies [9e0f3df]
  - @shapeon/core@0.7.0

## 0.6.1

### Patch Changes

- afb2897: Combobox with `multiple`: a pick empties the input at once. The engine wrote the emptied text into the input only after the next render, and a key typed in between went after the old text, so a quick next search became "tosh" + "sam" and found nothing.
- 67b0f58: Combobox: Enter right after results from a server came picks the first one. The engine highlights new results a moment after they are on the page; an Enter in that moment picked nothing, and with `multiple` it also emptied the input. Now, only where the engine is about to highlight the first result (after typing, with results that came after it, none of them highlighted and none on their way), Enter picks it as a click would. A list opened again without typing, results from before the last typing, and results still loading are left as they were.
- 9158741: Dialog: `modal={false}` draws no shade behind the window, as its docs say. `DialogBackdrop` renders only while the dialog is modal, like `DrawerBackdrop`, and `DialogApi` (and `useDialog`) tells it with `modal`.
- Updated dependencies [afb2897]
- Updated dependencies [67b0f58]
- Updated dependencies [9158741]
  - @shapeon/core@0.6.1

## 0.6.0

### Minor Changes

- c5daa89: New: Drawer, a panel that slides in from an edge of the screen, for the details of a row or a form next to a list. `side` is `end` (the default), `start`, `top` or `bottom` (a sheet); `start` and `end` follow the direction of the text. Like a dialog it keeps focus inside and gives it back, hides the page from screen readers and stops it from scrolling, and closes on Escape or a click outside (not with `role="alertdialog"`); `modal={false}` leaves the page usable, with no backdrop. On a touch screen a swipe back to its edge closes it, and an app that keeps it open then gets it back in place; a mouse can drag it from a place without text. Without `dir`, the side follows that of `<html>`. The app hears of a close once, when it is asked for, also after a swipe, and the panel leaves the page when its CSS animation ends. `event.preventDefault()` in a `DrawerClose` click handler keeps it open. The simple `Drawer`, parts, `useDrawer`, `role`, `initialFocus`, `finalFocus`, and kit styles.
- 3fcf7e3: New: PasswordInput, a password input with a button that shows it as text. The simple form is written as its `<input>` and works like an `Input`: in a `Field` (label, hint, error), in a form, with `value` / `onValueChange` or `v-model`; `autoComplete` is `current-password` unless you give `new-password`. The button is named "Show password" / "Hide password" in the language of the texts (`uz`: "Parolni ko‘rsatish", "Parolni yashirish"; `ru`: "Показать пароль", "Скрыть пароль"), points at the input, and leaves the focus in the input after a click. The password is hidden again when its form is sent or reset, and has `spellcheck="false"`, so a browser that checks spelling online does not get it while it shows. `visible` / `onVisibleChange` (`v-model:visible`), parts, `usePasswordInput`, `hideOnFormEnd` for your own markup, and kit styles with an eye icon. No new dependency.
- e05241f: New: Popover, a panel next to a button with things to read or to use, such as filters or a share link. Focus goes into it and back to the button, unless the user clicked or tabbed to something else outside; the panel is rendered at the end of `<body>`, but Tab keeps the order of the page, from the button into the panel and on to what follows it. It closes on Escape, on a click or focus outside, and with `PopoverClose`, whose own words name it for screen readers (the engine's English "close" label is not set). A Select or a Combobox inside closes first and leaves the popover open; messages do not close it. `modal` keeps focus inside like a dialog. Its content is a `dialog` named by `PopoverTitle` or an `aria-label`, and its trigger can have a Tooltip. The simple `Popover`, parts, `usePopover`, `placement`, `offset`, `initialFocus`, `finalFocus`, and kit styles.
- b7d64a3: New: Steps, the steps of a longer task such as a checkout. An ordered list where the open step has `aria-current="step"` and a step that is done says so after its label ("completed", `uz`: "bajarilgan", `ru`: "выполнен"); back and next buttons are named in the language of the texts ("Back" / "Next", `uz`: "Orqaga" / "Keyingi", `ru`: "Назад" / "Далее") and at either end say that they do nothing instead of dropping the focus. Steps are done in order by default; those done can always be opened again, and `linear={false}` opens any. Every content stays on the page, hidden while another step is open, so the fields of a form keep what was typed. `step` / `onStepChange` (`v-model`), `defaultStep`, `orientation`, `completed`, `actions={false}` for your own buttons; a step out of range is brought into it and a fraction is rounded down, so a value from a URL cannot break it. The simple `Steps`, parts, `useSteps`, and kit styles. Shapeon's own code, no new dependency.

### Patch Changes

- 2e3c346: DatePicker: text typed right after a day is chosen is no longer written over, and a refused day keeps its mark.
  
  - After a day was chosen (typed and Enter, or picked), the engine wrote its text into the input a frame later, over whatever the user had typed since. Typing went on in the input and a fast typist's text was replaced. Now a day that the user chose does not overwrite text typed after it; a day that the app sets on its own is still written.
  - A day typed and refused (after `max`, before `min`, unavailable, a range too long) right after another day was chosen kept its text and mark only when the render of the first day came first: in React it often did not, and in Vue the value and the refusal could come in one render. The steps that follow a change (the render of the new value, the restore after a change the app refused, the engine's own writes) now leave a refusal made after that change alone.
- Updated dependencies [2e3c346]
- Updated dependencies [c5daa89]
- Updated dependencies [3fcf7e3]
- Updated dependencies [e05241f]
- Updated dependencies [b7d64a3]
  - @shapeon/core@0.6.0

## 0.5.2

### Patch Changes

- Updated dependencies [ccde8a9]
  - @shapeon/core@0.5.2

## 0.5.1

### Patch Changes

- b141e64: Combobox, DatePicker and DateRangePicker: `clearable` shows a button that empties the value, as on Select. It sits before the button that opens the list or the calendar, is named by `clearLabel`, and shows only while there is something to clear. A combobox loses its text with the value, and a picker a refused text with it; the focus goes to the input. The kit draws it as the clear button of Select.
  
  `ComboboxClearTrigger` and `DatePickerClearTrigger` hide in a disabled or read-only control, where the engine showed them though a click did nothing; the one of a combobox also hides for a value whose item is not known yet, as the input shows nothing to clear.
- Updated dependencies [b141e64]
  - @shapeon/core@0.5.1

## 0.5.0

### Minor Changes

- 3d61765: Combobox: `multiple` makes the value a list. The picked items show as tags before the input, each with a button that takes it out; the list stays open after a pick and the input empties for the next search; Backspace in the empty input takes out the last tag. Search, results from a server and long lists work as with one value, and a picked item stays a tag when server results leave it out. The form gets each value under the same name. New: `ComboboxTags`, `renderTag` / the `tag` slot, `ComboboxValue` and `ComboboxChange` types, and in the API `values`, `selected`, `removeValue`, `multiple` and `editable`. Without `multiple`, the types and the DOM are as before. The kit wraps the tags in the control.
- a772238: DateRangePicker: `maxDays` is the longest range, with both ends counted. Once the first day is picked in the calendar, the days too far from it cannot be the end, and a longer typed range is not taken.
  
  DatePicker and DateRangePicker: a typed day that cannot be chosen (before `min`, after `max`, or unavailable) is no longer moved to the nearest day that can be, nor dropped. Its text stays, the input is marked `aria-invalid`, and the form does not go until it is mended, with the reason from the new texts `datePicker.unavailable` and `datePicker.tooLong`. Typing again, a pick or a new value from the app takes the mark off. The kit draws the control red while one of its inputs is marked. A full `Texts` of your own needs the two new texts.
- 60ba86b: Select: `clearable` shows a button that empties the choice, over the end of the trigger, while something is selected; `clearLabel` names it (texts: `select.clear`). A click closes an open list, and the focus goes back to the trigger. A disabled or read-only select shows no button and cannot be emptied by it. A full `Texts` of your own needs the new `select.clear`; an override with `withTexts` does not. With the parts: `SelectControl` holds `SelectTrigger` and `SelectClearTrigger`. The kit draws the button with a new `--shapeon-icon-close`.
- 589902e: Tag: `onRemove` (`@remove` in Vue) adds a button that takes the tag out, named by `removeLabel` and the tag's words ("Remove Toshkent"; texts: `tag.remove`). When the tag is gone, the focus moves to the next tag's button, or the one before. The core's `removeTag` does that for your own markup. The kit draws a cross in the tag's colour. A full `Texts` of your own needs the new `tag.remove`.

### Patch Changes

- Updated dependencies [3d61765]
- Updated dependencies [a772238]
- Updated dependencies [60ba86b]
- Updated dependencies [589902e]
  - @shapeon/core@0.5.0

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
