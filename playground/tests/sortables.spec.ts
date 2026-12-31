import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Sortables' })
const list = (page: Page, name: string) => section(page).getByRole('list', { name, exact: true })
/** The root of a list: its status and its copy are there. */
const root = (page: Page, name: string) => list(page, name).locator('..')
const status = (page: Page, name: string) => root(page, name).getByRole('status')
const item = (page: Page, name: string, value: string) =>
  list(page, name).locator(`[data-shapeon~="sortable-list-item"][data-value="${value}"]`)
const handle = (page: Page, name: string, label: string) =>
  list(page, name).getByRole('button', { name: `Move ${label}`, exact: true })
/**
 * The order on the page. Read from the list itself: Firefox under Playwright crashes on
 * `evaluateAll` over the items of a list named by `aria-labelledby` once they have moved
 * (FAILURES.md).
 */
const values = (page: Page, name: string) =>
  list(page, name).evaluate((ul) =>
    [...ul.querySelectorAll(':scope > [data-shapeon~="sortable-list-item"]')].map((one) =>
      one.getAttribute('data-value'),
    ),
  )
const state = (page: Page) => page.getByTestId('sortable-state')
const copies = (page: Page) => page.locator('[data-drag-copy]')

/** The middle of an element, on the screen. */
async function middle(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('not on the screen')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box }
}

/** A pointer event of a finger or a pen, sent as the browser sends it. */
const pointer = (
  target: Locator,
  type: string,
  at: { x: number; y: number },
  pointerType: 'touch' | 'pen',
) => pointers(target, [[type, at]], pointerType)

/**
 * Pointer events sent one after another in the same moment. Each call to the page takes its own
 * time, more than the 250 ms of a hold on a busy machine: what must come at once goes in one.
 */
async function pointers(
  target: Locator,
  steps: [string, { x: number; y: number }][],
  pointerType: 'touch' | 'pen',
) {
  await target.evaluate(
    (element, { steps, pointerType }) => {
      for (const [type, at] of steps)
        element.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            composed: true,
            pointerId: 7,
            pointerType,
            isPrimary: true,
            button: type === 'pointermove' ? -1 : 0,
            buttons: type === 'pointerup' ? 0 : 1,
            clientX: at.x,
            clientY: at.y,
          }),
        )
    },
    { steps, pointerType },
  )
}

test('sortable list: a mouse drags an item by its handle, a copy follows, the list takes the order', async ({
  page,
}) => {
  await list(page, 'Fruits').scrollIntoViewIfNeeded()
  const from = await middle(handle(page, 'Fruits', 'Apple'))
  const cherry = await middle(item(page, 'Fruits', 'cherry'))
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  // A little past the middle of Cherry: the item goes after it.
  await page.mouse.move(from.x, cherry.box.y + cherry.box.height * 0.75, { steps: 8 })
  await expect(item(page, 'Fruits', 'apple')).toHaveAttribute('data-dragging', 'pointer')
  await expect(copies(page)).toHaveCount(1)
  await expect(copies(page)).toHaveAttribute('aria-hidden', 'true')
  // The copy stands under the pointer, where the item was pressed.
  const copy = await middle(copies(page))
  expect(Math.abs(copy.y - (cherry.box.y + cherry.box.height * 0.75))).toBeLessThan(2)
  await expect.poll(() => values(page, 'Fruits')).toEqual(['banana', 'cherry', 'apple', 'date'])
  // Not changed until it is put down.
  await expect(state(page)).toHaveText('{"order":["apple","banana","cherry","date"],"move":null}')
  await page.mouse.up()
  await expect(state(page)).toHaveText(
    '{"order":["banana","cherry","apple","date"],"move":["apple",0,2]}',
  )
  await expect(status(page, 'Fruits')).toHaveText('Dropped Apple at position 3 of 4.')
  await expect(copies(page)).toHaveCount(0)
  await expect(item(page, 'Fruits', 'apple')).not.toHaveAttribute('data-dragging')
})

