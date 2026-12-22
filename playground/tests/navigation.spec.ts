import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const list = (page: Page, name: string) => page.getByRole('tablist', { name, exact: true })
const pages = (page: Page, name: string) => page.getByRole('navigation', { name, exact: true })
const button = (page: Page, name: string) => page.getByRole('button', { name, exact: true })

test('tabs: the arrows open them, past one that is off', async ({ page }) => {
  const tabs = list(page, 'Steps')
  const tab = (name: string) => tabs.getByRole('tab', { name })
  const root = tabs.locator('..')
  const panel = root.getByRole('tabpanel')
  await expect(tab('First')).toHaveAttribute('aria-selected', 'true')
  await expect(panel).toHaveText('First panel')
  await expect(panel).toHaveAttribute(
    'aria-labelledby',
    (await tab('First').getAttribute('id')) ?? '',
  )
  await expect(tab('First')).toHaveAttribute(
    'aria-controls',
    (await panel.getAttribute('id')) ?? '',
  )
  await expect(page.getByTestId('step')).toHaveText('{}')

  await tab('First').focus()
  await page.keyboard.press('ArrowRight')
  await expect(tab('Second')).toBeFocused()
  await expect(panel).toHaveText('Second panel')
  // Numbers come back as numbers.
  await expect(page.getByTestId('step')).toHaveText('{"step":2}')
  await page.keyboard.press('ArrowRight')
  await expect(tab('Fourth')).toBeFocused()
  await page.keyboard.press('ArrowRight')
  await expect(tab('First')).toBeFocused()
  await page.keyboard.press('End')
  await expect(panel).toHaveText('Fourth panel')
  await page.keyboard.press('Home')
  await expect(panel).toHaveText('First panel')
  // One stop for the Tab key, then the panel.
  await expect(tabs.locator('[tabindex="0"]')).toHaveCount(1)
  await page.keyboard.press(test.info().project.name.includes('webkit') ? 'Alt+Tab' : 'Tab')
  await expect(panel).toBeFocused()

  await expect(tab('Third')).toBeDisabled()
  await tab('Third').click({ force: true })
  await expect(panel).toHaveText('First panel')
})

test('tabs: the app decides, also that none is open', async ({ page }) => {
  const tabs = list(page, 'Same step')
  const panel = tabs.locator('..').getByRole('tabpanel')
  await expect(panel).toHaveText('3')
  await list(page, 'Steps').getByRole('tab', { name: 'Fourth' }).click()
  await expect(panel).toHaveText('1')
  await tabs.getByRole('tab', { name: 'Second' }).click()
  await expect(page.getByTestId('step')).toHaveText('{"step":2}')
  await expect(panel).toHaveText('0')
  await button(page, 'No step').click()
  await expect(panel).toHaveCount(0)
  await expect(tabs.getByRole('tab', { selected: true })).toHaveCount(0)
  // The keyboard still reaches them.
  await expect(tabs.getByRole('tab', { name: 'First' })).toHaveAttribute('tabindex', '0')
  await tabs.getByRole('tab', { name: 'First' }).click()
  await expect(panel).toHaveText('3')
})

test('tabs: when the open one goes away, the first one opens', async ({ page }) => {
  const tabs = list(page, 'Steps')
  const panel = tabs.locator('..').getByRole('tabpanel')
  await tabs.getByRole('tab', { name: 'Second' }).click()
  await expect(panel).toHaveText('Second panel')
  await button(page, 'Drop step').click()
  await expect(panel).toHaveText('First panel')
  await tabs.getByRole('tab', { name: 'Fourth' }).click()
  await expect(panel).toHaveText('Fourth panel')
})

