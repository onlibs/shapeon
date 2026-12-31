import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Boards', exact: true })
const sprint = (page: Page) => section(page).locator('[data-shapeon~="kanban-root"]').first()
const locked = (page: Page) => section(page).locator('[data-shapeon~="kanban-root"]').nth(1)
const column = (board: Locator, name: string) => board.getByRole('group', { name, exact: true })
const card = (board: Locator, value: string) =>
  board.locator(`[data-shapeon~="kanban-card"][data-value="${value}"]:not([data-drag-copy])`)
const cardHandle = (board: Locator, label: string) =>
  board.getByRole('button', { name: `Move card ${label}`, exact: true })
const columnHandle = (board: Locator, label: string) =>
  board.getByRole('button', { name: `Move column ${label}`, exact: true })
const status = (board: Locator) => board.getByRole('status')
const state = (page: Page) => page.getByTestId('kanban-state')
const copies = (page: Page) => page.locator('[data-drag-copy]')
/** The board on the page, not the copy: each column's value and its cards' values, in order. */
const shown = (board: Locator) =>
  board.evaluate((root) =>
    [
      ...(root
        .querySelector('[data-shapeon~="kanban-content"]')
        ?.querySelectorAll('[data-shapeon~="kanban-column"]') ?? []),
    ].map(
      (one) =>
        `${one.getAttribute('data-value')}:${[
          ...one.querySelectorAll('[data-shapeon~="kanban-card"]'),
        ]
          .map((card) => card.getAttribute('data-value'))
          .join(',')}`,
    ),
  )
const start = ['todo:a,b,c', 'doing:d', 'done:e']

/** The middle of an element, on the screen. */
async function middle(element: Locator) {
  const box = await element.boundingBox()
  if (!box) throw new Error('not on the screen')
  return { x: box.x + box.width / 2, y: box.y + box.height / 2, box }
}

/** Presses on an element and moves the mouse to a point in steps, the button held. */
async function dragTo(page: Page, from: Locator, to: { x: number; y: number }) {
  const at = await middle(from)
  await page.mouse.move(at.x, at.y)
  await page.mouse.down()
  await page.mouse.move(to.x, to.y, { steps: 10 })
}

test.beforeEach(async ({ page }) => {
  await sprint(page).scrollIntoViewIfNeeded()
})

test('kanban: a mouse drags a card to another column, and the board is told on the drop', async ({
  page,
}) => {
  const board = sprint(page)
  const done = await middle(
    column(board, 'Done').locator('[data-shapeon~="kanban-column-content"]'),
  )
  const echo = await middle(card(board, 'e'))
  // Below Echo: the card goes after it.
  await dragTo(page, cardHandle(board, 'Alpha'), { x: done.x, y: echo.box.y + echo.box.height + 6 })
  await expect(card(board, 'a')).toHaveAttribute('data-dragging', 'pointer')
  await expect(copies(page)).toHaveCount(1)
  await expect(column(board, 'Done')).toHaveAttribute('data-over', '')
  await expect.poll(() => shown(board)).toEqual(['todo:b,c', 'doing:d', 'done:e,a'])
  // Not changed until it is put down.
  await expect(state(page)).toHaveText('{"board":[],"move":null}')
  await page.mouse.up()
  await expect(state(page)).toHaveText(
    '{"board":["todo:b,c","doing:d","done:e,a"],"move":["a","todo:0","done:1"]}',
  )
  await expect(status(board)).toHaveText('Dropped Alpha in Done at position 2 of 2.')
  await expect(copies(page)).toHaveCount(0)
  await expect(column(board, 'Done')).not.toHaveAttribute('data-over')
})

test('kanban: a full column takes no card, and Escape puts a card back', async ({ page }) => {
  const board = sprint(page)
  const doing = await middle(
    column(board, 'Doing').locator('[data-shapeon~="kanban-column-content"]'),
  )
  await dragTo(page, cardHandle(board, 'Bravo'), {
    x: doing.x,
    y: doing.box.y + doing.box.height - 4,
  })
  await page.mouse.up()
  await expect(state(page)).toContainText('"doing:d,b"')
  await expect(column(board, 'Doing')).toHaveAttribute('data-full', '')
  await expect(column(board, 'Doing').locator('[data-shapeon~="kanban-column-count"]')).toHaveText(
    '2 / 2',
  )
  // Doing has room for two: Charlie stays where it is over it.
  const full = await middle(column(board, 'Doing'))
  await dragTo(page, cardHandle(board, 'Charlie'), { x: full.x, y: full.y })
  await expect(card(board, 'c')).toHaveAttribute('data-dragging', 'pointer')
  await expect(column(board, 'Doing')).not.toHaveAttribute('data-over')
  expect(await shown(board)).toEqual(['todo:a,c', 'doing:d,b', 'done:e'])
  // On to Done, then Escape: back where it was.
  // Low in Done, below Echo: the card would go after it.
  const done = await middle(column(board, 'Done'))
  await page.mouse.move(done.x, done.box.y + done.box.height - 4, { steps: 6 })
  await expect.poll(() => shown(board)).toEqual(['todo:a', 'doing:d,b', 'done:e,c'])
  await page.keyboard.press('Escape')
  await expect.poll(() => shown(board)).toEqual(['todo:a,c', 'doing:d,b', 'done:e'])
  await expect(status(board)).toHaveText(
    'Move cancelled. Charlie is back in To do at position 2 of 2.',
  )
  await page.mouse.up()
  await expect(copies(page)).toHaveCount(0)
})