test('sortable list: a mouse drags from the item itself, and Escape puts it back', async ({
  page,
}) => {
  await list(page, 'Fruits').scrollIntoViewIfNeeded()
  const date = await middle(item(page, 'Fruits', 'date'))
  const apple = await middle(item(page, 'Fruits', 'apple'))
  // On the text of the item, far from its handle.
  const x = date.box.x + date.box.width - 20
  await page.mouse.move(x, date.y)
  await page.mouse.down()
  await page.mouse.move(x, apple.box.y + 2, { steps: 8 })
  await expect.poll(() => values(page, 'Fruits')).toEqual(['date', 'apple', 'banana', 'cherry'])
  await page.keyboard.press('Escape')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'banana', 'cherry', 'date'])
  await expect(copies(page)).toHaveCount(0)
  await expect(status(page, 'Fruits')).toHaveText(
    'Move cancelled. Date is back at position 4 of 4.',
  )
  // The release after Escape moves nothing.
  await page.mouse.up()
  await expect(state(page)).toHaveText('{"order":["apple","banana","cherry","date"],"move":null}')
  // A press that does not move is a click, not a drag.
  await page.mouse.click(x, date.y)
  await expect(copies(page)).toHaveCount(0)
  await expect(item(page, 'Fruits', 'date')).not.toHaveAttribute('data-dragging')
})

test('sortable list: a finger that moves at once scrolls; one that holds still drags', async ({
  page,
}) => {
  await list(page, 'Fruits').scrollIntoViewIfNeeded()
  const banana = item(page, 'Fruits', 'banana')
  const at = await middle(banana)
  const x = at.box.x + at.box.width - 20
  // Moved before the hold is over: the page scrolls, no drag.
  await pointers(
    banana,
    [
      ['pointerdown', { x, y: at.y }],
      ['pointermove', { x, y: at.y + 30 }],
    ],
    'touch',
  )
  await page.waitForTimeout(350)
  await pointer(banana, 'pointermove', { x, y: at.y + 60 }, 'touch')
  await pointer(banana, 'pointerup', { x, y: at.y + 60 }, 'touch')
  await expect(banana).not.toHaveAttribute('data-dragging')
  expect(await values(page, 'Fruits')).toEqual(['apple', 'banana', 'cherry', 'date'])
  // Held still for a moment, it is picked up.
  await pointer(banana, 'pointerdown', { x, y: at.y }, 'touch')
  await expect(banana).toHaveAttribute('data-dragging', 'pointer')
  await expect(status(page, 'Fruits')).toHaveText('Picked up Banana. Position 2 of 4.')
  await pointer(banana, 'pointermove', { x, y: at.y + 40 * 2 + 10 }, 'touch')
  await pointer(banana, 'pointerup', { x, y: at.y + 40 * 2 + 10 }, 'touch')
  await expect(state(page)).toHaveText(
    '{"order":["apple","cherry","date","banana"],"move":["banana",1,3]}',
  )
})

test('sortable list: a finger or a pen on the handle drags at once', async ({ page }) => {
  await list(page, 'Fruits').scrollIntoViewIfNeeded()
  const grip = handle(page, 'Fruits', 'Date')
  const at = await middle(grip)
  await pointer(grip, 'pointerdown', at, 'touch')
  await pointer(grip, 'pointermove', { x: at.x, y: at.y - 50 }, 'touch')
  await expect(item(page, 'Fruits', 'date')).toHaveAttribute('data-dragging', 'pointer')
  await pointer(grip, 'pointerup', { x: at.x, y: at.y - 50 }, 'touch')
  await expect(state(page)).toHaveText(
    '{"order":["apple","banana","date","cherry"],"move":["date",3,2]}',
  )
  await expect(grip).toHaveCSS('touch-action', 'none')
  const pen = await middle(grip)
  await pointer(grip, 'pointerdown', pen, 'pen')
  await pointer(grip, 'pointermove', { x: pen.x, y: pen.y - 90 }, 'pen')
  await pointer(grip, 'pointerup', { x: pen.x, y: pen.y - 90 }, 'pen')
  await expect(state(page)).toHaveText(
    '{"order":["date","apple","banana","cherry"],"move":["date",2,0]}',
  )
})