test('tabs: opened by hand, upright, and what is typed stays', async ({ page }) => {
  const tabs = list(page, 'Editor')
  const tab = (name: string) => tabs.getByRole('tab', { name })
  const text = page.getByRole('textbox', { name: 'Words in a panel' })
  await text.fill('abc')
  await tab('Words').focus()
  await page.keyboard.press('ArrowDown')
  await expect(tab('Look')).toBeFocused()
  await expect(text).toBeVisible()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Colors')).toBeVisible()
  await expect(text).toBeHidden()
  await page.keyboard.press('ArrowUp')
  await expect(tab('Words')).toBeFocused()
  await page.keyboard.press('Space')
  await expect(page.getByText('Colors')).toHaveCount(0)
  await expect(text).toHaveValue('abc')
})

test('tabs by hand: none at first', async ({ page }) => {
  const tabs = list(page, 'Hook tabs')
  const panel = tabs.locator('..').getByRole('tabpanel')
  await expect(panel).toHaveCount(0)
  await tabs.getByRole('tab', { name: 'right' }).click()
  await expect(panel).toHaveText('Panel on the right')
})

test('accordion: headings, the arrows, and one open at a time', async ({ page }) => {
  const trigger = (name: string) => page.getByRole('button', { name, exact: true })
  const answers = page.getByTestId('answers')
  const list = trigger('Delivery').locator('xpath=ancestor::*[@data-shapeon="accordion-root"]')
  const open = list.locator('[data-shapeon~="accordion-content"]:not([hidden])')
  await expect(page.getByRole('heading', { level: 3, name: 'Delivery' })).toBeVisible()
  await expect(trigger('Delivery')).toHaveAttribute('aria-expanded', 'false')
  await expect(trigger('Delivery')).not.toHaveAttribute('aria-controls')
  await expect(open).toHaveCount(0)

  await trigger('Delivery').click()
  await expect(open).toHaveText('Two days')
  await expect(trigger('Delivery')).toHaveAttribute('aria-expanded', 'true')
  await expect(trigger('Delivery')).toHaveAttribute(
    'aria-controls',
    (await open.getAttribute('id')) ?? '',
  )
  // Numbers come back as numbers.
  await expect(answers).toHaveText('[1]')

  // The arrows move the focus and skip the one that is off; Enter and Space open and close.
  await trigger('Delivery').focus()
  await page.keyboard.press('ArrowDown')
  await expect(trigger('Payment')).toBeFocused()
  await page.keyboard.press('ArrowDown')
  await expect(trigger('Return')).toBeFocused()
  await expect(trigger('Gone')).toBeDisabled()
  await page.keyboard.press('Home')
  await expect(trigger('Delivery')).toBeFocused()
  await page.keyboard.press('End')
  await expect(trigger('Return')).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(answers).toHaveText('[3]')
  await expect(open).toHaveText('Fourteen days')
  await page.keyboard.press('Space')
  await expect(answers).toHaveText('[]')
  await expect(trigger('Return')).toHaveAttribute('aria-expanded', 'false')
})

test('accordion: several open, what is typed stays, and one that stays open', async ({ page }) => {
  const trigger = (name: string) => page.getByRole('button', { name, exact: true })
  const words = page.getByRole('textbox', { name: 'Words in words' })
  await words.fill('kept')
  await trigger('Part look').click()
  await expect(trigger('Part words')).toHaveAttribute('aria-expanded', 'true')
  await expect(trigger('Part look')).toHaveAttribute('aria-expanded', 'true')
  await trigger('Part words').click()
  await expect(words).toBeHidden()
  await trigger('Part words').click()
  await expect(words).toHaveValue('kept')

  await expect(trigger('Hook x')).toHaveAttribute('aria-disabled', 'true')
  // It says that it cannot be pressed, so a press is a key here: a click waits for it to be on.
  await trigger('Hook x').press('Enter')
  await expect(page.getByText('Open x')).toBeVisible()
  await trigger('Hook y').click()
  await expect(page.getByText('Open y')).toBeVisible()
  await expect(page.getByText('Open x')).toHaveCount(0)
  await expect(trigger('Hook x')).not.toHaveAttribute('aria-disabled')
  await expect(trigger('Hook y')).toHaveAttribute('aria-disabled', 'true')
})

