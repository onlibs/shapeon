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

const team = (page: Page) => section(page).locator('[data-shapeon~="kanban-root"]').nth(2)
const teamState = (page: Page) => page.getByTestId('team-state')
/** A lane's part of a column: its list of cards, named by the column and the lane. */
const cell = (board: Locator, column: string, lane: string) =>
  board.getByRole('list', { name: `${column} ${lane}`, exact: true })
/** The board on the page, not the copy: each part of a column, `ann/todo:l,m`. */
const parts = (board: Locator) =>
  board.evaluate((root) =>
    [...root.querySelectorAll('[data-shapeon~="kanban-cell"]')].map(
      (one) =>
        `${one.getAttribute('data-lane')}/${one.getAttribute('data-column')}:${[
          ...one.querySelectorAll('[data-shapeon~="kanban-card"]'),
        ]
          .map((card) => card.getAttribute('data-value'))
          .join(',')}`,
    ),
  )
const teamStart = [
  'ann/todo:l,m',
  'ann/doing:n',
  'ann/done:',
  'bob/todo:o',
  'bob/doing:',
  'bob/done:p',
]

test('kanban lanes: a mouse drags a card into another lane and column', async ({ page }) => {
  const board = team(page)
  await board.scrollIntoViewIfNeeded()
  expect(await parts(board)).toEqual(teamStart)
  const target = await middle(cell(board, 'Doing', 'Bob'))
  await dragTo(page, cardHandle(board, 'Lima'), target)
  await expect(card(board, 'l')).toHaveAttribute('data-dragging', 'pointer')
  await expect(board.getByRole('group', { name: 'Bob', exact: true })).toHaveAttribute(
    'data-over',
    '',
  )
  await expect(cell(board, 'Doing', 'Bob').locator('..')).toHaveAttribute('data-over', '')
  await expect
    .poll(() => parts(board))
    .toEqual(['ann/todo:m', 'ann/doing:n', 'ann/done:', 'bob/todo:o', 'bob/doing:l', 'bob/done:p'])
  await expect(status(board)).toHaveText('Lima: Doing, lane Bob, position 1 of 1.')
  await page.mouse.up()
  await expect(teamState(page)).toHaveText(
    '{"board":["ann/todo:m","ann/doing:n","ann/done:","bob/todo:o","bob/doing:l","bob/done:p"],"move":["l","ann/todo:0","bob/doing:0"],"collapsed":[]}',
  )
  await expect(status(board)).toHaveText('Dropped Lima in Doing, lane Bob, at position 1 of 1.')
  await expect(copies(page)).toHaveCount(0)
})

test('kanban lanes: the keys take a card on to the next lane, and a column moves in every lane', async ({
  page,
}) => {
  const board = team(page)
  await board.scrollIntoViewIfNeeded()
  await cardHandle(board, 'Mike').focus()
  await page.keyboard.press('Space')
  await expect(status(board)).toHaveText('Picked up Mike. To do, lane Ann, position 2 of 2.')
  await page.keyboard.press('ArrowDown')
  await expect(status(board)).toHaveText('Mike: To do, lane Bob, position 1 of 2.')
  await page.keyboard.press('Space')
  await expect(teamState(page)).toContainText('"move":["m","ann/todo:1","bob/todo:0"]')
  await expect(cardHandle(board, 'Mike')).toBeFocused()
  await columnHandle(board, 'To do').focus()
  await page.keyboard.press('Space')
  await page.keyboard.press('End')
  await page.keyboard.press('Space')
  await expect
    .poll(() => parts(board))
    .toEqual(['ann/doing:n', 'ann/done:', 'ann/todo:l', 'bob/doing:', 'bob/done:p', 'bob/todo:m,o'])
  await expect(teamState(page)).toContainText('"move":["todo",0,2]')
})