test('sortable list: the keys pick an item up, move it, say where, and put it down', async ({
  page,
}) => {
  await handle(page, 'Fruits', 'Banana').focus()
  await page.keyboard.press('Space')
  await expect(status(page, 'Fruits')).toHaveText('Picked up Banana. Position 2 of 4.')
  await expect(item(page, 'Fruits', 'banana')).toHaveAttribute('data-dragging', 'keyboard')
  // No copy: the item itself moves, and the focus with it.
  await expect(copies(page)).toHaveCount(0)
  await page.keyboard.press('ArrowDown')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'cherry', 'banana', 'date'])
  await expect(status(page, 'Fruits')).toHaveText('Banana: position 3 of 4.')
  await expect(handle(page, 'Fruits', 'Banana')).toBeFocused()
  await page.keyboard.press('End')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'cherry', 'date', 'banana'])
  await page.keyboard.press('Enter')
  await expect(state(page)).toHaveText(
    '{"order":["apple","cherry","date","banana"],"move":["banana",1,3]}',
  )
  await expect(status(page, 'Fruits')).toHaveText('Dropped Banana at position 4 of 4.')
  await expect(handle(page, 'Fruits', 'Banana')).toBeFocused()
  // Escape puts it back where it was.
  await page.keyboard.press('Space')
  await page.keyboard.press('Home')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['banana', 'apple', 'cherry', 'date'])
  await page.keyboard.press('Escape')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'cherry', 'date', 'banana'])
  await expect(status(page, 'Fruits')).toHaveText(
    'Move cancelled. Banana is back at position 4 of 4.',
  )
  // Tab calls it off too, and the focus goes on.
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowUp')
  await page.keyboard.press('Tab')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'cherry', 'date', 'banana'])
  await expect(handle(page, 'Fruits', 'Banana')).not.toBeFocused()
  await expect(item(page, 'Fruits', 'banana')).not.toHaveAttribute('data-dragging')
  // A press elsewhere calls it off.
  await handle(page, 'Fruits', 'Apple').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  await page.getByRole('heading', { name: 'SortableList' }).click()
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'cherry', 'date', 'banana'])
  await expect(state(page)).toHaveText(
    '{"order":["apple","cherry","date","banana"],"move":["banana",1,3]}',
  )
})

test('sortable list: the handle names its item and points at the instructions', async ({
  page,
}) => {
  const grip = handle(page, 'Fruits', 'Apple')
  await expect(grip).toHaveAccessibleDescription(
    'To pick up an item, press Space or Enter. Move it with the arrow keys, then press Space or Enter to put it down, or Escape to cancel.',
  )
  await expect(status(page, 'Fruits')).toHaveAttribute('aria-live', 'assertive')
})

test('sortable list: the order goes with the form, and a reset brings the first one back', async ({
  page,
}) => {
  await handle(page, 'Fruits', 'Cherry').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Home')
  await page.keyboard.press('Space')
  await section(page).getByRole('button', { name: 'Send order' }).click()
  await expect(page.getByTestId('sortable-sent')).toHaveText('["cherry","apple","banana","date"]')
  await section(page).getByRole('button', { name: 'Reset order' }).click()
  await expect(state(page)).toHaveText('{"order":["apple","banana","cherry","date"],"move":null}')
  await expect.poll(() => values(page, 'Fruits')).toEqual(['apple', 'banana', 'cherry', 'date'])
})

test('sortable list: a row, and a row right to left, move the way they are read', async ({
  page,
}) => {
  await handle(page, 'Row', 'Red').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowDown')
  // Up and down are not the way of a row.
  await expect.poll(() => values(page, 'Row')).toEqual(['red', 'green', 'blue'])
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  await expect.poll(() => values(page, 'Row')).toEqual(['green', 'red', 'blue'])
  await handle(page, 'Rtl row', 'Red').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('ArrowLeft')
  await page.keyboard.press('Space')
  await expect.poll(() => values(page, 'Rtl row')).toEqual(['green', 'red', 'blue'])
  // The mouse too: Blue, last on the left, dragged to the right end, the first place.
  await list(page, 'Rtl row').scrollIntoViewIfNeeded()
  const blue = await middle(handle(page, 'Rtl row', 'Blue'))
  const green = await middle(item(page, 'Rtl row', 'green'))
  await page.mouse.move(blue.x, blue.y)
  await page.mouse.down()
  await page.mouse.move(green.box.x + green.box.width + 10, blue.y, { steps: 10 })
  await expect.poll(() => values(page, 'Rtl row')).toEqual(['blue', 'green', 'red'])
  await page.mouse.up()
  await expect.poll(() => values(page, 'Rtl row')).toEqual(['blue', 'green', 'red'])
})

