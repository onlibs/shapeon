# Failures journal

Every failure of a test, a check or a push gets an entry here, also when a run again passes. "Flaky" is not a status: a failure has a cause, found or not yet.

- **Status** is one of: **Fixed** (cause proven, fix in, proof given), **Cause found** (proven, not fixed yet), **Cause not found** (open: what was tried, what is known), **Environment** (the machine, not the code, with proof).
- An open entry is closed only with a proven cause, never because the failure stopped coming.
- Before running a failed run again, copy `playground/test-results` out of the way: the next run deletes it, and with it the page snapshot (`error-context.md`) and the trace (`trace.zip`, kept for every failed test; open it with `npx playwright show-trace`).

## Open

### 2026-12-31: Firefox, React recovered from an error when a tab opened

- **Where:** `navigation.spec.ts:78` "tabs: opened by hand, upright, and what is typed stays", `react-firefox`, shard 2/8 of the CI run of pull request 156. It passed on the retry. The pull request changed Kanban only; the tabs and the page are as on `dev`. Copies, with the log and the trace, in `.shapeon-failures/2026-12-31-pr156-flaky/`.
- **Seen:** the test's own steps all passed; the fixture failed it on a page error: React's "There was an error during concurrent rendering but React was able to recover by instead synchronously rendering the entire root". React says this when a render throws and the same render, done again at once, does not.
- **Status:** Cause not found.
- **What the trace shows:** the error came 14 ms after Enter opened "Look". The render of that press and its commit went through; React's own marks then show a second render of `TabsRoot`, `TabsList` and both `TabsContent`, scheduled from an effect (Default lane), marked "Errored", then its commit. The page error carries only React's message and stack, not the error thrown (its `cause`).
- **Ruled out:** Vite loading a dependency again (the `?v=` hashes differ per file, as always). Nothing in Shapeon's tabs, `useControlled`, `useGiven` or Zag's tabs, `useMachine`, `useBindable` and `useTrack` throws during a render, except `useGiven` for an `api` that comes and goes, which this page does not do. It has not come before: the e2e annotations of the last 25 commits on `dev` and 15 merged pull requests have no such error.
- **Tried:** the test alone on `react-firefox`, locally 40 times and 300 times with 12 workers, and in CI's own container 1200 times (six jobs of 200, a probe branch run once and deleted): 1540 of 1540 passed.
- **Next:** the fixture now writes the `cause` of such an error to the console, so if it comes again the test fails with the error thrown and where.

### 2026-12-31: WebKit, the menu of a right click opened 1022 px to the right of the pointer

- **Where:** `popups.spec.ts:122` "a right click opens the menu of the area", `vue-webkit`, once, in the second full push run of `feat/sortable-list` (1204 passed, 1 failed). Copies, with the trace, in `.shapeon-failures/2026-12-31-sortable-push2/`.
- **Seen:** `expect.poll(...).toBeLessThan(20)` got 867.54 for 5 s: the menu stood still, in the wrong place.
- **Status:** Cause not found.
- **What the trace shows:** the click went to the viewport point (145, 318.68), inside the area (24, 305.69, 1232×109). The page was scrolled to 12288 and not across. The positioner has `--reference-width: 0px` (the menu was placed at a point, as for a right click), `--y: 12614px` (= 12288 + 318.68 + the 8 px gutter: the height is right), `--x: 1011.5px` and `data-placement="bottom-end"`, with the menu 156 px wide. So the point it was placed at had x ≈ 1167.5, not 145: 1022.5 px to the right. The engine (Zag menu 1.49) takes that point from `clientX`/`clientY` of the `contextmenu` event.
- **Ruled out:** a page that scrolls across, which would add `scrollX` to x only. A probe on the same branch measured `scrollWidth` = `clientWidth` = 1280 on vue-webkit, react-webkit and vue-chromium; only carousel slides reach past the edge, inside their own box. The sortable list code does not touch menus and listens on the window only while a press on its item is followed.
- **Tried:** the test alone, 15 times each on vue-webkit and react-webkit: 30 of 30 passed.
- **Next:** CI now runs the browser tests on every pull request, WebKit on Linux. If it comes again, log `clientX` of the `contextmenu` event and the anchor point in the test.

### 2026-12-30: a double click on a menu item landed outside the menu

- **Where:** `popups.spec.ts:17` "a menu from data, with the pointer", `react-webkit`, in the full push run of `docs/copy-page` after `dev` was merged into it. The branch changes only the docs; the playground and the components are as on `dev`. Copies in `.shapeon-failures/2026-12-30-copy-page-merge/`.
- **Seen:** `locator.dblclick` on "Rename" timed out after 30 s. Playwright found the item visible, enabled and stable, but at its middle the topmost element was "Inner area", the area of the context menu that lies under the open File menu. The events went there, outside the menu, and the menu closed with nothing chosen. The page snapshot shows the log empty and no menu open. The next two tries hit `<html>`, then the item was gone from the DOM.
- **Status:** Cause not found.
- **Known:** the menu was on screen but did not take the pointer at the point Playwright measured, a moment after measuring it.
- **Tried:**
  - the test alone, 20 times on `react-webkit`: passed;
  - the popups spec 5 times on `react-webkit`: 105 of 105 passed;
  - the test 40 times with 8 workers: passed;
  - the popups spec on every project, 8 times with 12 workers: 76 of 1008 failed in 22 min. Those were other tests timing out (tooltips, right clicks, menus in menus, mostly in Firefox) under a load far beyond a push run, and none of them failed this way; the same test failed once at its last step (`toBeFocused`, 5 s).
