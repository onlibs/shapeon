import type { Locator, Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Choices' })
const sent = (page: Page) => page.getByTestId('choices')
const send = (page: Page) => section(page).getByRole('button', { name: 'Send' }).click()

const first =
  '[["terms","on"],["news","7"],["locked","on"],["alerts","on"],["plan","2"],["tier","1"],["note","One"],["days","2"]]'

test('the values go with the form, and a reset brings the first ones back', async ({ page }) => {
  const form = section(page)
  const terms = form.getByRole('checkbox', { name: 'I agree' })
  await expect(terms).toHaveAccessibleDescription('Read them first.')
  // The hidden input has the place of its label: the browser points at it, and touch finds it.
  for (const input of [terms, form.getByRole('radio', { name: 'English' })]) {
    const label = await input.locator('xpath=ancestor::label').boundingBox()
    expect(await input.boundingBox()).toEqual(label)
  }
  // Required and off: the browser blocks the form and shows why.
  await send(page)
  await expect(terms).toBeFocused()
  await expect(sent(page)).toHaveText('')
  await form.getByText('I agree', { exact: true }).click()
  await expect(terms).toBeChecked()
  // A group without a name sends nothing, also when something is chosen.
  await form.getByText('English', { exact: true }).click()
  await expect(form.getByRole('radio', { name: 'English' })).toBeChecked()
  await send(page)
  await expect(sent(page)).toHaveText(first)

  await form.getByText('News', { exact: true }).click()
  await form.getByText('Alerts', { exact: true }).click()
  await form.getByText('Free, $0', { exact: true }).click()
  await form.getByLabel('Note').fill('Two')
  await send(page)
  await expect(sent(page)).toHaveText(
    '[["terms","on"],["locked","on"],["plan","1"],["tier","1"],["note","Two"],["days","2"]]',
  )

  await form.getByRole('button', { name: 'Reset' }).click()
  await expect(terms).not.toBeChecked()
  await expect(form.getByRole('checkbox', { name: 'News' })).toBeChecked()
  await expect(form.getByRole('switch', { name: 'Alerts' })).toBeChecked()
  await expect(form.getByRole('radio', { name: 'English' })).not.toBeChecked()
  await expect(form.getByRole('radio', { name: 'Team, $20', exact: true })).toBeChecked()
  // What is drawn follows the native control.
  await expect(form.locator('[data-shapeon="checkbox-root"]').first()).toHaveAttribute(
    'data-state',
    'unchecked',
  )
  await form.getByText('I agree', { exact: true }).click()
  await send(page)
  await expect(sent(page)).toHaveText(first)
})

test('works with the keyboard', async ({ page }) => {
  const form = section(page)
  const group = form.getByRole('radiogroup', { name: 'Plan' })
  const radio = (name: string) => group.getByRole('radio', { name, exact: true })
  await expect(group).toHaveAccessibleDescription('You can change it later.')
  await radio('Team, $20').focus()
  // The disabled item is skipped.
  await page.keyboard.press('ArrowDown')
  await expect(radio('Big Team, $50')).toBeChecked()
  await expect(radio('Big Team, $50')).toBeFocused()
  await expect(page.getByTestId('chosen')).toContainText('"price":50')

  const alerts = form.getByRole('switch', { name: 'Alerts' })
  await alerts.focus()
  await page.keyboard.press('Space')
  await expect(alerts).not.toBeChecked()
  const control = form.locator('[data-shapeon="switch-control"]').first()
  await expect(control).toHaveAttribute('data-focus-visible', '')
  await alerts.blur()
  // Focus handlers are called for the native input.
  await expect(page.getByTestId('chosen')).toContainText('"blurs":1')
})

test('read only controls keep their value, can have focus and are sent', async ({ page }) => {
  const form = section(page)
  const locked = form.getByRole('checkbox', { name: 'Locked' })
  await form.getByText('Locked', { exact: true }).click()
  await locked.focus()
  await page.keyboard.press('Space')
  await expect(locked).toBeChecked()
  await expect(locked).toHaveAttribute('aria-readonly', 'true')

  const tier = form.getByRole('radiogroup', { name: 'Fixed tier' })
  const free = tier.getByRole('radio', { name: 'Free' })
  await expect(tier).toHaveAttribute('aria-readonly', 'true')
  await tier.getByText('Big Team', { exact: true }).click()
  await expect(free).toBeChecked()
  await free.focus()
  await expect(free).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await page.waitForTimeout(50)
  await expect(free).toBeChecked()
  await form.getByText('I agree', { exact: true }).click()
  await send(page)
  await expect(sent(page)).toHaveText(first)
})

test('a click that the app refuses changes nothing', async ({ page }) => {
  const form = section(page)
  const refused = form.getByRole('checkbox', { name: 'Refused' })
  for (const times of [100, 200]) {
    await form.getByText('Refused').click()
    await expect(page.getByTestId('chosen')).toContainText(`"blurs":${times}`)
    await expect(refused).not.toBeChecked()
  }
})

test('some, all, none', async ({ page }) => {
  const form = section(page)
  const all = form.getByRole('checkbox', { name: 'All tasks' })
  const mixed = () => all.evaluate((el: HTMLInputElement) => el.indeterminate)
  await expect.poll(mixed).toBe(true)
  await form.getByText('Read', { exact: true }).click()
  await form.getByText('Test', { exact: true }).click()
  await expect(all).toBeChecked()
  expect(await mixed()).toBe(false)
  await form.getByText('Read', { exact: true }).click()
  await expect.poll(mixed).toBe(true)
  await all.press('Space')
  await expect(all).toBeChecked()
  await expect(form.getByRole('checkbox', { name: 'Read' })).toBeChecked()
  await all.press('Space')
  await expect(form.getByRole('checkbox', { name: 'Write' })).not.toBeChecked()
})

test('a controlled group can be cleared', async ({ page }) => {
  const form = section(page)
  const group = form.getByRole('radiogroup', { name: 'Site language' })
  for (const name of ['English', 'Русский']) {
    await group.getByText(name).click()
    await expect(group.getByRole('radio', { name })).toBeChecked()
    await form.getByRole('button', { name: 'Clear language' }).click()
    await expect(group.getByRole('radio', { name })).not.toBeChecked()
    await expect(page.getByTestId('chosen')).toContainText('"lang":null')
  }
  // A click on the name of the group goes to its radio, as in a Field.
  await form.getByText('Site language').click()
  await expect(group.getByRole('radio').first()).toBeFocused()
})

test('a disabled fieldset disables everything in it', async ({ page }) => {
  const form = section(page)
  await form.getByRole('button', { name: 'Toggle fieldset' }).click()
  await expect(form.getByRole('checkbox', { name: 'News' })).toBeDisabled()
  for (const part of ['checkbox-root', 'switch-root', 'radio-group-item'])
    await expect(form.locator(`[data-shapeon="${part}"]`).first()).toHaveAttribute(
      'data-disabled',
      '',
    )
  await form.getByText('News', { exact: true }).click({ force: true })
  await form.getByRole('button', { name: 'Toggle fieldset' }).click()
  await expect(form.getByRole('checkbox', { name: 'News' })).toBeChecked()
  await expect(form.locator('[data-shapeon="checkbox-root"]').first()).not.toHaveAttribute(
    'data-disabled',
  )
})

test('a text area grows with its text, up to its max-height', async ({ page }) => {
  const note = section(page).getByLabel('Note')
  const height = () => note.evaluate((el) => el.getBoundingClientRect().height)
  await page.waitForTimeout(100)
  const start = await height()
  await note.fill('1\n2\n3\n4')
  await expect.poll(height).toBeGreaterThan(start + 20)
  await note.fill(Array.from({ length: 40 }, (_, i) => i).join('\n'))
  await expect.poll(height).toBe(160)
  await note.fill('1')
  await expect.poll(height).toBe(start)
})

test('a text area that grows with its text can be dragged by its corner, without a jump', async ({
  page,
}) => {
  const note = section(page).getByLabel('Note')
  const height = () => note.evaluate((el) => Math.round(el.getBoundingClientRect().height))
  // A corner to drag, as the kit has it.
  await note.evaluate((el) => {
    el.style.resize = 'vertical'
  })
  await page.waitForTimeout(100)
  const start = await height()
  // Every height that is laid out, so drawn, while the corner is dragged.
  const drawn = () =>
    note.evaluate((el) => {
      const seen: number[] = []
      new ResizeObserver(() => seen.push(Math.round(el.getBoundingClientRect().height))).observe(el)
      ;(el as unknown as { seen: number[] }).seen = seen
    })
  const seen = () => note.evaluate((el) => (el as unknown as { seen: number[] }).seen)
  const drag = async (by: number, area: Locator = note) => {
    // In the middle of the screen: room to drag both ways, and the mouse reaches it.
    await area.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    const box = await area.boundingBox()
    if (!box) throw new Error('The text area is not on the screen.')
    const x = box.x + box.width - 3
    const y = box.y + box.height - 3
    await page.mouse.move(x, y)
    await page.mouse.down()
    for (let step = 1; step <= 10; step++) {
      await page.mouse.move(x, y + (step * by) / 10)
      await page.waitForTimeout(32)
    }
    await page.mouse.up()
  }

  // A plain text area first, with none of our code: where the browser's own corner does not follow
  // a drag of the test's mouse, there is nothing to check.
  await page.evaluate(() => {
    const plain = document.createElement('textarea')
    plain.id = 'plain-corner'
    plain.setAttribute('aria-label', 'Plain')
    // Fixed near the top: room under it for the drag, whatever the page scrolls to.
    plain.style.cssText =
      'position:fixed;top:100px;left:100px;z-index:9999;box-sizing:border-box;width:200px;height:60px;resize:vertical'
    document.body.append(plain)
  })
  const plain = page.locator('#plain-corner')
  await drag(40, plain)
  const followed = await plain.evaluate((el) => {
    const height = Math.round(el.getBoundingClientRect().height)
    // The corner of WebKit is as big as a scroll bar is thick.
    const box = document.body.appendChild(document.createElement('div'))
    box.style.cssText = 'overflow:scroll;width:50px;height:50px'
    const bar = box.offsetWidth - box.clientWidth
    box.remove()
    el.remove()
    return { height, bar }
  })
  if (followed.height === 60)
    console.log(
      `${test.info().project.name}: a plain text area's corner did not follow the mouse (60 → ${followed.height}); scroll bars are ${followed.bar}px thick here.`,
    )
  test.skip(followed.height === 60, "The browser's own corner does not follow the test's mouse.")
  expect(followed.height).toBeGreaterThan(80)

  // Down: it follows the pointer, never back to the height of its text.
  await drawn()
  await drag(60)
  const dragged = await height()
  expect(dragged).toBeGreaterThan(start + 40)
  const down = await seen()
  expect(down.every((value, index) => index === 0 || value >= (down[index - 1] ?? 0))).toBe(true)
  await page.waitForTimeout(300)
  expect(await height()).toBe(dragged)

  // More text grows it past that height, and less goes back to it.
  await note.fill(Array.from({ length: 40 }, (_, i) => i).join('\n'))
  await expect.poll(height).toBe(160)
  await note.fill('1')
  await expect.poll(height).toBe(dragged)

  // Up: no lower than its text, and it stays there.
  await drawn()
  await drag(-200)
  expect(Math.min(...(await seen()))).toBeGreaterThanOrEqual(start)
  await page.waitForTimeout(300)
  expect(await height()).toBe(start)
})

test('works without components', async ({ page }) => {
  const form = section(page)
  await form.getByText('By hand: on').click()
  await expect(form.getByRole('checkbox', { name: 'By hand: off' })).not.toBeChecked()
})

test("a field's label moves the focus into its group", async ({ page }) => {
  const form = section(page)
  // To the chosen item of a radio group, and to the first box of a checkbox group.
  await form.getByText('Plan', { exact: true }).click()
  await expect(form.getByRole('radio', { name: 'Team, $20', exact: true })).toBeFocused()
  await expect(form.getByRole('radio', { name: 'Team, $20', exact: true })).toBeChecked()
  await form.getByText('Days', { exact: true }).click()
  await expect(form.getByRole('checkbox', { name: 'Mon' })).toBeFocused()
  await expect(form.getByRole('checkbox', { name: 'Mon' })).not.toBeChecked()
})

test('a checkbox group: one name, many values, and a reset goes back', async ({ page }) => {
  const form = section(page)
  const group = form.getByRole('group', { name: 'Days' })
  const day = (name: string) => group.getByRole('checkbox', { name })
  await expect(group).toHaveAccessibleDescription('Pick any.')
  await expect(group).toHaveAttribute('data-orientation', 'horizontal')
  await expect(day('Tue')).toBeChecked()
  await expect(day('Wed')).toBeDisabled()
  await group.getByText('Thu', { exact: true }).click()
  await day('Mon').focus()
  await page.keyboard.press('Space')
  // Numbers stay numbers, in the order of the items.
  await expect(page.getByTestId('groups')).toContainText('"picked":[1,2,4]')
  await form.getByText('I agree', { exact: true }).click()
  await send(page)
  await expect(sent(page)).toContainText('["days","1"],["days","2"],["days","4"]')
  // Two boxes change at once, and neither change is lost.
  await form.getByRole('button', { name: 'Reset' }).click()
  await expect(group.getByRole('checkbox', { checked: true })).toHaveCount(1)
  await expect(day('Tue')).toBeChecked()
  await expect(page.getByTestId('groups')).toContainText('"picked":[2]')
})

test('a checkbox group in parts, with one box for all', async ({ page }) => {
  const group = section(page).getByRole('group', { name: 'Chores' })
  const all = group.getByRole('checkbox', { name: 'All chores' })
  const mixed = () => all.evaluate((el: HTMLInputElement) => el.indeterminate)
  await group.getByText('Clean', { exact: true }).click()
  await expect.poll(mixed).toBe(true)
  await expect(page.getByTestId('groups')).toContainText('"chosen":["Clean"]')
  await all.press('Space')
  // The box for all stands in the group, but is not one of its values.
  await expect(page.getByTestId('groups')).toContainText('"chosen":["Cook","Clean","Shop"]')
  await expect(group.getByRole('checkbox', { checked: true })).toHaveCount(4)
  await all.press('Space')
  await expect(page.getByTestId('groups')).toContainText('"chosen":[]')
})
