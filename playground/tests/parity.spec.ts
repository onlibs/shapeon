import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

// One today for both pages: on the real clock, midnight in Tashkent, the calendars' zone, can come
// between the two, and today is then another day on the second.
test.use({ today: '2027-01-05T12:00:00+05:00' })

/**
 * Rows from the pretend server are in, and the levels of the cascade select's value at first, then
 * two frames: the engines set some attributes a frame after a render (a tab panel's tabindex).
 */
const settle = async (page: Page) => {
  await expect(page.locator('[data-loading]')).toHaveCount(0)
  // By its native select: a modal open hides the rest of the page from roles.
  await expect(page.locator('select[name="saved"] option')).toHaveText('Namangan / Chust')
  await page.evaluate(
    () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))),
  )
}

/** The DOM of the page without what may differ: ids, the order of attributes, positions. */
const snapshot = async (page: Page) => {
  await settle(page)
  return page.evaluate(() => {
    const ids: string[] = []
    for (const el of document.querySelectorAll('body [id]')) ids.push(el.id)
    const clean = (value: string) =>
      value
        .split(' ')
        .map((word) => (ids.includes(word) ? `#${ids.indexOf(word)}` : word))
        // The id of a popup that is not on the page now.
        .map((word) =>
          word.replace(
            /^(select|combobox|datepicker|dialog|drawer|menu|popover|tooltip|tabs):(:\w+:|[^:]+)/,
            '$1',
          ),
        )
        // The name of a radio group that has none.
        .map((word) => word.replace(/^shapeon-(:r\w+:|_r_\w+_|v-\d+)$/, 'name'))
        // An id made from the framework's own, of an element that is not on the page now.
        .map((word) => word.replace(/^(_r_\w+_|:r\w+:|v-\d+)-/, 'id-'))
        // The id itself, as each framework makes it.
        .map((word) => (/^(_r_\w+_|:r\w+:|v-\d+)$/.test(word) ? 'id' : word))
        .join(' ')
    const lines: string[] = []
    const walk = (node: Node, depth: number) => {
      if (node instanceof Text) {
        const text = node.data.trim()
        if (text) lines.push(`${'  '.repeat(depth)}${text}`)
      }
      if (!(node instanceof Element) || node instanceof HTMLScriptElement) return
      // The engine's hidden announcers for screen readers, one per date picker. React's
      // StrictMode (development only) leaves a second one each, so their number differs.
      if (node.hasAttribute('data-live-announcer')) return
      const attrs = [...node.attributes]
        // `selected`, `checked`: Vue moves the attribute with the choice, React only the property.
        // The form tests cover resets.
        .filter(({ name }) => !['style', 'data-v-app', 'id', 'selected', 'checked'].includes(name))
        // Vue sets this one too; on a <textarea> it means nothing.
        .filter(({ name }) => node.localName !== 'textarea' || name !== 'value')
        .map(({ name, value }) => `${name}="${clean(value)}"`)
        .sort()
      lines.push(`${'  '.repeat(depth)}<${[node.localName, ...attrs].join(' ')}>`)
      for (const child of node.childNodes) walk(child, depth + 1)
    }
    const heading = document.querySelector('h1')
    if (heading) heading.textContent = ''
    // React splits a text at every `{}`.
    document.body.normalize()
    walk(document.body, 0)
    return lines.join('\n')
  })
}

const photoLoaded = async (page: Page) => {
  const photo = page.getByRole('img', { name: 'Good Photo' })
  await photo.scrollIntoViewIfNeeded()
  await expect(photo).toHaveAttribute('data-state', 'loaded')
}

