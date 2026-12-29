# Failures journal

Every failure of a test, a check or a push gets an entry here, also when a run again passes. "Flaky" is not a status: a failure has a cause, found or not yet.

- **Status** is one of: **Fixed** (cause proven, fix in, proof given), **Cause found** (proven, not fixed yet), **Cause not found** (open: what was tried, what is known), **Environment** (the machine, not the code, with proof).
- An open entry is closed only with a proven cause, never because the failure stopped coming.
- Before running a failed run again, copy `playground/test-results` out of the way: the next run deletes it, and with it the page snapshot (`error-context.md`) and any trace.

## Open

### 2026-12-29: WebKit, a tooltip did not open in the axe test

- **Where:** `playground/tests/quality.spec.ts:4` "axe finds nothing, closed and open", `react-webkit`. The run had `times`, `parity`, `quality` and `kit` specs on all projects, default workers, the first run after the TimeInput changes.
- **Seen:** at line 39, after `hover()` on the "Keep" button: `expect(locator).toBeInViewport() failed`, `element(s) not found`, for `getByRole('tooltip')`. The test failed after 25.1 s.
- **Status:** Cause not found.
- **Tried:**
  - alone, 3 times: passed;
  - 8 copies with 8 workers: the first run failed 7 of 8 at about 1.7 min each (most likely the 90 s timeout of `test.slow()` under that load; the error text was not read), the second passed 8 of 8;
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