test('avatar: the picture, or the initials', async ({ page }) => {
  const avatar = (name: string) => page.getByRole('img', { name, exact: true })
  const root = (name: string) => avatar(name).locator('..')
  // A lazy picture loads only near the screen.
  await avatar('Good Photo').scrollIntoViewIfNeeded()
  await expect(avatar('Good Photo')).toHaveAttribute('data-state', 'loaded')
  await expect(avatar('Good Photo')).toHaveAttribute('loading', 'lazy')
  // Without a size of its own it looks broken to the browser, and is not.
  await expect(avatar('Drawn Photo')).toHaveAttribute('data-state', 'loaded')
  await expect(avatar('Çiğdem')).toHaveText('Ç')
  await expect(avatar('hook')).toHaveText('H')
  await expect(avatar('hook')).toHaveAttribute('data-state', 'error')
  // Its name is written next to it, or it has none: nothing to say.
  await expect(page.getByText('?', { exact: true }).locator('..')).toHaveAttribute(
    'aria-hidden',
    'true',
  )
  await expect(page.getByRole('img', { name: 'Nobody' })).toHaveCount(0)

  const ali = avatar('Ali oʻgʻli Valiyev')
  await expect(ali).toHaveText('AV')
  await button(page, 'Right photo').click()
  await expect(root('Ali oʻgʻli Valiyev').locator('img')).toHaveAttribute('data-state', 'loaded')
  await expect(page.getByText('AV', { exact: true })).toHaveCount(0)
  await button(page, 'No photo').click()
  await expect(ali).toHaveText('AV')
})

test('pagination: the number of buttons stays, and so does the focus', async ({ page }) => {
  const nav = pages(page, 'Pagination')
  const current = nav.locator('[aria-current=page]')
  const texts = () => nav.locator(':scope > *').allTextContents()
  expect(await texts()).toEqual(['‹', '1', '2', '3', '4', '5', '…', '20', '›'])
  await expect(current).toHaveText('1')
  await nav.getByRole('button', { name: 'Page 5', exact: true }).click()
  await expect(current).toHaveText('5')
  expect(await texts()).toEqual(['‹', '1', '…', '4', '5', '6', '…', '20', '›'])
  await expect(page.getByTestId('page')).toHaveText('5')

  await nav.getByRole('button', { name: 'Page 20' }).click()
  expect(await texts()).toEqual(['‹', '1', '…', '16', '17', '18', '19', '20', '›'])
  const previous = nav.getByRole('button', { name: 'Previous page' })
  const next = nav.getByRole('button', { name: 'Next page' })
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await previous.click()
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(current).toHaveText('20')
  // The last page is here, and the keyboard is not thrown to the top of the page.
  await expect(next).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(current).toHaveText('20')

  await button(page, 'Toggle pages').click()
  // Playwright waits for a button that says it is off: the click goes there anyway.
  await previous.click({ force: true })
  await nav.getByRole('button', { name: 'Page 1', exact: true }).click({ force: true })
  await expect(current).toHaveText('20')
  await button(page, 'Toggle pages').click()
  await previous.click()
  await expect(current).toHaveText('19')
})

test('pagination: links for search engines', async ({ page }) => {
  const nav = pages(page, 'Linked pages')
  const link = (name: string) => nav.getByRole('link', { name })
  await expect(link('Page 2')).toHaveAttribute('href', '?page=2#2')
  await expect(link('Page 2')).toHaveAttribute('data-router', '')
  await expect(link('Page 2')).not.toHaveAttribute('type', /.*/)
  await expect(link('Next page')).toHaveAttribute('rel', 'next')
  await expect(link('Previous page')).not.toHaveAttribute('href', /.*/)
  await expect(link('Previous page')).toHaveAttribute('aria-disabled', 'true')
  await link('Next page').click()
  await expect(link('Page 2')).toHaveAttribute('aria-current', 'page')
  await expect(link('Previous page')).toHaveAttribute('href', '?page=1#1')
})