test('sortable list: places it may not go to are passed over, a disabled item stays', async ({
  page,
}) => {
  await handle(page, 'Rules', 'Ship').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('Home')
  // The first place is refused: it stops at the second.
  await expect.poll(() => values(page, 'Rules')).toEqual(['plan', 'ship', 'build', 'test'])
  await page.keyboard.press('Space')
  await expect.poll(() => values(page, 'Rules')).toEqual(['plan', 'ship', 'build', 'test'])
  await expect(handle(page, 'Rules', 'Test')).toBeDisabled()
  await expect(item(page, 'Rules', 'test')).toHaveAttribute('data-disabled', '')
  // A press on the disabled item does not pick it up.
  await list(page, 'Rules').scrollIntoViewIfNeeded()
  const stays = await middle(item(page, 'Rules', 'test'))
  await page.mouse.move(stays.box.x + stays.box.width - 20, stays.y)
  await page.mouse.down()
  await page.mouse.move(stays.box.x + stays.box.width - 20, stays.y - 80, { steps: 8 })
  await expect(copies(page)).toHaveCount(0)
  await page.mouse.up()
  await expect.poll(() => values(page, 'Rules')).toEqual(['plan', 'ship', 'build', 'test'])
  for (const color of ['Red', 'Green', 'Blue'])
    await expect(handle(page, 'Locked', color)).toBeDisabled()
})

test('sortable list: held near the edge of a list that scrolls, the list scrolls on', async ({
  page,
}) => {
  const long = list(page, 'Long')
  await long.scrollIntoViewIfNeeded()
  const from = await middle(handle(page, 'Long', 'Row 1'))
  const box = await middle(long)
  // Where the rows stand, as the page lays them out.
  const first = await middle(item(page, 'Long', '1'))
  const stride = (await middle(item(page, 'Long', '2'))).box.y - first.box.y
  await page.mouse.move(from.x, from.y)
  await page.mouse.down()
  // Inside the list, near its bottom edge, and held there.
  await page.mouse.move(from.x, box.box.y + box.box.height - 8, { steps: 8 })
  await expect.poll(() => long.evaluate((element) => element.scrollTop)).toBeGreaterThan(200)
  await page.mouse.move(from.x, box.box.y + box.box.height / 2, { steps: 4 })
  const scrolled = await long.evaluate((element) => element.scrollTop)
  await page.mouse.up()
  const order = await values(page, 'Long')
  // It went down with the rows that came into view, to where the pointer let it go: the place
  // whose middle, less the room it left, its top passed last.
  const at = order.indexOf('1')
  expect(at).toBeGreaterThan(5)
  const top = scrolled + box.box.height / 2 - (from.y - first.box.y)
  expect(at).toBe(Math.ceil((top - first.box.height / 2) / stride))
})

test('sortable list: its own parts, a control in an item, and the hook', async ({ page }) => {
  const note = section(page).getByRole('textbox', { name: 'Note for Write' })
  await note.scrollIntoViewIfNeeded()
  const at = await middle(note)
  // A press in the field selects in it, it does not drag the item.
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.mouse.move(at.x, at.y + 60, { steps: 8 })
  await page.mouse.up()
  await expect(copies(page)).toHaveCount(0)
  await expect(note).toBeFocused()
  await page.keyboard.type('milk')
  await expect(note).toHaveValue('milk')
  await handle(page, 'Tasks', 'Write').focus()
  await page.keyboard.press('Enter')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await expect(page.getByTestId('sortable-tasks')).toHaveText('["read","write","rest"]')
  // The field kept what was typed: the item moved, it was not drawn anew.
  await expect(note).toHaveValue('milk')
})