const states: Record<string, (page: Page) => Promise<void>> = {
  'at first': async () => {},
  'list open': async (page) => {
    await page.getByRole('combobox', { name: 'Controlled city' }).click()
    await expect(page.getByRole('option', { name: 'Nukus' })).toBeInViewport()
  },
  'item chosen': async (page) => {
    await page.getByRole('combobox', { name: 'Controlled city' }).click()
    await page.getByRole('option', { name: 'Nukus' }).click()
    await expect(page.getByRole('listbox')).toHaveCount(0)
  },
  // The page scrolls down to the comboboxes: a lazy photo there loads first, in both runs.
  'combobox searching': async (page) => {
    await photoLoaded(page)
    await page.getByRole('combobox', { name: 'Town' }).click()
    await page.keyboard.type('a')
    await expect(page.getByRole('option', { name: 'Samarqand' })).toHaveAttribute(
      'data-highlighted',
      '',
    )
  },
  'combobox chosen': async (page) => {
    await photoLoaded(page)
    const region = page.getByRole('combobox', { name: 'Region' })
    await region.click()
    await page.getByRole('option', { name: 'Namangan' }).click()
    await expect(region).toHaveValue('Namangan')
    await expect(page.getByRole('listbox')).toHaveCount(0)
  },
  'dialog open': async (page) => {
    await page.getByRole('button', { name: 'Delete' }).click()
    await expect(page.getByRole('alertdialog').getByText('Cancel')).toBeFocused()
  },
  'menu open, with a menu in it': async (page) => {
    await page.getByRole('button', { name: 'View' }).click()
    // Placed first: a click on an item of a menu not yet placed scrolls the page to where it
    // waits, above the top, and the menu then opens above its button instead of below.
    await expect(page.getByRole('menuitem', { name: 'Share' })).toBeInViewport()
    await page.getByRole('menuitem', { name: 'Share' }).click()
    await expect(page.getByRole('menuitem', { name: 'Email' })).toBeInViewport()
  },
  'popover open': async (page) => {
    await page.getByRole('button', { name: 'Filters', exact: true }).click()
    await expect(page.getByRole('combobox', { name: 'Popover city' })).toBeFocused()
  },
  'drawer open': async (page) => {
    await page.getByRole('button', { name: 'Order details' }).click()
    await expect(page.getByRole('combobox', { name: 'Drawer city' })).toBeFocused()
  },
  'password shown': async (page) => {
    const section = page.getByRole('region', { name: 'Passwords' })
    await section.getByRole('button', { name: 'Show password' }).first().click()
    await expect(section.getByLabel('Password', { exact: true })).toHaveAttribute('type', 'text')
  },
  'rating chosen': async (page) => {
    const section = page.getByRole('region', { name: 'Ratings' })
    await section.getByRole('radio', { name: '4 stars', exact: true }).first().click()
    await expect(page.getByTestId('ratings-state')).toHaveText('{"service":4}')
  },
  'sortable held with the keys': async (page) => {
    const section = page.getByRole('region', { name: 'Sortables' })
    const fruits = section.getByRole('list', { name: 'Fruits', exact: true })
    await fruits.getByRole('button', { name: 'Move Banana', exact: true }).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await expect(fruits.locator('..').getByRole('status')).toHaveText('Banana: position 3 of 4.')
  },
  'calendar week': async (page) => {
    const section = page.getByRole('region', { name: 'Calendars', exact: true })
    await section.getByRole('button', { name: 'Week', exact: true }).click()
    await expect(section.getByRole('columnheader')).toHaveCount(7)
  },
  'calendar event held with the keys': async (page) => {
    const section = page.getByRole('region', { name: 'Calendars', exact: true })
    await section.getByRole('button', { name: 'Week', exact: true }).click()
    await section.getByRole('button', { name: /^Planning,/ }).focus()
    await page.keyboard.press('Shift+ArrowDown')
    await page.keyboard.press('ArrowRight')
    await expect(section.locator('[data-shapeon~="calendar-status"]')).toHaveText(
      'Planning, Wednesday, January 6, 2027, 09:15 to 10:15',
    )
  },
  'calendar new event named': async (page) => {
    const section = page.getByRole('region', { name: 'Calendars', exact: true })
    await section.getByRole('button', { name: 'Week', exact: true }).click()
    // The plain page stacks the days: here they stand side by side, a minute to a pixel.
    await page.addStyleTag({
      content:
        '[data-shapeon~="calendar-times"] { display: flex } [data-shapeon~="calendar-column"] { flex: 1; block-size: 1440px }',
    })
    const saturday = section.locator('[data-shapeon~="calendar-column"][data-date="2027-01-09"]')
    const before = await saturday.boundingBox()
    if (!before) throw new Error('not on the screen')
    // The mouse reaches only what is on the screen: 11:00 goes near its top.
    await page.evaluate((by) => window.scrollBy(0, by), before.y + 660 - 200)
    const box = await saturday.boundingBox()
    if (!box) throw new Error('not on the screen')
    const x = box.x + box.width / 2
    await page.mouse.move(x, box.y + 664)
    await page.mouse.down()
    await page.mouse.move(x, box.y + 716, { steps: 10 })
    await page.mouse.up()
    await expect(section.getByRole('textbox', { name: 'Name' })).toBeFocused()
  },
  'calendar time asked before it is deleted': async (page) => {
    const section = page.getByRole('region', { name: 'Repeating events' })
    await section.getByRole('button', { name: 'Week', exact: true }).click()
    await section
      .locator('[data-shapeon~="calendar-column"][data-date="2027-01-06"]')
      .getByRole('button', { name: /^Standup,/ })
      .focus()
    await page.keyboard.press('Delete')
    await expect(section.getByRole('button', { name: 'This event' })).toBeFocused()
  },
  'calendar event editor open': async (page) => {
    const section = page.getByRole('region', { name: 'Editing events' })
    await section.getByRole('button', { name: /^Planning,/ }).click()
    await expect(section.getByRole('textbox', { name: 'Name' })).toBeFocused()
  },
  'calendar time zone picker searched': async (page) => {
    const section = page.getByRole('region', { name: 'Time zone picker' })
    await section.locator('[data-shapeon~="calendar-zone-trigger"]').click()
    const field = section.getByRole('combobox', { name: 'Search by city or UTC offset' })
    await expect(field).toBeFocused()
    await page.keyboard.type('utc+5')
    await page.keyboard.press('ArrowDown')
    await expect(section.getByRole('option').nth(1)).toHaveAttribute('aria-selected', 'true')
  },
  'kanban card held with the keys': async (page) => {
    const section = page.getByRole('region', { name: 'Boards', exact: true })
    const board = section.locator('[data-shapeon~="kanban-root"]').first()
    await board.getByRole('button', { name: 'Move card Bravo', exact: true }).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowRight')
    await expect(board.getByRole('status')).toHaveText('Bravo: Doing, position 2 of 2.')
  },
  'kanban lane card held with the keys': async (page) => {
    const section = page.getByRole('region', { name: 'Boards', exact: true })
    const board = section.locator('[data-shapeon~="kanban-root"]').nth(2)
    await board.getByRole('button', { name: 'Move card Mike', exact: true }).focus()
    await page.keyboard.press('Space')
    await page.keyboard.press('ArrowDown')
    await expect(board.getByRole('status')).toHaveText('Mike: To do, lane Bob, position 1 of 2.')
  },
  'toggles pressed': async (page) => {
    const section = page.getByRole('region', { name: 'Toggles' })
    await section.getByRole('button', { name: 'Italic', exact: true }).click()
    await expect(page.getByTestId('toggles-state')).toHaveText(
      '{"align":"center","format":["bold","italic"]}',
    )
  },
  'second step': async (page) => {
    const section = page.getByRole('region', { name: 'Steps' })
    await section.getByRole('button', { name: 'Next', exact: true }).click()
    await expect(page.getByTestId('checkout-step')).toHaveText('1')
  },
  // Round the end, onto the copies and back: the slides in view are those of the page.
  'carousel round the end': async (page) => {
    const region = page
      .getByRole('region', { name: 'Carousels' })
      .getByRole('region', { name: 'Infinite', exact: true })
    const next = region.getByRole('button', { name: 'Next slide' })
    for (const shown of [2, 4, 1]) {
      await next.click()
      await expect(
        region.getByRole('button', { name: `Go to slide ${shown + 1}` }),
      ).toHaveAttribute('aria-current', 'true')
      await expect
        .poll(() =>
          region.locator('[data-shapeon~="carousel-item-group"]').evaluate(
            (row) =>
              new Promise<boolean>((done) => {
                const from = row.scrollLeft
                setTimeout(
                  () =>
                    done(
                      row.scrollLeft === from && getComputedStyle(row).scrollSnapType !== 'none',
                    ),
                  150,
                )
              }),
          ),
        )
        .toBe(true)
    }
  },
  'tooltip open': async (page) => {
    await page.getByRole('button', { name: 'Keep' }).hover()
    await expect(page.getByRole('tooltip')).toBeInViewport()
  },
  'question open': async (page) => {
    await page.getByRole('button', { name: 'Erase' }).click()
    await expect(page.getByRole('button', { name: 'Keep it' })).toBeFocused()
  },
  'toasts and an alert': async (page) => {
    await page.getByRole('button', { name: 'Toast problem' }).click()
    await page.getByRole('button', { name: 'Toast hook' }).click()
    await page.getByRole('button', { name: 'Toggle alert' }).click()
    await expect(page.getByRole('button', { name: 'Retry' })).toBeVisible()
  },
  'other tab, page, photo and progress': async (page) => {
    await page.getByRole('tab', { name: 'Fourth' }).first().click()
    await page.getByRole('tab', { name: 'right' }).click()
    await page.getByRole('button', { name: 'Next page' }).first().click()
    await page.getByRole('button', { name: 'Right photo' }).click()
    await page.getByRole('button', { name: 'Send file' }).click()
    await expect(page.getByRole('img', { name: 'Ali' })).toHaveAttribute('data-state', 'loaded')
  },
  'no tab, pages off': async (page) => {
    await page.getByRole('button', { name: 'No step' }).click()
    await page.getByRole('button', { name: 'Toggle pages' }).click()
    await page.getByRole('button', { name: 'No photo' }).click()
  },
  'invalid form': async (page) => {
    const form = page.getByRole('region', { name: 'Form' })
    await form.getByRole('combobox', { name: 'Language' }).click()
    await page.getByRole('option', { name: 'English' }).click()
    await form.getByRole('button', { name: 'Send' }).click()
    await expect(page.getByText('Enter a valid email')).toBeVisible()
  },
}

for (const [name, act] of Object.entries(states)) {
  test(`React and Vue make the same DOM: ${name}`, async ({ page, baseURL }, { project }) => {
    test.skip(project.name !== 'react-chromium', 'Compares both frameworks in one run.')
    await act(page)
    const react = await snapshot(page)
    await page.goto((baseURL ?? '').replace('react.html', 'vue.html'))
    await act(page)
    expect(await snapshot(page)).toBe(react)
  })
}