test('kanban: a column is dragged by its handle along the board', async ({ page }) => {
  const board = sprint(page)
  const todo = await middle(column(board, 'To do'))
  await dragTo(page, columnHandle(board, 'Done'), { x: todo.box.x + 4, y: todo.box.y + 18 })
  await expect(column(board, 'Done')).toHaveAttribute('data-dragging', 'pointer')
  await expect.poll(() => shown(board)).toEqual(['done:e', 'todo:a,b,c', 'doing:d'])
  await page.mouse.up()
  await expect(state(page)).toHaveText(
    '{"board":["done:e","todo:a,b,c","doing:d"],"move":["done",2,0]}',
  )
  await expect(status(board)).toHaveText('Dropped column Done at position 1 of 3.')
  await expect(copies(page)).toHaveCount(0)
})

test('kanban: a move the app turns down waits, then goes back and is said', async ({ page }) => {
  const board = sprint(page)
  await section(page).getByRole('checkbox', { name: 'Moves fail' }).check()
  const done = await middle(column(board, 'Done'))
  await dragTo(page, cardHandle(board, 'Alpha'), { x: done.x, y: done.box.y + done.box.height - 4 })
  await page.mouse.up()
  // Shown where it was put while the app has not answered, and not moved again meanwhile.
  await expect(card(board, 'a')).toHaveAttribute('data-pending', '')
  expect(await shown(board)).toEqual(['todo:b,c', 'doing:d', 'done:e,a'])
  // The app says no.
  await section(page).getByRole('button', { name: 'Answer moves', exact: true }).click()
  await expect(card(board, 'a')).not.toHaveAttribute('data-pending')
  await expect.poll(() => shown(board)).toEqual(start)
  await expect(status(board)).toHaveText(
    'The move did not go through. Alpha is back in To do at position 1 of 3.',
  )
  await expect(state(page)).toHaveText('{"board":["todo:a,b,c","doing:d","done:e"],"move":null}')
})

test('kanban: a finger held still on a card drags it; a locked board moves nothing', async ({
  page,
}) => {
  const board = sprint(page)
  const bravo = card(board, 'b')
  const at = await middle(bravo)
  // On the text of the card, far from its handle.
  const x = at.box.x + at.box.width - 20
  const done = await middle(column(board, 'Done'))
  await bravo.evaluate(
    (element, { x, y }) =>
      element.dispatchEvent(
        new PointerEvent('pointerdown', {
          bubbles: true,
          cancelable: true,
          pointerId: 7,
          pointerType: 'touch',
          isPrimary: true,
          button: 0,
          buttons: 1,
          clientX: x,
          clientY: y,
        }),
      ),
    { x, y: at.y },
  )
  await expect(bravo).toHaveAttribute('data-dragging', 'pointer')
  for (const [type, point] of [
    ['pointermove', { x: (x + done.x) / 2, y: done.y }],
    ['pointermove', { x: done.x, y: done.box.y + done.box.height - 4 }],
    ['pointerup', { x: done.x, y: done.box.y + done.box.height - 4 }],
  ] as const)
    await bravo.evaluate(
      (element, { type, point }) =>
        element.dispatchEvent(
          new PointerEvent(type, {
            bubbles: true,
            cancelable: true,
            pointerId: 7,
            pointerType: 'touch',
            isPrimary: true,
            button: type === 'pointermove' ? -1 : 0,
            buttons: type === 'pointerup' ? 0 : 1,
            clientX: point.x,
            clientY: point.y,
          }),
        ),
      { type, point },
    )
  await expect(state(page)).toContainText('"move":["b","todo:1","done:1"]')
  const shut = locked(page)
  await shut.scrollIntoViewIfNeeded()
  await expect(cardHandle(shut, 'Alpha')).toBeDisabled()
  const there = await middle(column(shut, 'Done'))
  await dragTo(page, card(shut, 'a'), { x: there.x, y: there.y })
  await expect(copies(page)).toHaveCount(0)
  await page.mouse.up()
  expect(await shown(shut)).toEqual(start)
})