- **Ruled out:**
  - content loading later and pushing the page down: the File button's place was logged every frame for 3 s after the page opened, in React and Vue, Chromium and WebKit, and it never moved;
  - the menu staying behind in a scroll: popups are placed `absolute` (Zag's default), so they move with the page;
  - a kit rule that takes the pointer from a menu or its disabled items: there is none (the only `pointer-events: none` is a carousel's hidden arrows).
- **Next time:** the e2e run kept no traces then, so only the snapshot was there. Since `test/keep-traces`, every failed test keeps its trace in `test-results`: copy it with the rest, and read where the menu stood at the click.

### 2026-12-29: "ENOTDIR" in the log of the Nuxt build

- **Where:** `examples/nuxt` build, in every full push run (seen in two runs that passed).
- **Seen:** `Error: ENOTDIR: not a directory, open '…/unimport/dist/chunks/detect-oxc.mjs/package.json'`, with a stack through `mlly` and `local-pkg`. The build goes on and ends with "Build complete"; no test fails.
- **Status:** Cause found, not ours to fix: Nuxt's `unimport` asks `local-pkg` whether `oxc` is installed, and `mlly` reads a file as if it were a folder; the error is caught and only logged.

### 2026-12-29: WebKit, a tooltip did not open in the axe test

- **Where:** `playground/tests/quality.spec.ts:4` "axe finds nothing, closed and open", `react-webkit`. The run had `times`, `parity`, `quality` and `kit` specs on all projects, default workers, the first run after the TimeInput changes.
- **Seen:** at line 39, after `hover()` on the "Keep" button: `expect(locator).toBeInViewport() failed`, `element(s) not found`, for `getByRole('tooltip')`. The test failed after 25.1 s.
- **Status:** Cause not found.
- **Tried:**
  - alone, 3 times: passed;
  - 8 copies with 8 workers: the first run failed 7 of 8 at about 1.7 min each, the second passed 8 of 8; those were the 90 s timeout of `test.slow()` (see the entry of 2026-12-31 under Closed), not this failure;
  - the same four specs again, with traces kept on failure: 57 of 57 passed;
  - under CPU load (8 `yes` processes), 4 copies with 2 workers: passed.
- **Known:** the tooltip has `closeOnScroll: false`, so a scroll does not close it while it waits for its open delay (Zag's `trackScroll` effect returns early). The page snapshot of the failure was lost: the next run deleted `test-results`.
- **Next time:** keep `test-results` first, then read the snapshot and the console of the failed run.

### 2026-12-25: WebKit, "The provided value is non-finite"

- **Where:** 4 tests in `react-webkit` during the full push run of the ToggleGroup branch, among them `dates.spec.ts` "a range of a week at most" and `dialog.spec.ts` "a select inside closes first, the dialog stays".
- **Seen:** the fixture failed them on a page error: `TypeError: The provided value is non-finite`.
- **Status:** Cause not found.
- **Tried:** 4 runs again did not bring it back. WebKit gives this message for an `IntersectionObserver` threshold, event constructors and `animate()`, measured in the browser; none of those calls in the page code can get `NaN`.
- **Known:** since then the fixture records a page error with its stack, so the next time it comes, its source is in the report. It has not come in the full runs since.

### 2026-12-23: "ResizeObserver loop completed with undelivered notifications"

- **Where:** the Vite server log during full runs on 2026-12-23 and 2026-12-26, from a Vue page.
- **Seen:** `[Unhandled error] Error: ResizeObserver loop completed with undelivered notifications.` No test failed on it.
- **Status:** Cause not found.
- **Known:** it is older than the Carousel: with the Carousel section taken off the page it still came, at the table tests.

## Closed

### 2027-01-03: WebKit in CI, the page moved 179 px after the time zone picker opened

- **Where:** `kit.spec.ts` "the kit page: the time zone picker stands over the calendar, and its list scrolls to the zone the keys are on, not the page", `vue-webkit`, shard 8/8 of the CI run of pull request 182, on the first try and on the retry. The other 173 tests of the shard passed. Copies of the log and the traces in `.shapeon-failures/2027-01-03-pr182-shard8/`.
- **Seen:** `expect(window.scrollY).toBe(scrolled)` got 5090 for 4911, after the list had been paged down and back up.
- **Status:** Fixed.
- **Cause:** the trace's snapshots hold the page's scroll. It was 5581, then 4911 after the click on the button (Playwright brought it into view), and 4911 when the test read it, right after the field had the focus. It was 5090 at the next snapshot, with no action between. The list's paging never moved the page. The field was below the screen, and the browser brings a focused field into view. A probe on the kit page logged `scrollY` around `focus()`, with the button at the bottom of the screen. Chromium and Firefox scroll inside `focus()` (4911 → 5445). WebKit scrolls 55 ms later (4911 → 4911 in `focus()`, then a scroll event at 5443). In CI, the test read the page inside those milliseconds; locally, `toBeFocused` returns after them, and the same test without the fix passed 15 of 15.
- **Fix:** the test puts the button at the bottom of the screen, so the field always starts out of sight. It waits until the field is all in view, then reads the page. The behaviour stays: bringing the focused field into view is right.
- **Proof:** the probe above; the fixed test passed 30 of 30 (10 in each browser).

### 2027-01-03: the first push of the time zone picker stopped in the pre-push hook: `pnpm: command not found`

- **Where:** `git push` of `feat/calendar-zone-picker`, locally, before any test ran.
- **Seen:** `.githooks/pre-push: line 92: pnpm: command not found`, then "pnpm check failed"; nothing was pushed.
- **Status:** Environment.
- **Cause:** the shell of the push had not run `nvm use`, so Node and pnpm were not on its `PATH`; the hook runs in the pushing shell. The same `pnpm check` had passed minutes before in a shell with `nvm use`.
- **Fix:** none in the code; the push runs again from a shell with `nvm use 22.22.3`, as `CLAUDE.md` says for every shell that runs pnpm.

### 2027-01-03: the new kit test of the time zone picker failed three times while it was written

- **Where:** `kit.spec.ts` "the kit page: the time zone picker stands over the calendar, and its list scrolls to the zone the keys are on, not the page", `vue-chromium`, `vue-firefox` and `vue-webkit`, locally, on `feat/calendar-zone-picker`, before the first push. Copies of the logs and the traces in `.shapeon-failures/2027-01-03-zone-picker-kit/`.
- **Seen:** (1) the button of the zone stood 279 px left of the views, not next to them; (2) the zone shown was outside the box of its list after it opened, though the list had scrolled; (3) with that fixed, in WebKit the page had scrolled by 136 px, and in Chromium the zone was still a pixel outside.
- **Status:** Fixed.
- **Cause:** (1) the kit rule `trigger + views { margin-inline-start: 0 }` came before the views' own rule, `margin-inline-start: auto`, of the same weight, so the later one won. (2) The list scrolled by distances measured with `getBoundingClientRect` while the dialog opened with `scale: 0.97` (the pop-in animation): the distance was 2.4% short. Measured in the trace: the list 0.976 of its size, the zone 262 px below the list's bottom. (3) The page had moved after the test read it, before the click: Playwright brings the button into view, and the focus brings the field of the list into view (see the entry of pull request 182 below); and the browser cut a fractional `scrollTop` to whole pixels.
- **Fix:** the margin rule after the views' rule; the core divides the distances by the list's drawn size over its `offsetHeight` and rounds the scroll past the zone (`Math.floor` up, `Math.ceil` down); the test reads the page's scroll after the click.
- **Proof:** the three runs failed as described and passed after each fix, in all three browsers; the full run of the specs touched passed (178 of 178).

### 2027-01-03: the parity check clicked into a menu before it was placed, and the menu opened upwards

- **Where:** `parity.spec.ts` "React and Vue make the same DOM: menu open, with a menu in it", `react-chromium`, job "e2e 1/8" of the second CI run of pull request 179; its retry in the same job passed. Copies of the logs of every e2e job, the trace and the page snapshot are in `.shapeon-failures/2027-01-03-pr179-parity-menu/`.
- **Seen:** the snapshots differed in the placement of the "View" menu only: `data-placement="top-start"` on the React page, `bottom-start` on the Vue page.
- **Status:** Fixed.
- **Cause:** the test's own. The step clicked "Share" in the menu right after the click that opened it. On that slow machine the menu was not placed yet: Zag keeps an unplaced menu at `translate3d(0, -100vh, 0)`, out of sight. The trace shows "Share" visible and stable at 328.62 s, then "scrolling into view if needed", then "element is outside of the viewport", four times. Its frames show the page scrolled to the very top at 328.65 s and 328.73 s, with the "View" button far below. The menu was then placed by a button off the screen. Playwright scrolled until the item was in view, and the menu ended up opening above its button. Zag's own focus uses `preventScroll`, so the menu did not scroll the page itself. Proven locally, with the CPU throttled eight times on `react-chromium`: six runs of the step as it was all scrolled the page to the top and opened the menu above (`top-start`); six runs that first wait for "Share" to be in the viewport all opened it below (`bottom-start`), and none scrolled to the top.
- **Fix:** the step waits for "Share" to be in the viewport before it clicks it. All 28 parity tests pass.
- **Seen again:** in the CI run of pull request 181, whose branch came off `dev` before this fix. It was the same job, "e2e 1/8", with the same placements (`top-start` on the React page, `bottom-start` on the Vue page), and its trace again shows the click on "Share" failing four times with "element is outside of the viewport". The retry passed. The logs and trace are in `.shapeon-failures/2027-01-03-pr181-parity-menu/`.

### 2027-01-03: the parity check saw midnight in Tashkent between its React and Vue pages

- **Where:** `parity.spec.ts` "React and Vue make the same DOM: dialog open", `react-chromium`, job "e2e react18 2/2" of the first CI run of pull request 179; its retry in the same job passed. The logs of every e2e job of that run are in `.shapeon-failures/2027-01-03-pr179-parity-dialog/`.
- **Seen:** the two snapshots differed in today only: `data-today` and `aria-current="date"` on January 2 in the first, on January 3 in the second, in two calendars.
- **Status:** Fixed.
- **Cause:** the spec ran on the real clock, and the calendars of the playground mark today in Tashkent, UTC+5. The test ended at 19:00:03 UTC, 00:00:03 in Tashkent: the React page was taken on January 2 there and the Vue page on January 3. Proven locally: with the page's clock started at 23:59:59 in Tashkent, the same test fails the same way, today on January 5 in the React snapshot and on January 6 in the Vue one; started at 23:59:58, midnight comes after both and it passes. `calendars.spec.ts` already starts its clock on a fixed day for this; the parity spec did not.
- **Fix:** the parity spec starts the page's clock at noon on 2027-01-05 in Tashkent, as `calendars.spec.ts` does. All 28 of its tests pass.

### 2027-01-02: WebKit could not click while the screen was locked, and the axe scans timed out

- **Where:** `quality.spec.ts` "axe finds nothing, closed and with lists open" and "… with dialogs, menus, tips and messages open", `react-webkit` and `vue-webkit`, locally, on `feat/calendar-clock-change`: one run, all four. The same tests passed on Chromium in that run. Copies in `.shapeon-failures/2027-01-02-pr179-axe-webkit/`.
- **Seen:** "Test timeout of 180000ms exceeded" at `locator.click` on the "Controlled city" combobox: the element is visible, enabled and stable, then "`<html lang="en">…</html>` intercepts pointer events", retried 321 times.
- **Status:** Environment.
- **Cause:** the Mac's screen was locked: `ioreg` gave `CGSSessionScreenIsLocked=Yes`, locked since 23:24:23, with no input for 24 minutes; the run went from about 23:33 to 23:36:52. WebKit cannot click on a locked screen, with every click on any page failing this way (as on 2027-01-01 and 2026-12-31, below). WebKit tests without clicks passed in the same session: the new clock change tests on `react-webkit` and `vue-webkit`, and the kit tests. The same two axe tests passed on WebKit in 21 to 36 s earlier that day, before the screen was locked.
- **Fix:** none in the code. WebKit's axe scans of this branch are checked by CI, on Linux.

### 2027-01-02: the build stopped on a prop without a comment

- **Where:** `pnpm build`, locally, on `feat/calendar-clock-change`: `packages/mcp` build.
- **Seen:** "Props without a comment in the sources: day (packages/react/src/calendar.tsx:1062)", then "Failed".
- **Status:** Fixed.
- **Cause:** the MCP data of the components takes the comment of every prop from the React sources. The new `CalendarClockChange` gave its props as an inline `{ day: CalendarDayView }`, which has no comment; the other parts of a day use `CalendarDayProps`, whose `day` has one.
- **Fix:** `CalendarClockChange` takes `CalendarDayProps` too. The build then passed.

### 2027-01-02: the check of the clock change band pointed at it outside of the grid's view

- **Where:** `kit.spec.ts` "the hour the clocks skip is a striped band behind the events, at its times", in all three Vue projects, locally, on `feat/calendar-clock-change`: one run. Copies in `.shapeon-failures/2027-01-02-pr179-kit-band/`.
- **Seen:** `expect(received).toContain(expected)`, "Received has value: undefined", at the check that a point in the middle of the band is in the shift's button.
- **Status:** Fixed.
- **Cause:** the test's own. The times of a day open at eight, so the grid was scrolled down and the band, at two, was above its visible part: `document.elementFromPoint` found no element of the calendar there. The positions measured before it passed, as `boundingBox` measures an element wherever it is scrolled.
- **Fix:** the test checks that the grid opened scrolled, then scrolls the band to the middle before it measures and points at it. All three projects then passed.

### 2027-01-02: three new tests of clock changes expected the wrong things

- **Where:** unit tests, locally, on `feat/calendar-clock-change`: `calendar.test.ts` "writes its times as the calendar does…" (one run), then "the day the clocks change shows the times they skip…" in `react.test.tsx` and `vue.test.ts` (one run), then `time.test.ts` "finds the changes of the clocks in a year…" after Boa Vista was added (one run).
- **Seen:** `"before": "2:00 AM"` expected, `"02:00 AM"` received; `Sunday, March 28, 2027. Clocks go…` expected, `Sunday, March 28, 2027, 1 event. Clocks go…` received; for Boa Vista in 2000, a change on February 27 received that was not expected.
- **Status:** Fixed.
- **Cause:** both the tests' own. The calendar writes a time of a 12-hour clock with two digits, as the times of its events (`09:00 AM`). The adapters' test has an event on that day, so the day's name counts it before the clock change. Boa Vista also went back on 2000-02-27: the test had only the two October changes a search for the nearest pair had printed, and a scan of every minute of that year with `longOffset` finds all three.
- **Fix:** the expectations; the code was not changed. The tests then passed.

### 2027-01-02: the axe scan ran past its 180 s on CI machines that ran every test about 1.6 to 1.8 times slower, twice

- **Where:** `quality.spec.ts:4` "axe finds nothing, closed and open": `react-webkit` in shard 4/8 of the first CI run of pull request 178, then `vue-webkit` in shard 8/8 of its second run, each with its retry in the same job. Copies of the logs and traces, and of the same shard of pull request 177, in `.shapeon-failures/2027-01-02-pr178-axe/` and `.shapeon-failures/2027-01-02-pr178-run2/`.
- **Seen:** "Test timeout of 180000ms exceeded", after 3.3 m and 3.2 m. The trace shows no step stuck: each of the twelve scans took 15 to 18 s, one after another, and the test was on its last scans when time ran out.
- **Status:** Environment.
- **Cause:** the machine of that job was slow. The same shard of pull request 177, on the same runner image (`ubuntu-26.04`, 20261220.41.1), ran this test in 1.7 m. The 155 tests the two shards share, apart from calendar and kit tests, took 1044 s in this run against 579 s there: each one 1.3 to 2.7 times longer, 1.77 times at the median. These are the rating, search, select, kanban and other specs, untouched by this pull request. The whole shard took 13.8 m against 6.5 m. In the same run the test took as long as before in its other projects: 1.9 m on vue-webkit, 1.6 m on vue-chromium, 1.2 m on react-chromium. Locally it takes 34 s on both react-webkit and vue-webkit, on this branch too.
- **The second run:** the same code, apart from this journal. Shard by shard, the same tests took 0.59 to 1.58 times as long as in the first run: shards 2 and 4 were slow in the first, shards 1 and 8 in the second, each time about two of the eight. The axe test's WebKit projects are in shards 4 and 8, so it lands on such a machine in about half the runs. On a usual machine it took 1.9 m on this branch, as before (1.7 to 2.1 m in pull requests 176 and 177). The new "Editing events" week adds about 4 %: locally 33.8 to 34.4 s with it, 32.3 to 33.7 s without it.
- **Fix:** the room was too small for the machines CI gets, whatever this branch adds. The twelve scans are now two tests of six: "closed and with lists open", and "with dialogs, menus, tips and messages open", which starts on a fresh page. Each keeps 180 s, about twice what it needs on a slow machine. Locally, all eight projects pass (21 to 36 s each).

### 2027-01-02: three new tests of the event editor expected the wrong things

- **Where:** unit tests, locally, on `feat/calendar-edit-event`: in `calendar.test.ts` "opens the editor by a click on an event…" and "sends nothing for no name…" (one run), then in `react.test.tsx` and `vue.test.ts` "a click on an event opens its editor…" (one run).
- **Seen:** `expected 'plan' to be 'c-event-plan-2027-01'`; the focus on another button where the field was expected; `Cannot read properties of null (reading 'getAttribute')` in both adapters.
- **Status:** Fixed.
- **Cause:** all three the tests' own. The editor keeps the key of the event, `plan`, not the id of its drawn part: the test took the part's id. `visibleText` counts a combining mark alone (`\u0301`) as drawn, as the new-event dialog does, so the name was sent and the editor closed: the test now uses the invisible marks of the new-event test (`\u200b \u200e\u2060`). The adapters' test read the title of the editor after saving a time that repeats, when the editor is already closed and the question is open: it now checks that the editor is gone.
- **Fix:** the expectations. The code was not changed; the same tests then passed (15 of 15 in core, 2 of 2 in the adapters).


### 2027-01-02: the check of an event's edges picked an event with no edge, then lost its calendar

- **Where:** `kit.spec.ts` "the delete button of an event shows where the keys or the mouse are, and deletes it", in all three Vue projects, locally, on `feat/calendar-delete`, after the review found the delete button over the resize edge: two runs. Copies in `.shapeon-failures/2027-01-02-delete-kit-3/` and `-4/`.
- **Seen:** first, under the end of "Samarqand safari" `calendar-event-delete` (Chromium, WebKit) or `calendar-grid` (Firefox) where `calendar-event-resize` was expected; then a timeout waiting for "Dam olish kuni" with an edge.
- **Status:** Fixed.
- **Cause:** both the test's own. A probe of the page shows the trip's part in the week with `data-ends-after` and no resize edge among its children: it goes on past the week, and an event has its end edge only where it ends. The test then switched the calendar to its month, but looked for it as `[data-view="week"]`, which it no longer was.
- **Fix:** the check looks only at events with an edge, `:has(> [data-shapeon~="calendar-event-resize"])`, on the whole page, where only this calendar moves events. 3 of 3 then passed, and the two mutations of the fix (the button back over the end edge, over the foot) fail it.


### 2027-01-02: Chromium's media emulation does not change `hover`, and a rerun went with the old test

- **Where:** `kit.spec.ts` "the delete button of an event shows where the keys or the mouse are, and deletes it", `vue-chromium` only, locally, on `feat/calendar-delete`: two runs. Copies, with the traces, in `.shapeon-failures/2027-01-02-delete-kit/` and `-2/`.
- **Seen:** `expect.poll(opacity('Tungi navbat')).toBe('1')` timed out with "0", after `Emulation.setEmulatedMedia` with `hover: none`.
- **Status:** Fixed.
- **Cause:** the test's own. A probe in Chromium shows `matchMedia('(hover: none)').matches` false and `(hover: hover)` true both before and after `Emulation.setEmulatedMedia({ features: [{ name: 'hover', value: 'none' }] })`: the call takes the feature and changes nothing, so the kit's `(hover: hover)` rule kept the button hidden. In a context with `hasTouch` and `isMobile` the same probe gives `(hover: none)` true. The second run failed the same way because the fix had not been written: the script that edits the test looked for the text as it was before biome formatted it, stopped, and the run went on with the old test.
- **Fix:** the touch part of the test opens the kit page in a Chromium context with `hasTouch` and `isMobile`, where there is no hover. 3 of 3 then passed.

### 2027-01-02: the new delete tests spied on the wrong console, and the Vue calendar did not take `onEventDelete`

- **Where:** `pnpm vitest run packages/core/src/calendar.test.ts`, the Vue adapter test, and `pnpm typecheck`, locally, on `feat/calendar-delete`.
- **Seen:** "expected "warn" to be called with arguments"; in Vue, `data-deletable` missing on the events; then `Cannot find name 'CalendarEventDeletion'` in both adapters.
- **Status:** Fixed.
- **Cause:** the core test spied on `console.warn`, while the calendar's warnings go out with `console.error` (the test of a moved time checks `error` for the same reason). The Vue calendar lists each option as a prop, and `onEventDelete` was not in the list: it landed on the root as an attribute, unread, as the comment over the list says. The adapters re-exported the two new types without importing them.
- **Fix:** the test spies on `console.error`; `onEventDelete` is in the props of the Vue calendar; both adapters import the types they re-export.

### 2027-01-02: the plain test page had no room for a drag over the times, and a test name was taken

- **Where:** `calendars.spec.ts` "a drag over empty times asks the name of the new event", in all six projects, and `parity.spec.ts` "calendar new event named", locally, on `feat/calendar-new-event-name`: three runs. Copies, with the traces, in `.shapeon-failures/2027-01-02-new-event-name/`, `-2/` and `-3/`.
- **Seen:** first, no dialog ("element(s) not found"); then a dialog for "Thursday, January 7, 2027, 02:00 to 15:45" instead of Saturday 11:00 to 12:00; then the last step saw one "Lunch" button where none was expected.
- **Status:** Fixed.
- **Cause:** all three were the new test's own. The trace of the first run shows the mouse at y 1187.5 in a viewport 720 tall: the test measured the hours on the Planning event, below the screen, so the press reached no column. A probe of the plain page then showed why the second run landed on Thursday: without the kit, the columns of a week stack, each as wide as the grid, and Saturday's is 0 px tall, while the core reads a point as the nearest column and a minute by that column's height over 24 hours. The third: the page already has "Lunch, 12:00" on Tuesday, and the test used that name for the event it called off.
- **Fix:** the test gives the plain page's times the kit's shape with a style tag (days side by side, a minute to a pixel), scrolls the hour near the top of the screen, and names the events "Retro" and "Coffee", looked for in Saturday's column. 6 of 6 and the parity step then passed.

### 2027-01-02: the new tests of a new event's name expected the wrong form of a date, and a name biome refuses

- **Where:** `pnpm vitest run packages/core/src/calendar.test.ts` and `pnpm biome check`, locally, on `feat/calendar-new-event-name`.
- **Seen:** 2 tests failed with `expected [] to deeply equal [...]`: the drag no longer gives the app the event before its name is asked. Then 5 new tests failed on "Tuesday, January 5, 2027" where they expected "Tuesday, 5 January"; biome refused a variable named `escape`, the name of a global.
- **Status:** Fixed.
- **Cause:** the change itself for the first two: the times of a new event now wait for the name, so the old tests send the dialog's form. The rest were mistakes in the new tests: the English date has the month first and the year, as every other test of this file shows.
- **Fix:** the tests send the form with a name, the dates are written as the texts give them, and the variable is `closed`. 145 of 145 passed.

### 2027-01-02: the pre-push hook found no `pnpm`

- **Where:** `git push` of `fix/calendar-short-event-name`, locally.
- **Seen:** `.githooks/pre-push: line 92: pnpm: command not found`, then "pnpm check failed" and the push refused.
- **Status:** Environment.
- **Cause:** the shell that ran the push had not loaded nvm, so Node 22 and its `pnpm` were not on the `PATH`; the hook runs in the shell's environment. The same check passed minutes before in a shell with nvm loaded.
- **Fix:** the push again with `source ~/.nvm/nvm.sh && nvm use` first, as the setup rule says for every shell that runs pnpm. Never `--no-verify`.

### 2027-01-02: `pnpm check` with kit.css 23 B over its limit

- **Where:** `pnpm check`, locally, on `fix/calendar-short-event-name`.
- **Seen:** "Package size limit has exceeded by 23 B" for `kit/kit.css`.
- **Status:** Fixed.
- **Cause:** the new rule that keeps the name of a short event (`flex: none` on the title in the times, with its comment); the kit's CSS is measured as written, not minified.
- **Fix:** the limit raised to the file's 17 313 B, rounded up: 17.32 kB. The next run passed.

### 2027-01-02: a cut warning was 10 characters longer than the test took

- **Where:** `calendar.test.ts` "cuts a huge zone in its warning, and forgets old warnings past two hundred", locally, on `feat/calendar-zones`, its first run.
- **Seen:** `expected 411 to be less than or equal to 401`.
- **Status:** Fixed.
- **Cause:** the test measured what `console.error` got, and `warn()` puts `[shapeon] ` (10 characters) before each message. The cut itself was right: 400 characters and `…`.
- **Fix:** the test expects exactly 411, and says why.

### 2027-01-02: Vue read no `secondaryTimeZones`, and no `repeatScope` either

- **Where:** `vue.test.ts` "calendar: other time zones at the side of the times, and an event in its own zone", locally, on `feat/calendar-zones`. The same test in React passed.
- **Seen:** `expected '' to be '2'`: the root had no `--shapeon-calendar-zones`.
- **Status:** Fixed.
- **Cause:** Vue's `CalendarRoot` names each option as a prop in `rootProps`, a plain object. An option left out of it is not a prop: Vue puts it on the root as an attribute, and the calendar never reads it. `secondaryTimeZones` was new and left out. Looking at the list, `repeatScope` was left out too, since the repeat move (pull request 172): in Vue, `repeatScope` as a prop did nothing, and the calendar asked. React takes its options from `calendarOptionKeys`, typed by `CalendarOptions`, so it had both.
- **Fix:** both are props now, and the list `satisfies Record<keyof CalendarOptions | 'api', …>`: an option left out is a type error. Proven by taking `snap` out (TS2741). A new Vue test gives `repeatScope: 'all'` and checks that nothing asks and the change has scope `all`; taking either prop out of the list fails its test.

### 2027-01-02: the core types stopped on `Object.hasOwn`

- **Where:** `tsc` in `packages/core`, locally, on `feat/calendar-zones`, right after `biome check --write`.
- **Seen:** `TS2550: Property 'hasOwn' does not exist on type 'ObjectConstructor'`.
- **Status:** Fixed.
- **Cause:** the code read a zone name with `Object.prototype.hasOwnProperty.call(…)`; Biome's fix rewrites that to `Object.hasOwn`, which is ES2022, and the packages are built for ES2019.
- **Fix:** `const ownKey = Object.prototype.hasOwnProperty` at the top of the module, then `ownKey.call(…)`, as `data-table.ts` does; Biome leaves it as it is, and the types pass.

### 2027-01-02: a week's hours had a new field the test did not expect

- **Where:** `calendar.test.ts` "shows the seven days of the week of its day, with the hours of the day", locally, on `feat/calendar-zones`.
- **Seen:** `expected { hour: 9, label: '09:00', zones: [] } to deeply equal { hour: 9, label: '09:00' }`.
- **Status:** Fixed.
- **Cause:** the change gave each hour `zones`, its time in the other zones; the test compared the whole object.
- **Fix:** the test expects `zones: []`, as a calendar without `secondaryTimeZones` has.

### 2027-01-02: `pnpm check` over the size limits with the other time zones

- **Where:** `pnpm check`, locally, on `feat/calendar-zones`.
- **Seen:** 29 limits over, from 1 B (breadcrumbs) to 507 B (React calendar). After the review fixes, three again: the React calendar by 45 B, the Vue calendar by 66 B, all of React by 116 B.
- **Status:** Fixed.
- **Cause:** the calendars grew by the zones (about 0.5 kB, then the bounded warnings and the skipped hour), and the kit's CSS by their styles (82 B). Every bundle that reads the texts grew by `inZone` in three languages: the texts of the core go into each of them whole, and brotli packs the same words in each bundle a little differently (1 to 41 B).
- **Fix:** each limit raised to its bytes, rounded up to 0.01 kB, read from `size-limit --json`. The next run passed.

### 2027-01-02: `pnpm check` on the repeat move: a lint rule, the formatter, and the size of kit.css

- **Where:** `pnpm check`, locally, on `feat/calendar-repeat-change`, three runs.
- **Seen:** first, `noShadowRestrictedNames` on a test variable named `escape` in `calendar.test.ts`, and the formatter on `components.css`. Then `kit/kit.css` over its new limit by 21 B. Then, with the limit at 17.19 kB, over it by 1 B.
- **Status:** Fixed.
- **Cause:** the variable shadowed the global `escape`. The new `:where(…):hover` selector of the question was one line longer than the formatter takes. The kit's CSS is measured as it is, not minified (`"rolldown": false`), so the lines the formatter made are 21 B more. The limit of 17.19 kB was read from the size printed, rounded, not from the bytes: the file is 17 191 B.
- **Fix:** the variable is `off`; the CSS is formatted; the limit is `ceil(17191 / 10) / 100` = 17.20 kB, as the rule says. The next run passed.

### 2027-01-02: the build stopped on a prop without a comment

- **Where:** `pnpm build`, locally, on `feat/calendar-repeat-change`, in `packages/mcp`.
- **Seen:** "Props without a comment in the sources: scope (packages/react/src/calendar.tsx:396)". The size check after it measured the old build.
- **Status:** Fixed.
- **Cause:** the props of `CalendarQuestionChoice` were a type of the React adapter, `{ scope: CalendarRepeatScope }`, with no comment. The MCP server reads each prop's comment from the sources.
- **Fix:** the core has `CalendarQuestionChoiceProps` with a comment on `scope`, as `CalendarViewTriggerProps` has on `view`, and both adapters use it. The build passed.

### 2027-01-02: "pnpm: No such file or directory" in a run of the specs

- **Where:** a local run of `calendars.spec.ts`, `kit.spec.ts` and `parity.spec.ts`, on `feat/calendar-repeat-change`: exit 127, no test ran.
- **Status:** Environment.
- **Cause:** that shell did not load nvm, so pnpm was not on its path. Proof: the log has that line alone. The same command with `nvm use 22.22.3` ran: 105 passed, 177 skipped (the kit page tests run in the Vue projects only).

### 2027-01-02: a rerun of the repeat question tests ran the tests unchanged

- **Where:** `--last-failed` of the 5 failures below, on `feat/calendar-repeat-change`. Copies in `.shapeon-failures/2027-01-02-repeat-question-e2e3/`.
- **Seen:** the same 5 failures again.
- **Status:** Fixed.
- **Cause:** the script that was to change the two tests stopped at its first check, with an `AssertionError` in the same command: the formatter had put the test's parameters on lines of their own, so the text it looked for was not there, and nothing was written. The tests ran as they were.
- **Fix:** the change was made against the formatted text; the 5 tests then passed.

### 2027-01-02: the kit drag of a repeating time measured its column before it scrolled; WebKit Tab

- **Where:** the new tests "the kit page: a time of an event that repeats, dragged, asks…" (vue-chromium, vue-firefox, vue-webkit) and "calendar: a moved time of an event that repeats asks which times change" (react-webkit, vue-webkit), locally, on `feat/calendar-repeat-change`. Copies in `.shapeon-failures/2027-01-02-repeat-question-e2e2/`.
- **Seen:** on the kit page, the moved time was 49 px (293 px in WebKit) from where the test had it; in WebKit, "This and following events" was not focused after Tab.
- **Status:** Fixed.
- **Cause:** on the kit page the test took the box of Thursday, then scrolled the times to bring Wednesday's time into view: the box was old. The time was where it should be: its name, with 16:00 to 16:30, passed just before. WebKit on macOS does not go to a button with Tab, only with Alt and Tab, as the other specs already take it (`dialog.spec.ts`, `popups.spec.ts`).
- **Fix:** the test measures the column again after the answer, and uses Alt+Tab in WebKit. The 5 passed, then the whole of the three specs.

### 2027-01-02: a pointer drag of a repeating time did not start on the plain playground page

- **Where:** the new test "calendar: a moved time of an event that repeats asks which times change", all six projects, locally, on `feat/calendar-repeat-change`. Copies in `.shapeon-failures/2027-01-02-repeat-question-pointer/`.
- **Seen:** no question after the drag; the page said the time had been clicked ("standup 2027-01-06T10:00").
- **Status:** Fixed.
- **Cause:** the test's geometry. The plain page has no styles for the calendar, so a day's column is as tall as its one event, 23 px, and the test's hour, a 24th of it, was 0.96 px: the trace has the mouse moved from 353 to 353.96. A drag starts only past 4 px (`dragStartDistance`), so the press was a click.
- **Fix:** the pointer drag is tested on the kit page, where an hour is 48 px (checked there by another test); the plain page tests the keys, the Space that puts the time down, and each answer.

### 2027-01-02: the first runs of the repeat move unit tests

- **Where:** `calendar.test.ts` "moving a time of an event that repeats", locally, on `feat/calendar-repeat-change`, while the code and tests were being written.
- **Seen:** the focus was not on the first answer after Enter put a time down; a rule of the second Monday moved to the second Tuesday was not offered "all"; lint `noAssignInExpressions` on `(left ??= new Map())`; after the review, "no cleaning" in the new test of an event of whole days.
- **Status:** Fixed.
- **Cause:** the keyboard handler set the focus back to the event after `finish`, over the focus on the question. The check that a moved rule follows the move compared the number of times in 1096 days exactly: at the edge of that span one rule has a time the other has a day later, a difference of 1.
  The last was the test's own: it looked for the bar on Monday for Enter, after Shift and the right arrow had picked it up, and a bar picked up is drawn on the day it goes to, Tuesday.
- **Fix:** `finish` says whether it asked, and the focus goes to the event only when it did not; the count may differ by 1; a plain `Map`; the test presses Enter on the bar where it is drawn. The tests caught each, and pass.

### 2027-01-02: the first runs of the repeating events unit tests

- **Where:** `calendar.test.ts` "events that repeat", locally, on `feat/calendar-repeat`, while the tests were being written.
- **Seen:** four wrong expectations, one at a time:
  1. February days expected in the month of January 2027: the month's weeks end on January 31, as January 1 is a Friday and the week starts on Monday.
  2. "10:00 to 10:15" expected, "10:00 AM to 10:15 AM" came: English has a 12-hour clock, and the test had no `hourCycle`.
  3. The same in the test of the clock change.
  4. After the review, the warning of a count that is not reached did not come for the event "rare": its start `1000-01-01` was never read, as the start of that day in Tashkent is in the year 999 in UTC, before the first year the time engine takes. The test had checked that "rare" draws nothing, which it did for that reason, not for its rule.
- **Status:** Fixed.
- **Fix:** the tests expect the weeks the month has, use `hourCycle: 24`, and "rare" starts on `1000-01-02`; its warning now comes, with "only 1 of them are found". The year 1000 bound is the engine's, older than this work.

### 2027-01-02: the repeating events e2e test counted the week of the wrong day

- **Where:** `calendars.spec.ts` "calendar: an event that repeats comes on each of its days…", all six projects, locally, in its first run on `feat/calendar-repeat`. Copies in `.shapeon-failures/2027-01-02-calendar-repeat-week/`.
- **Seen:** in the week view `toHaveCount(3)` of the Standup buttons got 2.
- **Status:** Fixed.
- **Cause:** the test's own expectation. It expected the week of January 5 (Monday 4, Wednesday 6, Friday 8). A click on the Standup of January 13 just before had moved the calendar's day there, as a click on an event does, so the week shown was January 11 to 17: the page snapshot has the column headers "Monday, January 11, 2027" to "Sunday, January 17". Friday 15 is left out by `except`, so 2 is right.
- **Fix:** the test checks the week of January 13: the column of January 11 is there, Monday and Wednesday have a Standup, Friday 15 has none. It passed in all six projects, and with the whole `calendars.spec.ts` and `parity.spec.ts` (67 of 67).

### 2027-01-01: the text area drag test does not move the corner in WebKit on Linux (CI)

- **Where:** PR #169, CI shards `e2e 3/8` (react-webkit) and `e2e 7/8` (vue-webkit), "a text area that grows with its text can be dragged by its corner, without a jump": the height stayed 63 after a drag of 60 (`expect(dragged).toBeGreaterThan(start + 40)`), and again on the retry. It passes in WebKit on macOS, and in Chromium and Firefox on Linux. Logs and traces in `.shapeon-failures/2027-01-01-pr169-ci/`.
- **Status:** Environment.
- **Known:** the trace has the mouse pressed 3px inside the bottom right corner and moved down by 60. The DOM snapshots have `min-height: 63px` on the text area during the press, so the `pointerdown` reached it and our code saw it. The browser still did not resize it.
- **Cause:** in that browser the corner of any text area does not follow the test's mouse, with or without our code. Its scroll bars are 0px thick, and WebKit sizes the resize corner by the thickness of a scroll bar, so there is no corner to grab.
- **Proof:** the test now drags a plain text area with none of our code first. In the next CI run (head 0734400), both WebKit projects printed "a plain text area's corner did not follow the mouse (60 → 60); scroll bars are 0px thick here." The same plain text area grows in Chromium and Firefox on Linux, and in all three engines on macOS, where the whole test passes.
- **Fix:** none in the code. Where the plain text area does not move, the test is skipped with that reason, and it prints what it saw. Where it moves, the test runs in full: Chromium and Firefox in CI, WebKit on macOS.

### 2027-01-01: the plain text area of the drag test shrank in Firefox

- **Where:** `fix/textarea-resize`, locally, react-firefox and vue-firefox, the drag test: the plain text area went from 60 to 15 after a drag down of 40 (`expect(followed.height).toBeGreaterThan(80)`). Logs in `.shapeon-failures/2027-01-01-textarea-drag-e2e/run5/`.
- **Status:** Fixed.
- **Cause:** the test put the plain text area at the end of the page. It cannot scroll to the middle of the screen there, so a drag down of 40 took the mouse below the viewport, and Firefox read that as a drag up.
- **Proof:** with the plain text area fixed 100px from the top of the screen, the same drag makes it taller in all six projects.
- **Fix:** the plain text area is `position: fixed` near the top.

### 2027-01-01: the new drag test of the text area failed twice while I wrote it

- **Where:** `fix/textarea-resize`, locally, `choices.spec.ts` "a text area that grows with its text can be dragged by its corner, without a jump". (1) all six projects: the height stayed 63 after the drag. (2) react-chromium and vue-chromium: after a drag up, 123 stayed, not 63. Logs in `.shapeon-failures/2027-01-01-textarea-drag-e2e/`.
- **Status:** Fixed.
- **Cause:** (1) the test: the text area is at `y` 1140 in a viewport 720 high, so the mouse pressed outside the page. (2) the code: on `pointerdown`, it measured the text at `height: auto` and put the height back. After that layout, Chromium does not make the element smaller during that drag. Firefox and WebKit do.
- **Proof:** (1) the box of the text area, printed: `y` 1140, viewport 720. (2) a plain text area, 150px high, dragged up by 30 in each engine: with nothing on `pointerdown`, 120 everywhere; with only a `min-height` set there, 120 everywhere; with the measurement there, Chromium stays at 150 and Firefox and WebKit go to 120.
- **Fix:** (1) the test puts the text area in the middle of the screen before each drag. (2) the code does not measure on `pointerdown`: the least height of a drag is the text's height from the last measurement. The test passes in all six projects; with the measurement put back, it fails in Chromium only.

### 2027-01-01: a push stopped at the hook: `pnpm: command not found`

- **Where:** `feat/calendar-year`, the push of the CI fix round.
- **Status:** Cause found (environment: my command).
- **Cause:** the push ran in a shell without `nvm use 22.22.3`: pnpm is installed only under that Node, so the pre-push hook could not run `pnpm check`.
- **Proof:** the hook's log says `line 92: pnpm: command not found`. The same push from a shell with `nvm use 22.22.3` runs the hook.
- **Fix:** none in the code. Every shell that pushes runs `nvm use 22.22.3` first, as `CLAUDE.md` says.

### 2027-01-01: the kit's axe test ran out of time in CI, and a hovered view button lost its contrast

- **Where:** PR #167, CI shard `e2e 5/8`, vue-chromium "the kit page: axe finds nothing in light and dark mode, in every theme": 90 s timeout, and again on the retry. It is also the third failure of the local run in the entry below. Logs in `.shapeon-failures/2027-01-01-pr167-ci-e2e5/` and `.shapeon-failures/2027-01-01-calendar-year-axe/`.
- **Status:** Fixed.
- **Cause:** (1) the branch added a card with a year calendar to the kit page: about 500 cells and 365 buttons more. The test runs axe on the whole page 12 times (two modes, six themes), so it slowed from 50.0 s in CI on `dev` (PR #166) past its 90 s. (2) Moving the year into the kit's year test, with axe on that calendar, found a real contrast gap from PR #164. `:where(view trigger):hover` weighs (0,1,0), as `:hover` is outside `:where`, and the pressed rule `:where(…[aria-pressed="true"])` weighs (0,0,0). Under the pointer, the pressed view button took the light hover background and kept its white text.
- **Proof:** (1) locally, the test takes 39.0 s with the year card and 16.7 s without it. (2) an assumed colour transition was ruled out: the button has no running animation right after the click. With the hover rule on non-pressed buttons only, the year test's axe check passes; with the old rule back, it fails with `color-contrast` on the pressed "Yil" button.
- **Fix:** (1) no year card on the kit page. The kit's year test turns the page's month calendar into a year with its "Yil" button, and runs axe on that calendar once. (2) `:hover` of a view button only when it is not pressed. `kit.spec.ts` passes in all three Vue browsers.

### 2027-01-01: two e2e tests failed while I changed the package sources under the run

- **Where:** `feat/calendar-year`, locally, one run of `calendars`, `kit`, `parity` and `quality` in six projects: vue-chromium "memory does not grow" (nodes 53634 before, 107102 after) and vue-webkit "a calendar bar reaches across its days" (`not on the screen`). Logs in `.shapeon-failures/2027-01-01-calendar-year-e2e/`. The same run's third failure, the kit's axe test, had another cause: see "the kit's axe test ran out of time" above.
- **Status:** Cause found (environment: my own edits during the run).
- **Cause:** the playground runs the packages from source (`@shapeon/source`), so a change there reaches open pages at once. While the run went on in the background, I wrote the review fix into `packages/core/src/calendar.ts` and a mutation script rewrote that file several times. Vite sent the change to the pages under test: a Vue page mounted its app a second time (the DOM counters doubled exactly, nodes 53634 to 107102 and listeners 2365 to 4531), and other pages were reloading while a test read them.
- **Proof:** alone, with no edits, both pass (memory 53634 before and after; the WebKit test 3 of 3). The memory test run again with one edit and its undo 40 s in gives the same numbers, 53634 to 107102, a growth of 53468. The WebKit test 15 times with an edit and undo every two seconds: 4 fail (the pages log "Importing a module script failed"); 15 times with no edits: 15 pass.
- **Fix:** none in the code. No change to the packages, and no mutation script, while a local e2e run is going.

### 2027-01-01: Calendar year view: the first runs of its tests

- **Where:** `feat/calendar-year`, before the pull request: core tests, then the new year tests of `tests/calendars.spec.ts` (React and Vue, three browsers) and `tests/kit.spec.ts`. Logs in `.shapeon-failures/2027-01-01-calendar-year-dot/` and `.shapeon-failures/2027-01-01-calendar-year-heights/`.
- **Status:** Fixed.
- **Cause:** (1) Core, "offers the views it is given": the test used `year` as a view that does not exist, and the default list of three; both are wrong now that the year is a view. (2) Core, the new test that counts 500 events "from 1000-01-01": the events were left out, as `1000-01-01 00:00` in Tashkent is 999-12-31 in UTC, before the first year the engine takes (`inYears`); the count was right for events it takes. (3) e2e, `calendars.spec.ts`, all six projects: the test read the dot of a busy day with `getComputedStyle(…, '::after')`, but the React and Vue pages of the playground load its own test styles, not the kit: `none` was right there. (4) e2e, the kit's year test: the months were of three heights. A week of only the days of the months around has no number button, so its row was lower than the others: a real gap in the kit. (5) The same test read the dot's `width`, `0px`: the dot is its 2px border, and `width` does not count a border.
- **Proof:** (1) the same test passes with `decade` as the view that does not exist, and the list of four. (2) the test passes with the events from 1001-01-01, and the engine's rule is an earlier, tested one. (3) the kit test finds the dot with the kit's styles. (4) the heights are one value once a day of a year is at least as tall as its number, and three without that rule. (5) width plus both borders is 4px.
- **Fix:** (1), (2), (3) and (5) in the tests; (4) in the kit: `min-block-size` on a day of a year.

### 2027-01-01: Calendar drag: the first e2e run of its specs, and a lost focus found by its own test

- **Where:** `feat/calendar-drag`, before the pull request; logs in `.shapeon-failures/2027-01-01-calendar-drag-e2e-first/`.
- **Status:** Fixed.
- **Cause:** (1) e2e, `calendars.spec.ts` and `parity.spec.ts` in React and Vue: `getByRole('status')` in the section of the calendars found two elements, the calendar's status part and the playground's `<output>`, whose role is `status` too (strict mode violation). The calendar was right: the status said what the test expected. (2) Core, while writing the tests of the row of whole days: a move by the keys that took the week along (five days on), then called off with Escape, left the view on the next week, where the event is not drawn; the focus had nowhere to go. (3) Core: the event the keys moved, not drawn after the app did not take the move, kept the id of its last part as the element to focus, which is gone: no focus, and no fallback.
- **Proof:** (1) the same tests pass with the locator scoped to `[data-shapeon~="calendar-status"]`, in all three browsers. (2) "moves an event of the row of whole days by days, and follows the week" fails without the return of the view. (3) "moves an event on the days of a month…" fails without the fallback to the day.
- **Fix:** (1) the tests find the status part by its name. (2) A move by the keys called off brings the view back to where the event stays. (3) Once the calendar is drawn, the event the keys moved is looked for again; not drawn, the focus goes to the day the keys are on.

### 2027-01-01: review: Calendar week and day views, three gaps found before the PR

- **Where:** the independent review of `feat/calendar-week`; each proven by a test that fails with the old code.
- **Status:** Fixed.
- **Cause:** (1) An event whose `value` or `label` has no `toString`, such as `Object.create(null)`, threw while its key or its name was written (`checkItems`, the warnings, the texts' templates): the whole calendar with it, in every view. (2) The keys between days were looked up in a plain object: a synthetic key as `constructor` found a function of its prototype, and the day became `NaN`. (3) A week drawn hidden (a closed tab or dialog) has no size: its times "opened" at 00:00, were marked as opened, and never went to the start of work.
- **Proof:** "takes any value in an event or a day without throwing" (now with `value` and `label` in every view), "take only the keys they know" and "shades the hours around work, and opens the times at its start" (now with a hidden grid) failed before the fix; with either condition of the new scroll taken back, the last fails again.
- **Fix:** an event with no value (a text or a number) or no name (a text) is left out, with one warning; only ArrowUp and ArrowDown move by a week; hidden times wait for a size, and once seen open at the start of work unless one scrolled them first. Declined, with reasons in the pull request: a name for "+2 more" that starts with "+2" (the name has "2 more" in the order shown; `+` is not a word, as axe reads it); Home and End in a day staying on the day (they are the first and last day of its week, as in a month and a week, and as the docs say); a `view` that `views` does not offer falling back to the first (the app that sets it knows; it is shown with no button pressed, now documented).

### 2027-01-01: Calendar week view: the first e2e run of its specs

- **Where:** `feat/calendar-week`, locally, react-chromium and vue-chromium: `tests/parity.spec.ts` ("menu open, with a menu in it") and the new week test of `tests/kit.spec.ts`. Logs in `.shapeon-failures/2027-01-01-calendar-week-e2e-first/`.
- **Status:** Fixed.
- **Cause:** (1) The parity state finds the menu by `getByRole('button', { name: 'View' })`, a name that matches in part: the new playground event "Interview", shown in the month on Thursday, matched it too (strict mode: two elements). (2) In a week, the grid was still a flex column with a `max-block-size`: its rows shrank to fit it. The times were 552px instead of 24 hours of 48px, and the head 53px instead of 60, so the row of whole days, sticky at 60px, left a gap of 7px and the events were not at their hours. Measured in the test: times 552, head 53, the row 7px under the head.
- **Fix:** (1) The event is "Pairing": no name in the playground holds "View". (2) In a week and a day the grid is a block: each row keeps its own height. The test now also checks that an hour is 48px tall.
- **Proof:** the kit test failed on the old CSS with the gap of 7px, and passes with the fix; the parity state passes with the new name.

### 2027-01-01: review: Calendar month view, five gaps found before the PR

- **Where:** the independent review of `feat/calendar-month`; each proven by a test that fails with the old code.
- **Status:** Fixed.
- **Cause:** (1) `id` was an option that no adapter read: React took it off the root, Vue left it on, so their DOM differed. (2) The keys and the month buttons went past 9999-12-31 and before 1000-01-01, and gave `onDateChange` a day the calendar then refused; the grid of December 9999 ends in a year with no ISO day, whose keys worked out `NaN` ("NaN-NaN-NaN"). (3) A value with no `toString`, such as `Object.create(null)`, in an event's `start`, `end`, `timeZone` or `color`, or in `date`, threw while making the key of the event or a warning, and the whole calendar with it. The test for it found one more: an `allDay` that is not a yes or no threw in the order of the bars. (4) A text too long to be a zone was not read, but kept in the memory of zones.
- **Proof:** with each fix taken back alone, a test fails: "an id goes on the root, as any attribute" (React), "stops at the first and the last day the engine takes" (the clamp of the month buttons, of the keys, and the numbers of the days drawn), "takes any value in an event or a day without throwing" (the text of a value, `allDay`), "keeps no text too long to be a zone". A clamp in `goToDay` that no test needed was taken out: the keys clamp before it.
- **Fix:** no `id` option: an `id` is an attribute of the root, in both; the month buttons, `setDate` and the keys stop at the days the engine takes, and each day drawn keeps its number; the text of a value is `[object]` for an object; `allDay` counts only as a boolean; a zone over 64 characters is not kept. Declined, with reasons in the pull request: `stopPropagation` on Escape in an event (a dialog listens for Escape on the document in the capture phase, before the calendar, so it would change nothing; Escape in a dialog closes it, as in Kanban), and starting the English name of "+2 more" with "+2" (a `+` is not a word: the name has "2 more" in the order shown, as axe and the test of all three languages read it; the docs and the rules now say "has", not "starts with").

### 2027-01-01: Calendar month view: the local gate before the PR

- **Where:** `feat/calendar-month`, `pnpm check` and the docs build, locally.
- **Status:** Fixed.
- **Cause:** all in the new code: (1) Biome: a test defined the component of the hook test inside the test (`noComponentHookFactories`), and an import was left unused. (2) The typecheck of the core's tests: `Array.prototype.at`, not in the library the tests target, and a cast through a type that does not overlap. (3) The props of the docs and the MCP data need a comment on every prop: `event`, `day`, `week`, `weeks` and the inline type of `weekday` had none. (4) The API report was written before a build, so it missed the later `mounted` field and the new type. (5) Sizes: the calendar's texts in English are in every entry's default texts, about 150 B each compressed (as with Kanban); then `mounted` added some 60 B to the calendar entries. (6) The SEO check: a `"` in the page's description cuts its `og:description`.
- **Proof:** each step failed with its message (`Do not define component Own inside a function`, `TS2550 Property 'at' does not exist`, `Props without a comment in the sources`, `The public API changed`, `Package size limit has exceeded by 59 B`, `og:description is not the description`), and passes after the fix.
- **Fix:** the test component is at the module level; no `at`; a comment on each prop and a core type `CalendarWeekdayProps`; the report written after the build; the limits set to the sizes measured (to 10 B); a description with no quotes.

### 2027-01-01: Calendar month view: the first e2e runs, and axe on the kit page

- **Where:** `feat/calendar-month`, locally: `tests/calendars.spec.ts` (react-chromium, vue-chromium) and the axe test of `tests/kit.spec.ts` (vue-chromium). Logs and results in `.shapeon-failures/2027-01-01-calendar-e2e-first/`, `…-calendar-e2e-more/`, `…-calendar-kit-axe/` and `…-calendar-kit-axe-2/`.
- **Status:** Fixed.
- **Cause:** (1) The test measured where a bar stands on the React and Vue pages, which load the playground's own CSS, not the kit: the bar stood where the page put it (`Expected: 26`, `Received: 33.359375`). (2) The "+2 more" button was found by its name, which changes to "Show less" once it opens; and Playwright waits for a button with `aria-disabled="true"` to be enabled, so the click on the disabled event never came (test timeout). (3) A real fault of the calendar, found by axe (`label-content-name-mismatch`, WCAG 2.5.3 Label in Name): a day cell had its own name while it shows the text of its events too; an event showed its time before its name while its name says the name first; the Uzbek "+2 ta yana" was not in the order of its name "yana 2 ta …"; and the name and the time of an event were two spans with no space between, read as one word ("Reja09:00").
- **Proof:** axe on the kit page gave 86 findings in every theme and mode, then the events alone after the first part of the fix, then none. The new core test "names each button with the words it shows, in their order, in every language" fails with the old Uzbek text (`+2 ta yana / Yana 2 ta tadbirni ko‘rsatish: …`).
- **Fix:** (1) the geometry is measured on the kit page (a new kit spec test), the React and Vue pages check the parts' attributes. (2) the button is found by its part; the click on the disabled event is forced. (3) the keys and the name of a day are on its number, now a button (as other calendars do, and where a later view opens the day); the cell is a plain `gridcell`; an event shows its name, then its time at its end; the Uzbek text is "yana 2 ta"; a space stands between the name and the time.

### 2027-01-01: every e2e shard but two failed the clearable date picker test on the first day of 2027

- **Where:** CI of PR #160 (`tests/dates.spec.ts:288`, all six projects, react18 too); reproduced locally on `dev`. Log and local results in `.shapeon-failures/2027-01-01-dates-clock/`.
- **Status:** Fixed.
- **Cause:** the test empties the range picker "Trip", opens its calendar and picks the 10th, then expects `12/10/2026`. An empty calendar opens on today's month, so the test held only while today was in December 2026: on 1 January 2027 the 10th was `01/10/2027`. Not related to the change under test.
- **Proof:** on `dev`, locally on 1 January 2027, the test fails in vue-chromium and react-chromium with `Expected: "12/10/2026"`, `Received: "01/10/2027"`; with the fix the whole spec passes in vue and react, chromium and firefox (32 of 32).
- **Fix:** the e2e fixture takes a `today` option and starts the page's clock from it (`page.clock.setSystemTime`: time goes on from it and timers run as they do; `setFixedTime` would stop `Date.now`, which code that measures time between events needs). `dates.spec.ts` sets it in December 2026.

### 2027-01-01: Theme Builder import: gaps found before the PR

- **Where:** `feat/theme-builder-import`, found by mutating the new code and by the independent review; each proven by a test that fails with the old code, the UI ones in the browser.
- **Status:** Fixed.
- **Cause:** (1) Two new tests passed on broken code: in the test of "the first declaration wins" the last value equalled the first, and no test gave a bare `0`. (2) A bare `0` was read as a time, which CSS does not take as one. (3) The review found: an `!important` dropped silently while the declaration counted as kept; a `/*` inside a quoted value opening a comment that hid the rest; a font with an open quote passing the check (already so from the address, now from a paste too), whose string would take the next declaration with it; the kit's own tokens.css naming its made tokens as not kept; the note of an import staying after the theme changed; a second import with the same counts not announced; an import error not said to a screen reader.
- **Proof:** each of these fails a test: reading the last declaration, no bare-zero rule, a bare `0` as a time, the old `!important` stripping, comments not aware of strings, no escape in a string, no end of a string at the line's end, no values of the kit's made tokens, a plain object for them (a `--shapeon-constructor` then throws), the old font rule. In the browser: after an error the focus is on the field, with `aria-invalid` and the error in `aria-describedby`; the note goes when a control changes and comes back when it is changed back; the live text empties when the dialog opens.
- **Fix:** the tests give distinct values and a bare `0`; a time needs its unit; an `!important` is read but named; comments are found only outside strings; a font needs every quote closed (`safeFont`, in the address too); the kit's made tokens at the kit's values are kept (`KIT_MADE`, in step with tokens.css by a test); the note shows while the theme is the imported one; the live text empties when the dialog opens; an error moves the focus to the field. The list of the note also had no bullets (VitePress resets lists). Declined, with reasons in the pull request: reading a state colour equal to the kit's as that colour (its text colour would then be worked out anew and written, unlike the kit's), and a time bound in the test of hostile text (it could fail on a slow runner; the parser is linear by construction).

### 2027-01-01: Theme Builder part 2: two gaps found before the PR

- **Where:** `feat/theme-builder-2`, found in the browser and by the independent review; each proven by a test that fails with the old code.
- **Status:** Fixed.
- **Cause:** (1) The blocks of the theme's CSS came in the order their first change was found, so a theme that changed only a component token and a skeleton's speed wrote `:root` last. (2) The new hover check judged only the text colour on an item under the pointer, while the kit also draws muted text there (the button for a new card, a handle, a trigger).
- **Proof:** "keep the order of the scopes, the page first, whatever changed" failed before the fix. The muted check, given the faint text instead, fails with 4.20:1 in the kit's light mode: it judges what it is given.
- **Fix:** the blocks follow the order of the scopes; muted text on a hovered item is checked too, and at the strongest hover in every palette. Declined, with reasons in the pull request: wrapping the theme in `@layer shapeon` (it would change the output for the page's tokens too; the kit's rule is that the app's CSS outside a layer wins, and the docs now say so), and a check of faint text on a hovered item (the kit draws none: a day outside the month is disabled and takes no hover).

### 2027-01-01: review: the add-card form, three gaps found before the PR

- **Where:** the independent review of `feat/kanban-add-card`; each proven by a test that fails with the old code.
- **Status:** Fixed.
- **Cause:** (1) a form closed while the app was answering still got "Its name is still in the field" when the app turned the card down, for a field no longer on the page. (2) Collapsing a column kept its form open in the state: expanded again, an empty form stood open by itself. (3) In a text area, Safari ends the typing of a word with an Enter whose `isComposing` is already false but whose `keyCode` is 229: the half-typed word would be sent.
- **Proof:** "does not say the name stays…", "closes the form of a column or a lane that is collapsed" and the 229 line of "in a text area…" failed before the fix (3 failed), and pass with it.
- **Fix:** the name is said to stay only while its field `isConnected`; collapsing a column or a lane closes its form; the text area's Enter with `keyCode` 229 adds nothing. Declined, with reasons in the pull request: keeping the text when another form opens (one form at a time, opening another closes the first as Escape does), and a length cap (none was asked for; the app can turn a card down, and the name is never put into HTML).

### 2027-01-01: new add-card tests failed three times while written (core test, lint, e2e)

- **Where:** `feat/kanban-add-card`, before the first commit. Copies of the e2e results in `.shapeon-failures/2027-01-01-add-card-full/`.
- **Status:** Fixed.
- **Cause (1):** the core test "takes no new card in a full column" opened the form of a column that was already full, so the board said "Doing is full" at the press and again at the send, and the second time with a no-break space (the same words are made new that way). The test meant a column that fills while the form is open: it now has room at first.
- **Cause (2):** `biome` "Do not shadow the global `escape` property": a test variable was named `escape`, as on 2026-12-31. It is `closing`.
- **Cause (3):** the e2e test clicked the button of a full column; Playwright waits for a button to be enabled, and counts `aria-disabled="true"` as not enabled ("waiting for element to be visible, enabled and stable" in `error-context.md`, the button with `aria-disabled="true"`). The button is meant to keep the focus and say why when pressed: the test now focuses it and presses Enter, as a keyboard user does.

### 2027-01-01: review: the fixture lost a cause it could not turn into text

- **Where:** the independent review of `test/page-error-cause`, before the pull request; each proven with a probe test against the old fixture.
- **Status:** Fixed.
- **Cause:** the page's listener called `String(cause)` and read `cause.stack` bare: a cause with no `toString` (`Object.create(null)`) threw a `TypeError` in the listener, and the cause was not said. It took the stack only from an `Error` of the page's own realm, so the stack of an error made in a frame was left out.
- **Proof:** with the old fixture the probe got "TypeError: Cannot convert object to primitive value" and no "Caused by"; the frame's error came as one line.
- **Fix:** the text is made inside `try`, with the kind of the value (`[object Object]`) when that fails; the stack is taken when it is text, whatever made it. The three probes on Chromium, Firefox and WebKit: each says its cause, the frame's with its stack.

### 2027-01-01: WebKit tests timed out in a local run while the screen was locked

- **Where:** `navigation`, `popups` and `quality` specs on every React and Vue project, locally, on `test/page-error-cause`. 13 `react-webkit` tests had failed when the run was stopped, `locator.click` timing out after 30 s; no Chromium or Firefox test failed. Copies in `.shapeon-failures/2027-01-01-cause-locked/`.
- **Status:** Environment (the screen was locked), with proof.
- **Cause:** the run's first line, `ioreg`, gave `IOConsoleLocked = Yes`, and the `pmset` log has "Display is turned off" at 23:56:41 with no "on" after it: WebKit takes no input then, as in the entry of 2026-12-31 below. All 58 result folders are WebKit's.
- **Then:** the three specs again on Chromium and Firefox only; WebKit is covered by the full CI run of the pull request, on Linux.

### 2026-12-31: review: picked cards, three gaps found before the PR

- **Where:** the independent review of feat/kanban-multi-drag; each proven by a test that fails with the old code back.
- **Status:** Fixed.
- **Cause:** (1) picking a card checked only that it was on the board: a card waiting for the app could be picked, then was left out of the group while the count said it was in. (2) On a Mac, Ctrl and a click also opens the menu; `preventDefault` on `pointerdown` does not stop `contextmenu`. (3) The board let the picked cards go on any Escape that reached its root, Escape in a field of the app inside a card too.
- **Proof:** with the old code back, "puts the cards back…" picked the waiting card again, "keeps the menu…" found no `onContextMenu`, and "leaves Escape…" cleared the cards; all three pass with the fix.
- **Fix:** a card that may not move is not picked (it can still be let go); after Ctrl and a click the card turns down the next menu for itself, once; Escape lets them go only on the board's own buttons.

### 2026-12-31: the gate failed three times on new Kanban tests (lint, core typecheck, lint)

- **Where:** `pnpm check` on feat/kanban-multi-drag.
- **Status:** Fixed.
- **Cause:** (1) `biome` "Do not define component Picks inside a function": the new React test made its board inside the test. (2) `tsc` on the core tests: `commits.at(-1)` needs lib ES2022, and the core compiles with ES2019 (the same cause as the earlier `.at` entry); and `columns[0]` is `KanbanColumnData | undefined` under `noUncheckedIndexedAccess`. Vitest ran the tests, so they passed before the gate.
- **Cause (3):** `biome` "Do not shadow the global `escape` property": a test helper was named `escape`.
- **Fix:** the board is a component at the top of the file; `commits[commits.length - 1]` and typed columns. The helper is `pressEscape`. Before the gate, new core tests are typechecked too (`tsc --noEmit -p packages/core`), not only run.

### 2026-12-31: review: in Vue a card with the focus was dropped when its list scrolled away

- **Where:** found by the independent review of feat/kanban-virtual, proven by a test.
- **Status:** Fixed.
- **Cause:** the Vue `KanbanCards` read `keep` from a cached `computed` of `cardList`. The card with the focus changes with no change of the board, so the cached value stayed as it was before the focus came; once the list scrolled, the card was no longer drawn and the focus fell to the page. React reads it on each render.
- **Proof:** with the old line back, the e2e test "the card with the focus, kept far from the others" found no card 1 on `vue-chromium` (count 0).
- **Fix:** the getter given to `useVirtualList` reads `cardList(...).keep` each time.

### 2026-12-31: review: a card whose value read like a space's key shared its key

- **Where:** found by the independent review of feat/kanban-virtual, proven by a test.
- **Status:** Fixed.
- **Cause:** cards were keyed by their value and spaces by `space-<at>`, in the same list. A card with the value `space-23` next to the space at 23 gave two children one key.
- **Proof:** with the old keys back, the React test of a virtual board with such values logged "Encountered two children with the same key, `space-23`".
- **Fix:** keys `card:<value>` and `space:<at>` in React and Vue.

### 2026-12-31: lint failed on a test renamed by a script

- **Where:** `pnpm check`, `biome check`, `playground/tests/kanban.spec.ts`, on feat/kanban-virtual.
- **Status:** Fixed.
- **Cause:** a Python replacement made a test's name longer after the file was formatted, and the line went past the width the formatter allows.
- **Fix:** `biome check --write` on the file. A scripted edit is formatted again before the gate.

### 2026-12-31: the new test of a folded long column found the list shown, then no first card

- **Where:** the new `kanban.spec.ts` "kanban virtual: a long column folded and opened again", `react-chromium`, `vue-chromium`, `react-firefox`, `vue-firefox`, two runs on feat/kanban-virtual. Copies in `.shapeon-failures/2026-12-31-kanban-virtual-4/` and `-5/`.
- **Seen:** first `toBeHidden` got a visible list; with that fixed, card 1 was not found once the list was opened again.
- **Status:** Fixed (both in the test setup, not in the board).
- **Cause:** (1) the playground's styles give a column's list `display: flex` and, unlike the kit, no `[hidden]` rule for it, so `hidden` did not hide it (an author `display` beats the browser's `[hidden]`). (2) The test expected the list to open at its top. A probe showed what browsers do: while hidden, the list reads `scrollTop` 0 and the board, told by its ResizeObserver, draws the first cards; shown again, the browser gives back `scrollTop` 20000 and the board draws cards 495 and on. The list opens where it was, with its cards, not blank.
- **Fix:** the playground hides a hidden column list as it does a lane's; the test expects the cards where the list was, and a scroll kept.

### 2026-12-31: review: a card kept out of its place threw off the pitch of a virtual list

- **Where:** found by the independent review of feat/kanban-virtual, proven by tests.
- **Status:** Fixed.
- **Cause:** with the focus on a card far from the cards in view, that card is drawn first, before a space. The pitch was taken from the first two drawn cards, here not one after the other, so it fell back to the height of one card, without the gap; in `cardSlots` the same with `start + 1`. Every card not drawn was then placed 4 px per card off.
- **Proof:** with the old code back, the new e2e test "the card with the focus, kept far from the others" dropped the card at place 541, not 502; the new unit test of `optionPitch` gets 36, not 44.
- **Fix:** both look for two drawn cards one after the other among all drawn.

### 2026-12-31: 84 WebKit tests failed in a local run while the screen was locked

- **Where:** a local run of `kanban`, `sortables`, `parity`, `quality`, `kit`, `select`, `picks`, `searches` and `tables` on every React and Vue project, under `caffeinate -dimsu`, 22:14 to 22:26 (feat/kanban-virtual). All 84 failures were on `react-webkit` and `vue-webkit`, in specs the branch does not touch too (searches, select, tables); every Chromium and Firefox test passed (279). Copies in `.shapeon-failures/2026-12-31-kanban-virtual-3/`.
- **Seen:** clicks and drags that changed nothing, as in the earlier entries on a sleeping display.
- **Status:** Environment (the screen was locked), with proof.
- **Cause:** `pmset -g log` has "Display is turned off" at 21:58:35 and no "on" after it; `ioreg` gave `IOConsoleLocked = Yes` and an idle time of 30 minutes. `caffeinate` keeps a display awake but does not wake a locked screen (`caffeinate -u` left it off). WebKit takes no input then.
- **Next:** WebKit is checked by CI on this branch; locally once the screen is unlocked.

### 2026-12-31: the keys took a card to the end of a long column, and it stayed out of view

- **Where:** the new `kanban.spec.ts` "kanban virtual: the keys take a card to the end of a long column", `react-chromium` and `vue-chromium`, on feat/kanban-virtual. Copies in `.shapeon-failures/2026-12-31-kanban-virtual-2/`.
- **Seen:** `toBeInViewport` got ratio 0. A probe showed the card drawn last in the list, at 39960 px, with the focus, and the list still at `scrollTop` 0.
- **Status:** Fixed.
- **Cause:** after a move, `settle` first started the slide (`dragSlide`, a Web Animation that shows each element where it stood before), then called `scrollIntoView` on the moved card. An animated transform counts for `scrollIntoView`, so it saw the card at the top, where it had been, and did not scroll. The probe logged `scrollIntoView` on the card with `scrollTop` 0 before and after. Present since the Kanban base PR for any column that scrolls; the virtual test was the first to move a card past the edge of one.
- **Fix:** `dragSlide` takes a step that runs once the elements are measured and before they slide. `settle` keeps the focus and scrolls in that step. A unit test checks the order: measure, then the step, then slide; and that the step runs with less motion too.

### 2026-12-31: the virtual Kanban tests found no card past the first ones after a scroll

- **Where:** the three new `kanban.spec.ts` "kanban virtual" tests, `react-chromium` and `vue-chromium`, in their first run. Copies in `.shapeon-failures/2026-12-31-kanban-virtual-1/`.
- **Seen:** after `scrollTop` was set on the long column, card 501 was not found.
- **Status:** Fixed.
- **Cause:** the playground's own styles gave a column's list no height limit and no `overflow`, so the list did not scroll: the page did, and setting `scrollTop` did nothing. A virtual list draws what is in view of the list itself; the kit's list has `max-block-size` and `overflow-y: auto`, a list without the kit did not.
- **Fix:** as DataTable's viewport does (design rule 94), the board gives a virtual list `max-block-size: var(--shapeon-kanban-height, 32rem)` and `overflow-y: auto` inline, so it scrolls on its own with or without the kit. The playground has no rule of its own for it.

### 2026-12-31: the core typecheck failed on `Array.prototype.at` in a Kanban test

- **Where:** `pnpm check`, `packages/core` typecheck, `src/kanban.test.ts`, on feat/kanban-swimlanes after the empty-lanes fix.
- **Seen:** "TS2550: Property 'at' does not exist on type ... Try changing the 'lib' compiler option to 'es2022' or later."
- **Status:** Fixed.
- **Cause:** the packages are typed against `lib: ["ES2019", ...]` (`tsconfig.base.json`), which has no `at`. Vitest runs the tests without a typecheck, so the test passed there and failed only in `tsc`.
- **Fix:** the test reads the board's only commit as `commits[0]`, as the other Kanban tests do.

### 2026-12-31: vue-webkit, 15 drag, key and date tests failed at the end of a local run

- **Where:** a local run of `kanban`, `sortables`, `parity` and `texts` on every React and Vue project (feat/kanban-swimlanes). All 15 failures were on `vue-webkit`, the last project to run, among them the date picker tests of `texts.spec.ts`, which the branch does not touch. They passed on retry (146 passed). Copies in `.shapeon-failures/2026-12-31-lanes-webkit/`.
- **Seen:** drags that did not move anything (`data-dragging` never set, the board unchanged), and key tests that ran out of their 30 s.
- **Status:** Environment (the Mac's display went off), with proof.
- **Cause:** `pmset -g log` has "Display is turned off" at 21:22:35, and the 15 `error-context.md` files were written between 21:23:13 and 21:24:14, after it. WebKit does not take input while the display is off (see the push pitfalls note).
- **Proof:** the same four specs on `react-webkit` and `vue-webkit`, under `caffeinate -dimsu` and with `--retries=0`: 46 passed, 0 failed.
- **Lesson:** a local run that takes more than a minute or two is wrapped in `caffeinate -dimsu`.

### 2026-12-31: the docs typecheck and lint failed on a broken docs config

- **Where:** the local gate of `docs/new-badge`, before any commit: `pnpm --filter ./docs typecheck` (`TS1005: ',' expected` from `docs/.vitepress/config.ts:83` on) and `biome check`.
- **Status:** Fixed.
- **Cause:** a scripted edit that moved the markdown rule out of the config looked for the end of the `markdown` block with the text `  },` and found it inside the deeper `    },` line: it cut the block one line short and left a stray `},`. `biome check --write`, run next, then rewrote the file it could not parse and broke `themeConfig` too.
- **Proof:** the two steps played again on a copy of the config from `HEAD`: after the cut the copy has the stray `},` and `logo: { light: … }` as it was; after `biome check --write` (Biome reports parse errors at 60:7 and on) `themeConfig` reads `{light: '/logo.svg', …` and `nav: [text: 'Guide', …`, as in the broken file. So `--write` must not run on a file that does not parse.
- **Fix:** the config was taken back from `HEAD` and the change made again by exact replacements. Lint, the docs typecheck, `pnpm check` (647 tests) and the docs build pass.

### 2026-12-31: React, a slide that left the view stayed marked as in view

- **Where:** `parity.spec.ts:228` "React and Vue make the same DOM: carousel round the end", `react-chromium`, shard 1/8 of the CI run of pull request 150. It passed on the retry: marked flaky. Copies, with the trace, in `.shapeon-failures/2026-12-31-ci150/playwright-results-0-1/`.
- **Seen:** in React's DOM the slide "1 of 5" had `data-inview` as well: three slides in view, with two to a page. In Vue's only "2 of 5" and "3 of 5" had it.
- **Status:** Fixed (in the core).
- **Cause:** the engine (Zag carousel 1.49) keeps the slides in view as a list, and changes it at every delivery of its IntersectionObserver: it reads the list, adds or takes out the slides of that delivery, and sets it. Its React adapter gives back a value from a ref that is written only at a render (`@zag-js/react` `bindable.mjs`: `valueRef.current = … value` while rendering; `machine.mjs`: `get(key)` returns `ref.current`). A delivery that came before React had rendered the one before it started from the list as it was before that one. So on the first press, after a delivery had taken the first slide out, the next one, made for another slide, started from a list that still had it, and set it with it. The observer says nothing more of a slide that stays out of view, so the mark stayed to the end. The Vue adapter sets the value at once (`v.value = next`): there it cannot happen.
- **Proof:** a probe that held every delivery and gave them back to back, in one task: after the three presses React had "0,2,3", "0,2,4" and "0,1,2" in view, the last as in CI; Vue had "2,3", "4" and "1,2".
- **Fix:** the carousel has its own `trackSlideIntersections`: its observer keeps a record of every slide, and each delivery writes the whole list. A new test in `carousels.spec.ts` holds the deliveries until it lets them go, and then gives each entry on its own, back to back in one task, so no machine is too slow or too fast for it. Without the fix it fails on the three React projects (the first reading is "" for "0,1") and passes on the three Vue ones; with it, 6 of 6. The carousel, toast and parity specs on every project: 177 passed. The new test and the toast test 5 times on `react-webkit`, `vue-webkit`, `react-chromium` and `react-firefox`: 40 of 40.

### 2026-12-31: WebKit in CI, the work of a toast ended before the toast was read as loading

- **Where:** `messages.spec.ts:77` "one toast tells how some work goes", `vue-webkit`, shard 8/8 of the CI run of pull request 150, on both tries. Copies, with the traces, in `.shapeon-failures/2026-12-31-ci150/playwright-results-7-1/`.
- **Seen:** `toHaveAttribute('data-type', 'loading')` got `success` for 5 s.
- **Status:** Fixed (in the test).
- **Cause:** the playground's work ends 400 ms after the click, on a timer, and the test checked the loading state on its own clock. In the trace the click went in between 73921 and 74077 ms, so the work ended between 74321 and 74477. The check of the text "Working" passed at 74203, and the first reading of `data-type` came at 74431: `success`. The retry was the same: the click at 83503 to 83643, the check of `data-type` from 83917 on, and it read `success`.
- **Fix:** the work is held as `slowAnswers` already are: with `holdAnswers` set, it ends at a `playground:answer` event, and the test sends it after it has read the loading toast. The toast test passed 5 times on each of four projects with the carousel test above (40 of 40), and the messages spec on every project.

### 2026-12-31: Firefox, the new Kanban test read the board after the app had answered

- **Where:** `kanban.spec.ts` "kanban: a move the app turns down waits, then goes back and is said", `react-firefox` and `vue-firefox`, locally, once in five repeats each, before the first push. Copies, with the trace, in `.shapeon-failures/2026-12-31-kanban-pending/`.
- **Seen:** the board read while the move waited was already back in place: `todo:a,b,c`, against `todo:b,c` with Alpha in Done.
- **Status:** Fixed (in the playground and the test).
- **Cause:** the playground turned the move down 300 ms after it was put down, on a timer. In the trace the mouse came up at 26110 to 26173 ms and the test read the board at 26326 to 26474 ms: past the 300 ms, so the card had gone back, as it should. The test raced a timer.
- **Fix:** the playground's moves now wait until the "Answer moves" button turns them down, so the test reads the waiting board, then answers. The engine is unchanged. Locally: this test five times on every project (30 of 30), the Kanban spec on every project, five times on WebKit and Firefox.

### 2026-12-31: WebKit in CI, a finger that moved at once was taken for a hold

- **Where:** `sortables.spec.ts:116` "sortable list: a finger that moves at once scrolls; one that holds still drags", `vue-webkit`, shard 8/8 of the CI run of pull request 147. It passed on the retry: marked flaky. Copies, with the trace, in `.shapeon-failures/2026-12-31-ci147-touch/`.
- **Seen:** after the touch that was to scroll, the order was `['apple', 'cherry', 'date', 'banana']`, against no change.
- **Status:** Fixed (in the test).
- **Cause:** the test sent each pointer event in its own call to the page: finding the item, then the event. In the trace the `pointerdown` went at about 295216 ms and the first `pointermove` at about 295488 ms: 272 ms later, past the 250 ms of a hold. The hold had started the drag before the finger moved, as it should for a finger held that long, and the moves then dragged the item down.
- **Fix:** what must come at once goes in one call: the `pointerdown` and the first move are sent one after the other inside the same evaluate (`pointers()`). The engine is unchanged. Locally: the sortable spec on every project (66 of 66), and this test ten times on both WebKit projects (20 of 20).

### 2026-12-31: WebKit in CI, the infinite carousel read as standing between two slides

- **Where:** `carousels.spec.ts:99` "carousel: infinite › next goes round from the same side…", `vue-webkit`, shard 7/8 of the second sharded CI run (pull request 146). It passed on the retry: marked flaky. Copies, with the trace, in `.shapeon-failures/2026-12-31-ci146-carousel/`.
- **Seen:** the slides it landed on were `['none', 'Slide 5', 'Slide 2', 'Slide 4', 'Slide 1', 'Slide 3']`, against `'Slide 3'` first.
- **Status:** Fixed (in the test).
- **Cause:** `landed()` took a row that had not moved for 150 ms, with snapping on, for a row at rest, and gave `'none'` when no slide lined up with its start. In the trace the first press clicked at 229538 ms and the first reading began at 229783 and gave `'none'` at once. The screencast has a frame at 229902 with the row still at Slide 1 to the eye, then no frame until 230101, 200 ms in the middle of the glide; at 230101 the row stands most of the way to Slide 3, and from there frames come every 20 ms to the end. WebKit drew nothing for 200 ms on the busy runner, and a smooth scroll moves only with the frames, so the row stood still between two slides for longer than the 150 ms the reading waits. The next five presses landed where they should.
- **Fix:** a snapping row comes to rest on a slide, so a still row between two now reads `'between'`, and the wait reads again, as for `'moving'`. A row that really stops between slides still fails, after 8 s, as `'between'`. Locally: the carousel spec on every project (96 of 96), and the infinite tests five times on both WebKit projects (60 of 60).

### 2026-12-31: WebKit in CI, the tooltip was open at the check for "not yet"

- **Where:** `popups.spec.ts:188` "a tooltip under the pointer", `vue-webkit`, shard 8/8 of the first sharded CI run (pull request 146). It passed on the retry: the run was green, the test was marked flaky. Copies, with the trace, in `.shapeon-failures/2026-12-31-ci146-tooltip/`.
- **Seen:** `expect(getByRole('tooltip')).toHaveCount(0)` right after `hover()` and `waitForTimeout(150)` got 1 for 5 s.
- **Status:** Fixed (in the test).
- **Cause:** the test measured the open delay (400 ms, the engine's default) on its own clock. In the trace the pointer reached "Keep" between 171052 and 171114 ms; `hover()` returned at 171114, the wait of 150 ms took 209, and the first check began at 171429: 315 to 377 ms after the pointer came, and its answer came back after the 400 ms. The tooltip was open by then, and with the pointer still on the button it stays open, so the count never fell to 0.
- **Fix:** the page measures it: the time of `pointerenter` on the button and of the tooltip's coming into the DOM (a MutationObserver), and the test asks for at least 390 ms between them. A timer can come late, never early, so a slow machine cannot make it fail. 60 of 60 passed (each project, 10 times).

### 2026-12-31: the data table test read the status of the sortable list

- **Where:** `tables.spec.ts:12` "a data table: pages, a sort by click and by keyboard, a search", all six projects, in the full push run of `feat/sortable-list`. Copies, with the traces, in `.shapeon-failures/2026-12-31-sortable-push/`.
- **Seen:** `Expected: "4 rows"`, `Received: ""`; the locator resolved to the `role="status"` part of a sortable list.
- **Status:** Fixed (in the test).
- **Cause:** `getByRole('region', { name: 'Tables' })` matches names as a part of the text, case ignored. The new playground section "Sortables" has "tables" in it, so the locator found both sections, and `getByRole('status').first()` took the sortable list's empty status, which comes first on the page. Proof: the call log names `data-shapeon="sortable-list-status"` inside the "Tables" region locator.
- **Fix:** the test asks for the region named exactly "Tables" (`exact: true`); the table tests pass on all six projects (36/36). No other region name the tests use is part of another section's name.

### 2026-12-31: the kit page, a disabled sortable item failed the contrast check

- **Where:** `kit.spec.ts:14` "axe finds nothing in light and dark mode, in every theme", `vue-chromium`, in the first run with SortableList on the kit page (feat/sortable-list). Copies in `.shapeon-failures/2026-12-31-sortable-kit-axe/`.
- **Seen:** `color-contrast` on the disabled item "Uchrashuv" in the six light themes.
- **Status:** Fixed (in the kit).
- **Cause:** the kit dimmed a disabled item with `opacity: 0.55`. axe leaves the contrast of a disabled control alone, but an `<li>` is not a control: its dimmed text is checked like any other text.
- **Fix:** a disabled item's text takes the muted text colour of the theme. Only its handle, a disabled `<button>`, is dimmed.

### 2026-12-31: Firefox, "Page crashed" on the order of a sortable list

- **Where:** the new `sortables.spec.ts`, every test that read the order, `react-firefox` and `vue-firefox`, in its first run on all projects (feat/sortable-list). Copies, with the traces, in `.shapeon-failures/2026-12-31-sortable-firefox/`.
- **Seen:** `locator.evaluateAll: Page crashed`. Chromium and WebKit passed the same tests; the Firefox tests that did not read the order passed.
- **Status:** Environment (Playwright's Firefox, not the code), with a workaround in the test.
- **Cause:** with `DEBUG=pw:browser`, the browser's log shows the content process killed by a segmentation fault (`process … exited on signal 11`) during Juggler's `callFunction`. It comes back on a plain page with no Shapeon code, every time (2 of 2 in each case):
  - a `<ul>` named by `aria-labelledby` and found by `getByRole('list', { name })`;
  - one query by that locator, a move of an `<li>` with `insertBefore`, then `evaluateAll` over the `<li>`s by the same locator.
  - The page does not crash if the list is named by `aria-label`, or with the move left out. A focused element and a region around the list make no difference.
  - `evaluate` on the list itself, `toHaveCount` and a CSS locator over the same items do not crash.
  - Playwright 1.65.1, firefox-1572.
- **Workaround:** the test reads the order with `evaluate` on the list, not `evaluateAll` on its items. A person's Firefox has no Juggler, so the page itself is not affected.

### 2026-12-31: the scroll test of the sortable list expected rows of 36 px

- **Where:** the new `sortables.spec.ts` "held near the edge of a list that scrolls", `react-chromium` and `vue-chromium`, in its first run (feat/sortable-list). Copies in `.shapeon-failures/2026-12-31-sortable-autoscroll/`.
- **Seen:** the item went 3 and 4 places further than the test expected.
- **Status:** Fixed (in the playground and the test).
- **Cause:** the test assumed rows of 36 px with a 4 px gap. In the 160 px high list, a flex column, the rows shrank to their content: 26 px. The proof is that the handle's middle stood 13 px below the top of the list, half of 26 px. With a 30 px step, the engine's own rule gives place 13 for the 334 px the list had scrolled, the place the item went to.
- **Fix:**
  - The playground's rows keep their height (`flex: none`), as the kit's already do.
  - The test measures the step between the first two rows instead of assuming it.

### 2026-12-31: Firefox, the infinite carousel read as moving after it had landed

- **Where:** `carousels.spec.ts:89` "carousel: infinite › next goes round from the same side…", `vue-firefox`, in the third full push run of `release/0.8.1`. Copies, with the trace, in `.shapeon-failures/2026-12-31-release-081-push3/`.
- **Seen:** the slides it landed on were `['Slide 3', 'Slide 5', 'moving', 'Slide 4', 'Slide 1', 'Slide 3']`, against `'Slide 2'` third.
- **Status:** Fixed (in the test). Why the last pixel came late: not proven.
- **Cause:** after each press the test waited until `landed()` gave anything but `'moving'`, then threw that answer away and called `landed()` again for the value it wrote down. In the trace of the third press (round from Slide 5 to Slide 2), the row glided until 9413 ms, the waiting read from 9643 to 9871 ms found it still with snapping on, and the second read, from 9872 to 10134 ms, found it moving. The screencast frames show one change in that time: at about 10 124 ms the row moved by 1 px, measured, into line. Every press ends with that last pixel, 40 to 80 ms after the glide in the other five presses; in the third it came about 700 ms after. The row did land on Slide 2: the next presses landed on 4, 1 and 3.
- **Fix:** the slide written down for a press is the very reading that ended the wait, so the test still checks where the row first stands after each press, and reads it once. The same double read in "previous goes round back" goes too.

### 2026-12-31: the server table's busy state was over before the test looked

- **Where:** `tables.spec.ts:107` "a data table on a server…", `react-chromium`, in the second full push run of `release/0.8.1`. Copies, with the trace, in `.shapeon-failures/2026-12-31-release-081-push2/`.
- **Seen:** at line 119, after the click on the Total header: `expect(locator).toHaveAttribute(expected) failed`, `Expected: "true"`, the attribute absent at all 13 looks.
- **Status:** Fixed (in the test).
- **Cause:** the playground's server answers 150 ms after the ask, so the table is busy for about 150 ms, and the test looked for that state with a retrying assertion. In the trace the click was performed at 2228 ms and done at 2347 ms, and the first look came at 2473 ms. The screencast frame of 2323 ms still shows the rows unsorted and "Answers from the server: 1"; the frame of 2475 ms shows them sorted by Total and "Answers from the server: 2". The answer had come before the first look, so the busy state was over before the test looked at it.
- **Fix:** before the click, a `MutationObserver` in the page writes down what `aria-busy` was before each change. After the answer, the test reads that list and expects exactly one busy period: `[null, 'true']`. It no longer depends on when it looks.

### 2026-12-31: WebKit, the axe test ran out of time

- **Where:** `quality.spec.ts:4` "axe finds nothing, closed and open", `react-webkit`, in the full push run of `release/0.8.1`. The branch changes only versions, changelogs and release notes. Copies, with the trace, in `.shapeon-failures/2026-12-31-release-081-push/`.
- **Seen:** `Test timeout of 90000ms exceeded`.
- **Status:** Fixed (in the test).
- **Cause:** the test does 12 axe scans of the whole playground, and that work outgrew the 90 s that `test.slow()` gives. The trace shows no step that hung: scans ran one after another for the whole 90 s, each axe part taking 2.5 to 4.4 s, and the time ran out in the middle of one. In full push runs this test took 46 s on `react-webkit` on 2026-12-29, then 66 to 72 s in the four push runs after 0.8 grew the playground, so it used three quarters of its time. This run was a busy one: the whole suite took 16.8 min, against 13.9 min in the run before.
- **Fix:** the test has 180 s. It also explains the 1.7 min failures under 8 workers in the open entry about the tooltip in this test: that is the same timeout.

### 2026-12-31: Vue, the memory test counted 36 nodes more

- **Where:** `quality.spec.ts:71` "memory does not grow", `vue-chromium`, in the full push run of `docs/search-engines`. The branch changes only the docs and their workflow; the playground and the components are as on `dev`. Copies in `.shapeon-failures/2026-12-31-search-engines-push/`.
- **Seen:** `Expected: < 25`, `Received: 36`. Nodes 52430 before, 52466 after; listeners 2348 both times. React counted 47642 and 47642.
- **Status:** Fixed (in the code).
- **Cause:** Vue's `usePresence` (`packages/vue/src/internal/popup.ts`) keeps `cancel`, the function `afterExit` returns, after the closing animation has ended. That function shares its closure with the frame callback of `afterExit`, which holds the popup's element, so every closed popup stayed in memory, out of the page, until it opened again. React's `usePresence` returns the same function from an effect, and React drops it when the effect runs again. Found step by step:
  - counted after every round, 25 rounds, 4 runs: the count was one of two values, 36 apart, never growing; the nodes in the page stayed the same (15055), so the 36 were out of it, and 3 s later nothing changed;
  - not the pointer: the pointer rests on the Mount button, and moving it away before counting changed nothing;
  - not a late sweep: three equal counts in a row, each after 500 ms, still gave both values;
  - each step of the round alone, 14 rounds: only the Region combobox gave the two values; the other nine always counted 0;
  - heap snapshots of the Region step in both states: one closed Region list out of the page, held through `input.__vueParentComponent` → `provides[shapeon-combobox]` → a computed → `cancel` → the closure of `afterExit` → `element`.
- **Fix:** `remove` clears `cancel` once the popup is gone. Everything the Vue playground kept went with it: the memory test counts 49891 nodes and 1955 listeners, the same in 6 of 6 runs (before: 52430 or 52466, and 2348). The Region step alone counted 0 in 56 of 56 rounds (before: a change in 4 to 9 of every 14). The memory test counts growth and so missed what was kept: it failed only when its two counts fell on different values, and passed 6 of 6 runs without the fix. A new test closes the Year list and collects garbage until a `WeakRef` to it is empty: without the fix it failed 10 of 10 runs on `vue-chromium` (still held after 5 s of collections), with it it passed 15 of 15; `react-chromium` passed every run both ways. Two things on the way: until Vue's 3 s wait for DevTools ends (it then sets `__VUE_DEVTOOLS_HOOK_REPLAY__` to null), Vue in development keeps component events, and the test failed 10 of 10 runs with the fix too, so it waits for that; and one collection right after the close failed 3 of 10 runs with the fix, while collecting again freed the list in every run (13 of 15 at the first collection, 2 at the second), so the test collects until it is gone.
- **Not proven:** why the kept list counted 36 nodes more in some rounds, and why one collection sometimes leaves a closed list that the next one frees. Heap snapshots of both states hold one list with the same 5 items, and the snapshot's own collection frees the difference. With the fix the 36 are gone, and no list stays past a second collection.

### 2026-12-30: WebKit, the pointer took the highlight from the keys in the list of times

- **Where:** `times.spec.ts:92` (its line before this fix) "the list: by the pointer or the keys, the focus stays in the input", `vue-webkit`, in the full push run of the trace branch. Copies in `.shapeon-failures/2026-12-30-keep-traces-push/`.
- **Seen:** `Expected: "18:00"`, `Received: "17:15"`. In the trace, `aria-activedescendant` was the 18:00 item before Enter, and the value was 17:15 after it.
- **Status:** Fixed (in the code).
- **Cause:** the pointer had chosen 16:45 and stayed there, over the list. End scrolled the list under it. WebKit then sent `pointerover`, `pointermove` and `mousemove` at the same place (184,515), to 17:15, the item now under it. The item's `onPointerMove` took that as a move and highlighted 17:15, so Enter chose it. Logged in the page, in 12 of 12 runs of the first probe on WebKit; later runs showed WebKit sometimes leaves that move out (the next entry). Chromium and Firefox send only `pointerover` there (logged in the same probes), and the item does not listen to it.
- **Fix:** in the items of TimeInput and of CascadeSelect's levels and matches, a mouse move counts only when it has movement (`pointerMoved` in `packages/core/src/pointer.ts`); touch and pen are not checked. Logged in the page on every engine: WebKit's move after the scroll, and a move the test sends at the same place, have `movementX` and `movementY` 0; a real move, even by one pixel, does not. A first version kept the last place in the module instead; the review found it misses a pointer that rested beside the items, and that lists shared it, so it was replaced. A new test sends the same-place move itself after the scroll, then a move by one pixel: without the fix it failed 36 of 36 runs (6 on every project, `Received: 17:15`), with the fix it passed 36 of 36.

### 2026-12-30: the new list test passed without its fix, on WebKit

- **Where:** the new test "the list: the keys win over a pointer that rests on it while it scrolls", `times.spec.ts`, run with the fix taken out.
- **Seen:** the first version failed 5 of 6 WebKit runs, not 6. The second failed 17 of 18 runs, not 18.
- **Status:** Fixed (in the test).
- **Cause:** the first version waited 600 ms for WebKit's own move. In the runs that passed, the page log shows WebKit sent only `pointerover` after the scroll, no `pointermove`. Why WebKit leaves the move out in some runs is not known, so the test no longer waits for it. The second version sent the move itself, right after End. In the run that passed, the log shows the move came 18 ms before the list scrolled: at that moment the list had `scrollTop` 0 and no item was under the pointer.
- **Fix:** the test waits until the item under the pointer is 17:15, then sends the move itself. Without the fix it then failed 36 of 36 runs.

### 2026-12-30: a forced click on a disabled cascade item landed before its panel was placed

- **Where:** `cascades.spec.ts:87` "with the pointer, a branch opens its level and a last item is chosen", `react-chromium`, in the full push run of the SEO branch. The run before it, on the same code, passed. Copies in `.shapeon-failures/2026-12-30-seo-push/`.
- **Seen:** `locator.click: Element is outside of the viewport`, for the disabled "Xorazm" after the select was opened a second time, with `force: true`.
- **Status:** Fixed (in the test).
- **Cause:** until Zag has placed a popup, its positioner stands at `translate3d(0, -100vh, 0)`, out of the screen. A forced click does not wait for the element to be stable or visible, so a click right after opening can land in that moment. Logged in the page, on the second opening: right after it, the positioner was `matrix(1, 0, 0, 1, 0, -720)` and the item at -8860 px; 500 ms later it was placed and the item at 446 px. The Select's test of a disabled item already waits for it to be in view before its forced click; this test did not.
- **Fix:** the test waits for the item to be in view before the forced click. The spec passed 240 of 240 runs (5 on every project). The other forced clicks in popups wait already: for the item to be in view, the menu to be next to its button, or a hover.

### 2026-12-29: GitHub refused the push of the SEO branch

- **Where:** `git push` over HTTPS of `docs/seo`, after the full push tests passed (685 s).
- **Seen:** `! [remote rejected] docs/seo -> docs/seo (refusing to allow an OAuth App to create or update workflow `.github/workflows/docs.yml` without `workflow` scope)`.
- **Status:** Environment, fixed: the GitHub CLI's token, which the HTTPS push uses, has the scopes `repo`, `read:org`, `gist` and `admin:public_key`, and no `workflow`. GitHub lets only a token with that scope change a file in `.github/workflows/`; this branch changes `docs.yml`. The earlier workflow changes went over SSH, which has no such scope, and SSH is not used now because it drops during the long push tests.
- **Fix:** the owner added the scope (`gh auth refresh -h github.com -s workflow`); `gh auth status` lists `workflow` now, and the push ran again.

### 2026-12-29: the new SEO check found two pages whose description was cut short

- **Where:** `docs/scripts/seo.mjs`, its first run on the built docs, on the SEO branch.
- **Seen:** `/components/button` and `/components/timer`: "og:description is not the description", and for the timer "a description of 57 characters, not 70–160".
- **Status:** Fixed.
- **Cause:** VitePress 1.6.4 writes a page's description into `<meta name="description" content="…">` as it is, without escaping. The Button's description had `<button type="button">` and the Timer's a quoted `"send the code again in 0:30"`: the first `"` ended the value, so a browser and a search engine read the description only up to it. The OG tags, which the docs write themselves, are escaped, and that is how the two differ. The tags in the built pages showed it: `content="… Renders <button type="button">`.
- **Fix:** the two descriptions are written without `"` and `<`. The check reads each tag as a browser does and fails the build when the description and its OG copy differ; with a cut description put back into a built page by hand, it failed as it should.

### 2026-12-29: the docs build stopped on a description's YAML, on the SEO branch

- **Where:** `pnpm --filter ./docs build`, after the long descriptions were made shorter.
- **Seen:** `incomplete explicit mapping pair; a key node is missed` at `docs/components/accordion.md` line 2.
- **Status:** Fixed.
- **Cause:** the new descriptions had ": " in them ("…for React and Vue: sections that…"), which YAML reads as the start of a mapping in an unquoted value.
- **Fix:** the colons became the end of a sentence; no description has ": " now.

### 2026-12-29: the dialog's closing time measured short, in the CascadeSelect push run

- **Where:** `dialog.spec.ts` "stays on the page until its closing animation ends", `react-chromium`, in the full push run of the CascadeSelect branch (108 ms) and alone after it, every time (78, 66, 53 ms). Copies in `.shapeon-failures/2026-12-29-cascade-push/`.
- **Seen:** the closed dialog was measured to stay less than the 120 ms asked for; its animation is 150 ms.
- **Status:** Fixed (in the test).
- **Cause:** the test did not wait for its watch to be on before pressing Escape. Escape could close the dialog first, and the watch then took the next change on the page as the moment it closed. Until now the next change was the dialog going, with no start set, which gave a huge time that passed. The playground's CascadeSelect "Saved place" now loads its value's levels about 300 ms after the page opens, during the closing animation; its change set the start late. Logged in the page: the first change the watch saw came 123 ms in, from the select's value text, and the dialog's own turn to closed never came; with the "Saved place" taken out, the test passed.
- **Fix:** the watch is on before Escape, and the time starts at the dialog's own `data-state` turning to closed.

### 2026-12-29: React and Vue drew a different DOM, in the CascadeSelect push run

- **Where:** `parity.spec.ts`, 7 states, `react-chromium`, in the full push run of the CascadeSelect branch.
- **Seen:** in one framework the "Saved place" named "Namangan / Chust", in the other it still said "Choose".
- **Status:** Fixed (in the test).
- **Cause:** that select's value at first loads its levels from the playground's pretend server after 300 ms, and the two pages were read at different moments of it.
- **Fix:** before it reads a page, the test waits for the value to be named. It waits on the native select's option, as a modal open hides the rest of the page from roles.

### 2026-12-29: opening a CascadeSelect with a search moved the page to its top

- **Where:** found by hand on the docs page (the configurator, with the search on); no test looked at the scroll.
- **Seen:** a press on the trigger opened the levels and the page jumped to its top. Measured in the page: `scrollY` 1281 before, 0 after.
- **Status:** Fixed.
- **Cause:** the adapters move the focus into the search as the levels open, before the popover places them; focus scrolls to the element, which still stood at the top of the page.
- **Fix:** the focus goes in with `preventScroll`. A new browser test checks that the page stays: it failed without the fix (8208 before, 0 after, React and Vue) and passes with it in Chromium, WebKit and Firefox.

### 2026-12-29: the narrow-screen kit test of CascadeSelect found a back button on a wide screen

- **Where:** `kit.spec.ts`, the new CascadeSelect test, `vue-chromium`, `vue-webkit` and `vue-firefox`. Copies in `.shapeon-failures/2026-12-29-cascade-kit-narrow/`.
- **Seen:** `toBeHidden()` of the button "Orqaga" got a visible one.
- **Status:** Fixed.
- **Cause:** the test was wrong. The button it found was the "Orqaga" of the Steps on the same page (`data-shapeon="steps-prev"`), as the call log says; the select's own was hidden.
- **Fix:** the test looks for the back button inside the levels.

### 2026-12-29: the axe test of an open CascadeSelect counted 2 matches, not 3

- **Where:** `quality.spec.ts`, the new scan of a CascadeSelect search, every project run.
- **Seen:** `toHaveCount(3)` for the matches of "mavze" got 2.
- **Status:** Fixed.
- **Cause:** the test was wrong: of the three "mavze" items one is disabled, and a search leaves disabled items out (DESIGN rule 99, a core test for it).
- **Fix:** the test expects the two, and says why.

### 2026-12-29: CascadeSelect, a form that did not go in Vue on WebKit

- **Where:** `cascades.spec.ts`, the first test, `vue-webkit` only; it failed 3 runs of 3. Copies in `.shapeon-failures/2026-12-29-cascade-vue-webkit-form/`.
- **Seen:** after a send stopped for the empty required select, a path was chosen, and the next send did not go: the form fired `invalid` for `address` again.
- **Status:** Fixed.
- **Cause:** WebKit kept the native select invalid after the value of its only option changed in place. Read in the page after the choice: `validity.valid` was `true` while `checkValidity()` was `false`, and only after a failed send; without one the same change was valid. Vue changes the option where it is; React, on the same steps in WebKit, sent the form.
- **Fix:** the option is a new one for each value (keyed by it) in both adapters. The test passes in `vue-webkit` and `react-webkit` now.

### 2026-12-29: CascadeSelect, the first run of its browser tests

- **Where:** `cascades.spec.ts`, Chromium, 8 tests of 14 in both frameworks. Copies in `.shapeon-failures/2026-12-29-cascade-first-e2e/`.
- **Seen:** the items were not found by their names ("Samarqand, more inside"), and a last item's text had the words of a branch too ("Navoiy, more inside").
- **Status:** Fixed.
- **Cause:** two. The words of a branch were a hidden span after the label even on a last item (`hidden`, but its text was still in `textContent`). And they stand out of the flow, so the browser puts a space before them in the name: "Samarqand , more inside".
- **Fix:** the words are drawn only on a branch, inside the item's text; the tests find a branch by its name with that space, as screen readers read it the same.

### 2026-12-29: an empty Pagination in its configurator, in a browser check

- **Where:** the browser check of the new Pagination configurator (the Tabs to Pagination branch).
- **Seen:** the preview was a `<nav>` with nothing in it; the code under it was right.
- **Status:** Fixed.
- **Cause:** the configurators' preview (`FreshPreview`, since #125) always gave the component a default slot, an empty one when it held nothing. The Vue Pagination draws its own parts only when it gets no slot (`slots.default ?? …`), so it drew none. Eighteen Vue components have such a fallback; the others checked (NumberInput, RatingGroup, DatePicker, ToggleGroup, TimeInput) have it in an inner part and drew as they should.
- **Fix:** the preview passes a slot only when it holds something. It is now a TypeScript component, `docs/.vitepress/theme/FreshPreview.ts`, so a test renders it: a Pagination given no children draws its pages, and a Button gets its words. The test fails with the slot always passed, and passes now.

### 2026-12-29: filled code boxes look grey and empty in a browser check

- **Where:** a check of the PinInput configurator in Chrome, through the browser extension's screenshots; the page's first example did the same.
- **Seen:** a box with a digit in it showed as a grey square over the whole box, its border and corners too, with no digit.
- **Status:** Environment.
- **Cause:** the screenshots of the extension do not show these fields as the page draws them; the page is not the cause. Proof: the input's computed colours were the kit's; setting its background blue and its text red by hand changed nothing in the extension's screenshot; a Playwright screenshot of the same page shows the digits "1" and "2" in their boxes. Why the extension draws them so (a mask of its own, by all signs) is its business, not shown here.
- **Fix:** none in the code. A look at code boxes with something in them is made with a Playwright screenshot.

### 2026-12-29: the SSR tests could not start, in a push run

- **Where:** the full push run of the Skeleton branch, after 1076 browser and 195 React 18 tests passed: `pnpm e2e:ssr`.
- **Seen:** `Error: http://localhost:5184/ is already used, make sure that nothing is running on the port/url`.
- **Status:** Fixed.
- **Cause:** the docs dev server ran on 5184 (`docs/package.json`), the port of the Nuxt app in `playwright.ssr.config.ts`. Anyone who keeps the docs open while pushing hits it.
- **Fix:** the docs serve on 5185, a port nothing else uses (the playground 5180, the e2e servers 5181 and 5182, Next 5183, Nuxt 5184).

### 2026-12-29: 26 timeouts in WebKit, in a push run

- **Where:** the second full push run of the TimeInput branch: 26 tests of `vue-webkit` in a row (`button`, `carousels`, `choices`, `codes` specs), 1049 passed.
- **Seen:** mostly `locator.click: Test timeout of 30000ms exceeded`; the run took 12.1 min instead of about 9.
- **Status:** Environment.
- **Cause:** the lid was closed during the run. The `pmset` log: "Entering DarkWake state due to 'Clamshell Sleep'" and "Display is turned off" 6 minutes into the run, then on battery "Entering Sleep state due to 'Clamshell Sleep'", and a wake with the lid open 6 minutes later. WebKit does not work with the display off; the failing tests are those that ran in that window.
- **Fix:** the lid stays open during a full run.

### 2026-12-29: chat toasts that never went, in a push run

- **Where:** `playground/tests/messages.spec.ts:92` "another place has its own toasts, look and limit", `react-webkit`, the full push run of the TimeInput branch (1074 passed, 1 failed).
- **Seen:** `expect(locator).toBeVisible() failed` for "Three" in the chat region, `element(s) not found`. The page snapshot, 5 s on, still had "New: Two" and "New: One".
- **Status:** Fixed (in the test).
- **Cause:** the pointer was over the toasts, and a toast under the pointer waits, by design (`hovered` in `packages/core/src/toast.ts`). The chat toaster sits at the top and shows 2 toasts at most, for 600 ms each, so "Three" waits for a free place, and a paused "One" and "Two" never leave. When a click has to be tried again, Playwright scrolls its target by turns to `end`, `center` and `start` (`scrollOptions` in `playwright-core` 1.65). At `start` the button "Toast chat" is at the top of the page (x 483 to 580), and the pointer stays where the first toast comes (x 525 to 755, y 8 to 69).
- **Proof:** with the button scrolled to the top and clicked, the toasts are paused and "Two" and "One" are still there 2.5 s on, in all six projects; scrolled to the middle, they go. Pressed with Enter, they go in both places, in all six projects.
- **Ruled out on the way:** that the assertion missed a "Three" that was shown. "Three" is on screen from about 810 ms to about 1590 ms after the click, and an assertion checks again at most 500 ms later (`retryWithProgressAndBackoff`), so it cannot miss it; moving the assertion's start against the click by 0, 100, 200 and 400 ms, it saw "Three" 24 times in 24.
- **Not seen:** why the click was tried again in that run: the log of a step that passed is not kept. 24 runs under CPU load did not bring it back.
- **Fix:** the test presses Enter on the button, so the pointer takes no part.

### 2026-12-29: macOS, Home and End do not move the caret

- **Where:** the new `playground/tests/times.spec.ts`, all projects.
- **Seen:** `Expected: "09:15"`, `Received: "10:05"`: the arrow key moved the hours, not the minutes.
- **Status:** Fixed (in the test).
- **Cause:** on a Mac, Home and End do not move the caret in a text input, and Playwright follows the platform. The caret stayed at the start, in the hours.
- **Fix:** the test sets the caret with `setSelectionRange`.

### 2026-12-29: a test that passed without the fix it was written for

- **Where:** `playground/tests/times.spec.ts`, "the app keeps its own time over one it does not take".
- **Seen:** with the Enter fix taken out of both adapters, the test still passed.
- **Status:** Fixed (in the test).
- **Cause:** the input is in a form. Enter also asks the form to go, and the browser moved the focus to the first invalid input, the empty required "Start". So the focus left the input, and the time came back on blur, not on Enter.
- **Fix:** the test fills "Start" first, so the focus stays. Without the fix it now fails (`Received: "04:"`), with it it passes.

### #115 (Carousel): 145 timeouts in 4.4 hours

- **Where:** the full push run of the Carousel branch.
- **Status:** Environment.
- **Cause:** the Mac slept: the lid was closed on battery. The `pmset` log showed it. WebKit fails with the display off.
- **Fix:** keep the lid open during a full run. Where that cannot be, the owner of the machine runs `sudo pmset -a disablesleep 1` and puts it back to `0` afterwards.

### #115 (Carousel): the docs anchors check

- **Where:** the docs build in the push run.
- **Seen:** a link `href="#categories"` to a heading that does not exist, in the chips example of the Carousel page.
- **Status:** Fixed.
- **Fix:** the chips became buttons, with no links (`fe347bb`).

### 2026-12-25: Combobox, a highlight left in an empty input

- **Where:** `playground/tests/searches.spec.ts:58`, Chromium, in the full push run of the ToggleGroup branch.
- **Seen:** after ArrowDown, Ctrl+A and Backspace, one letter was deleted instead of the whole text (`Samarqan`), and an item stayed highlighted.
- **Status:** Fixed (#111).
- **Cause:** when the list opens, Zag leaves two things for the next frame: highlighting the chosen item and moving the caret to the end. On a busy computer that frame came after the user's keys and undid them.
- **Proof:** a test that holds the animation frames fails every time without the fix and passes with it in Chromium, Firefox and WebKit. Under CPU load it failed 2 times in 60 before the fix and 0 in 100 after.