test('pagination: parts and the hook', async ({ page }) => {
  const nav = pages(page, 'Drawn pages')
  const texts = () => nav.locator(':scope > *').allTextContents()
  const trimmed = async () => (await texts()).map((text) => text.trim())
  expect(await trimmed()).toEqual(['№ 1', 'ellipsis-start', '№ 5', 'ellipsis-end', '№ 9', '←', '→'])
  await nav.getByRole('button', { name: 'Next page' }).click()
  await expect(nav.locator('[aria-current=page]')).toHaveText('№ 6')
  // A page that is not there becomes the last one.
  const hook = pages(page, 'Hook pages')
  await expect(hook.locator('[aria-current=page]')).toHaveText('3')
  await hook.getByRole('button', { name: 'Page 1' }).click()
  await expect(hook.locator('[aria-current=page]')).toHaveText('1')
})

test('breadcrumbs: the way to the page, which is last and not read twice', async ({ page }) => {
  await expect(pages(page, 'Breadcrumb')).toMatchAriaSnapshot(`
    - navigation "Breadcrumb":
      - list:
        - listitem:
          - link "Home"
        - listitem: Shop
        - listitem:
          - link "Phones"
  `)
  const trail = pages(page, 'Breadcrumb')
  await expect(trail.getByRole('link', { name: 'Phones' })).toHaveAttribute('aria-current', 'page')
  await expect(trail.getByRole('link', { name: 'Home' })).toHaveAttribute('data-router', '')
  await expect(trail.getByRole('link', { name: 'Home' })).not.toHaveAttribute('aria-current')
  await expect(trail.getByText('/')).toHaveCount(2)
  await expect(pages(page, 'Drawn path')).toMatchAriaSnapshot(`
    - navigation "Drawn path":
      - list:
        - listitem:
          - link "Start"
        - listitem: Settings
  `)
  await expect(pages(page, 'Drawn path').getByText('Settings')).toHaveAttribute(
    'aria-current',
    'page',
  )
})

test('progress: says how much is done, and when that is not known', async ({ page }) => {
  const upload = page.getByRole('progressbar', { name: 'Upload', exact: true })
  const range = upload.locator('[data-shapeon~="progress-range"]')
  const track = upload.locator('[data-shapeon~="progress-track"]')
  const width = async (part: typeof range) => (await part.boundingBox())?.width ?? 0
  await expect(upload).toHaveAttribute('aria-valuenow', '1')
  await expect(upload).toHaveAttribute('aria-valuetext', '1 of 4 files')
  await expect(upload).toHaveAttribute('data-state', 'loading')
  await expect.poll(() => width(range)).toBeCloseTo((await width(track)) / 4, 0)
  for (let i = 0; i < 5; i++) await button(page, 'Send file').click()
  await expect(upload).toHaveAttribute('aria-valuenow', '4')
  await expect(upload).toHaveAttribute('data-state', 'complete')
  await expect(upload).toContainText('4 of 4 files')
  await expect.poll(() => width(range)).toBeCloseTo(await width(track), 0)
  await expect(page.getByRole('progressbar', { name: 'Drawn upload' })).toHaveText('4 / 4')
  await button(page, 'Start over').click()
  await expect(upload).toHaveAttribute('aria-valuenow', '0')
  await expect.poll(() => width(range)).toBe(0)

  const loading = page.getByRole('progressbar', { name: 'Loading' })
  await expect(loading).toHaveAttribute('data-state', 'indeterminate')
  await expect(loading).not.toHaveAttribute('aria-valuenow')
  await expect(loading).not.toHaveAttribute('aria-labelledby')
  await expect(loading).toHaveText('')
  await expect(page.getByRole('progressbar', { name: 'Hook progress' })).toHaveAttribute(
    'aria-valuenow',
    '25',
  )
})