test('kanban lanes: a lane and a column fold their cards away', async ({ page }) => {
  const board = team(page)
  await board.scrollIntoViewIfNeeded()
  const bob = board.getByRole('group', { name: 'Bob', exact: true })
  await expect(bob.locator('[data-shapeon~="kanban-lane-count"]')).toHaveText('2')
  const toggle = board.getByRole('button', { name: 'Cards in lane Bob', exact: true })
  await toggle.click()
  await expect(toggle).toHaveAttribute('aria-expanded', 'false')
  await expect(bob).toHaveAttribute('data-collapsed', '')
  await expect(cell(board, 'To do', 'Bob')).toBeHidden()
  await expect(cell(board, 'To do', 'Ann')).toBeVisible()
  await expect(teamState(page)).toContainText('"collapsed":["bob"]')
  await board.getByRole('button', { name: 'Cards in Done', exact: true }).click()
  await expect(cell(board, 'Done', 'Ann')).toBeHidden()
  await expect(cell(board, 'Doing', 'Ann')).toBeVisible()
  await toggle.click()
  await expect(cell(board, 'To do', 'Bob')).toBeVisible()
  await expect(cell(board, 'Done', 'Bob')).toBeHidden()
})

const backlog = (page: Page) => section(page).locator('[data-shapeon~="kanban-root"]').nth(3)
const backlogList = (board: Locator) =>
  column(board, 'Backlog').locator('[data-shapeon~="kanban-column-content"]')
/** The distance from one card to the next in a list, and where its cards start. */
const pitchOf = (list: Locator) =>
  list.evaluate((element) => {
    const [first, second] = element.querySelectorAll<HTMLElement>('[data-shapeon~="kanban-card"]')
    if (!first || !second) throw new Error('fewer than two cards drawn')
    const top = (card: Element) =>
      card.getBoundingClientRect().top - element.getBoundingClientRect().top + element.scrollTop
    return { pitch: top(second) - top(first), start: top(first) }
  })

test('kanban virtual: a long column draws the cards in view, each where it belongs', async ({
  page,
}) => {
  const board = backlog(page)
  await board.scrollIntoViewIfNeeded()
  const list = backlogList(board)
  const drawn = list.locator('[data-shapeon~="kanban-card"]')
  await expect(card(board, 't1')).toHaveAttribute('aria-posinset', '1')
  await expect(card(board, 't1')).toHaveAttribute('aria-setsize', '1000')
  expect(await drawn.count()).toBeLessThan(60)
  const { pitch, start } = await pitchOf(list)
  // The list is as tall as all its cards: the spaces stand for the rest.
  expect(await list.evaluate((element) => element.scrollHeight)).toBeGreaterThan(pitch * 999)
  await list.evaluate(
    (element, top) => {
      element.scrollTop = top
    },
    start + 500 * pitch,
  )
  await expect(card(board, 't501')).toBeInViewport()
  await expect(card(board, 't1')).toHaveCount(0)
  // Card 501 stands where it would with every card drawn, gaps included.
  const top = await card(board, 't501').evaluate((element) => {
    const box = element.parentElement as HTMLElement
    return element.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
  })
  expect(Math.abs(top - (start + 500 * pitch))).toBeLessThan(1)
})

test('kanban virtual: the keys take a card to the end of a long column, in view, with the focus', async ({
  page,
}) => {
  const board = backlog(page)
  await board.scrollIntoViewIfNeeded()
  const handle = cardHandle(board, 'Task 1')
  await handle.focus()
  await handle.press(' ')
  await handle.press('End')
  await expect(status(board)).toHaveText('Task 1: Backlog, position 1000 of 1000.')
  await expect(handle).toBeFocused()
  await expect(card(board, 't1')).toBeInViewport()
  await expect(card(board, 't1')).toHaveAttribute('aria-posinset', '1000')
  await handle.press(' ')
  await expect(page.getByTestId('backlog-state')).toContainText(
    '"move":["t1","backlog:0","backlog:999"]',
  )
  await expect(handle).toBeFocused()
})

test('kanban virtual: a mouse drops a card in the middle of a long column, scrolled', async ({
  page,
}) => {
  const board = backlog(page)
  await board.scrollIntoViewIfNeeded()
  const list = backlogList(board)
  const { pitch, start } = await pitchOf(list)
  await list.evaluate(
    (element, top) => {
      element.scrollTop = top
    },
    start + 500 * pitch,
  )
  await expect(card(board, 't503')).toBeInViewport()
  // A little above the middle of card 503: the card goes before it, at place 502.
  const target = await middle(card(board, 't503'))
  await dragTo(page, card(board, 'n1'), {
    x: target.x,
    y: target.box.y + target.box.height * 0.3,
  })
  await expect(card(board, 'n1')).toHaveAttribute('aria-posinset', '503')
  await page.mouse.up()
  await expect(page.getByTestId('backlog-state')).toContainText(
    '{"sizes":[1001,0],"move":["n1","next:0","backlog:502"]}',
  )
  await expect(card(board, 'n1')).toBeInViewport()
})

test('kanban virtual: the card with the focus, kept far from the others, leaves every place right', async ({
  page,
}) => {
  const board = backlog(page)
  await board.scrollIntoViewIfNeeded()
  const list = backlogList(board)
  const { pitch, start } = await pitchOf(list)
  // The focus on the first card: it stays drawn, first in the list, when the list scrolls away.
  await cardHandle(board, 'Task 1').focus()
  await list.evaluate(
    (element, top) => {
      element.scrollTop = top
    },
    start + 500 * pitch,
  )
  await expect(card(board, 't501')).toBeInViewport()
  await expect(card(board, 't1')).toHaveCount(1)
  const top = await card(board, 't501').evaluate((element) => {
    const box = element.parentElement as HTMLElement
    return element.getBoundingClientRect().top - box.getBoundingClientRect().top + box.scrollTop
  })
  expect(Math.abs(top - (start + 500 * pitch))).toBeLessThan(1)
  const target = await middle(card(board, 't503'))
  await dragTo(page, card(board, 'n1'), {
    x: target.x,
    y: target.box.y + target.box.height * 0.3,
  })
  await page.mouse.up()
  await expect(page.getByTestId('backlog-state')).toContainText(
    '{"sizes":[1001,0],"move":["n1","next:0","backlog:502"]}',
  )
})

test('kanban virtual: a long column folded and opened again shows the cards where it was', async ({
  page,
}) => {
  const board = backlog(page)
  await board.scrollIntoViewIfNeeded()
  const list = backlogList(board)
  const { pitch, start } = await pitchOf(list)
  await list.evaluate(
    (element, top) => {
      element.scrollTop = top
    },
    start + 500 * pitch,
  )
  await expect(card(board, 't501')).toBeInViewport()
  const toggle = board.getByRole('button', { name: 'Cards in Backlog', exact: true })
  await toggle.click()
  await expect(list).toBeHidden()
  await toggle.click()
  await expect(list).toBeVisible()
  // The browser gives the list back its scroll, and the board draws the cards there, not a space.
  await expect(card(board, 't501')).toBeInViewport()
  expect(await list.evaluate((element) => element.scrollTop)).toBeGreaterThan(pitch * 400)
})

const picks = (page: Page) => section(page).locator('[data-shapeon~="kanban-root"]').nth(4)
const pickState = (page: Page) => page.getByTestId('pick-state')

test('kanban multiple: cards picked with Ctrl or Command and a click move together under one copy', async ({
  page,
}) => {
  const board = picks(page)
  await board.scrollIntoViewIfNeeded()
  await card(board, 'q').click({ modifiers: ['ControlOrMeta'] })
  await card(board, 't').click({ modifiers: ['ControlOrMeta'] })
  await expect(pickState(page)).toContainText('"selected":["q","t"]')
  await expect(card(board, 'q')).toHaveAttribute('data-selected', '')
  await expect(copies(page)).toHaveCount(0)
  // Dropped under the last card of Done.
  const last = await middle(card(board, 'u'))
  await dragTo(page, card(board, 'q'), { x: last.x, y: last.box.y + last.box.height * 1.5 })
  await expect(copies(page)).toHaveAttribute('data-count', '2')
  await expect(card(board, 't')).toHaveAttribute('data-dragging', 'pointer')
  await page.mouse.up()
  await expect(pickState(page)).toContainText(
    '{"board":["todo:r,s","doing:","done:u,q,t"],"move":[["q","t"],["todo:0","doing:0"],["done:1","done:2"]],"selected":["q","t"]}',
  )
  await expect(copies(page)).toHaveCount(0)
})

test('kanban multiple: Shift and a click picks the cards between, Escape lets them go, and the keys move a group', async ({
  page,
}) => {
  const board = picks(page)
  await board.scrollIntoViewIfNeeded()
  await card(board, 'q').click({ modifiers: ['ControlOrMeta'] })
  await card(board, 's').click({ modifiers: ['Shift'] })
  await expect(pickState(page)).toContainText('"selected":["q","r","s"]')
  // Shift and a click picks cards, and selects no text on the page.
  expect(await page.evaluate(() => getSelection()?.toString() ?? '')).toBe('')
  await expect(status(board)).toHaveText('3 cards selected.')
  await cardHandle(board, 'Quebec, selected').focus()
  await page.keyboard.press('Escape')
  await expect(pickState(page)).toContainText('"selected":[]')
  await expect(status(board)).toHaveText('No card selected.')
  await cardHandle(board, 'Romeo').focus()
  await page.keyboard.press('Shift+Space')
  await cardHandle(board, 'Sierra').focus()
  await page.keyboard.press('Shift+Space')
  await expect(pickState(page)).toContainText('"selected":["r","s"]')
  await page.keyboard.press('Space')
  await expect(status(board)).toHaveText('Picked up 2 cards. To do, positions 2 to 3 of 3.')
  await page.keyboard.press('ArrowRight')
  await expect(status(board)).toHaveText('2 cards: Doing, positions 2 to 3 of 3.')
  await expect(cardHandle(board, 'Sierra, selected')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(pickState(page)).toContainText(
    '{"board":["todo:q","doing:t,r,s","done:u"],"move":[["r","s"],["todo:1","todo:2"],["doing:1","doing:2"]],"selected":["r","s"]}',
  )
})

const adds = (page: Page) => section(page).locator('[data-shapeon~="kanban-root"]').nth(5)
const addState = (page: Page) => page.getByTestId('add-state')
const addTrigger = (board: Locator, name: string) =>
  board.getByRole('button', { name: `Add a card to ${name}`, exact: true })
const addField = (board: Locator, name: string) =>
  board.getByRole('textbox', { name: `New card in ${name}`, exact: true })

test('kanban add: a card typed under a lane part of a column, and the field stays for the next', async ({
  page,
}) => {
  const board = adds(page)
  await board.scrollIntoViewIfNeeded()
  await addTrigger(board, 'To do, lane Bob').click()
  const field = addField(board, 'To do, lane Bob')
  await expect(field).toBeFocused()
  await page.keyboard.type('X-ray')
  await page.keyboard.press('Enter')
  await expect(addState(page)).toContainText(
    '{"cards":["ann/todo:Victor","bob/doing:Whiskey","bob/todo:X-ray"],"added":{"text":"X-ray","column":"todo","lane":"bob"}}',
  )
  await expect(
    board.locator(
      '[data-shapeon~="kanban-cell"][data-lane="bob"][data-column="todo"] [data-shapeon~="kanban-card"]',
    ),
  ).toHaveText(['X-ray'])
  await expect(status(board)).toHaveText('Added X-ray to To do, lane Bob.')
  await expect(field).toHaveValue('')
  await expect(field).toBeFocused()
  // Escape closes the form, and gives its button the focus.
  await page.keyboard.press('Escape')
  await expect(field).toHaveCount(0)
  await expect(addTrigger(board, 'To do, lane Bob')).toBeFocused()
})

test('kanban add: a full column takes no card and says why; a card the app turns down keeps its name', async ({
  page,
}) => {
  const board = adds(page)
  await board.scrollIntoViewIfNeeded()
  const full = addTrigger(board, 'Doing, lane Ann: the column is full')
  await expect(full).toHaveAttribute('aria-disabled', 'true')
  await expect(addTrigger(board, 'Doing, lane Bob: the column is full')).toBeVisible()
  // Off but not disabled: it keeps the focus, and Enter on it says why.
  await full.focus()
  await page.keyboard.press('Enter')
  await expect(addField(board, 'Doing, lane Ann')).toHaveCount(0)
  await expect(status(board)).toHaveText('Doing is full: it takes no more cards.')
  await page.getByLabel('Adds fail').check()
  await addTrigger(board, 'Done, lane Ann').click()
  const field = addField(board, 'Done, lane Ann')
  await field.fill('Yankee')
  await page.keyboard.press('Enter')
  // Waiting for the app, the name stays as it was sent.
  await expect(field).toHaveAttribute('readonly', '')
  await expect(board.locator('[data-shapeon~="kanban-add-form"]')).toHaveAttribute(
    'data-pending',
    '',
  )
  await page.getByRole('button', { name: 'Answer adds' }).click()
  await expect(status(board)).toHaveText(
    'The card was not added to Done, lane Ann. Its name is still in the field.',
  )
  await expect(field).toHaveValue('Yankee')
  await expect(field).not.toHaveAttribute('readonly')
  await expect(addState(page)).toContainText('"cards":["ann/todo:Victor","bob/doing:Whiskey"]')
})
