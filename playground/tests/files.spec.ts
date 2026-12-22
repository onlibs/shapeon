import type { Page } from '@playwright/test'
import { expect, test } from './fixtures'

const section = (page: Page) => page.getByRole('region', { name: 'Files' })
const state = (page: Page) => page.getByTestId('files-state')
const sent = (page: Page) => page.getByTestId('files')
const input = (page: Page, index: number) => section(page).locator('input[type="file"]').nth(index)
const dropzone = (page: Page, index: number) =>
  section(page).locator('[data-shapeon~="file-upload-dropzone"]').nth(index)
const file = (name: string, size: number, mimeType: string) => ({
  name,
  mimeType,
  buffer: Buffer.alloc(size, 1),
})

test('picked files go with the form; limits reject with a reason; a refused pick is undone', async ({
  page,
}) => {
  // Required and empty: the browser stops the form.
  await section(page).getByRole('button', { name: 'Send' }).click()
  await expect(sent(page)).toHaveText('')

  await input(page, 0).setInputFiles([file('cat.png', 2000, 'image/png')])
  await expect(state(page)).toContainText('"photo":["cat.png"]')
  await expect(section(page).getByText('cat.png', { exact: true })).toBeVisible()
  await expect(section(page).getByText('2 kB', { exact: true })).toBeVisible()
  // Too large: kept out, with the reason; the taken file stays.
  await input(page, 0).setInputFiles([file('big.png', 2_000_000, 'image/png')])
  const reason = section(page).getByText('big.png: Larger than 1 MB.')
  await expect(reason).toBeVisible()
  await expect(state(page)).toContainText('"photo":["cat.png"]')
  // The same file again: the reason is drawn anew, so screen readers say it again.
  const told = await reason.elementHandle()
  await input(page, 0).setInputFiles([file('big.png', 2_000_000, 'image/png')])
  await expect.poll(() => told?.evaluate((el) => el.isConnected)).toBe(false)
  await expect(reason).toBeVisible()

  // Several, with one of a kind that is not taken.
  await input(page, 1).setInputFiles([
    file('a.pdf', 10, 'application/pdf'),
    file('b.exe', 10, 'application/octet-stream'),
    file('c.txt', 10, 'text/plain'),
  ])
  await expect(section(page).getByText('b.exe: This kind of file is not taken.')).toBeVisible()

  // The app refuses: nothing taken, and the input holds no file for the form.
  await input(page, 2).setInputFiles([file('secret.txt', 10, 'text/plain')])
  await expect(state(page)).toContainText('"notes":[]')
  await expect
    .poll(() => input(page, 2).evaluate((el: HTMLInputElement) => el.files?.length))
    .toBe(0)

  // The picker empties the input before it opens; closed without a pick, the file comes back.
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    section(page).getByRole('button', { name: 'Choose a file' }).first().click(),
  ])
  // As the engine does on the click (Firefox under test skips it).
  await input(page, 0).evaluate((el: HTMLInputElement) => {
    el.value = ''
  })
  await chooser.element().dispatchEvent('cancel')
  await expect
    .poll(() => input(page, 0).evaluate((el: HTMLInputElement) => el.files?.length))
    .toBe(1)

  await section(page).getByRole('button', { name: 'Send' }).click()
  // An empty file input still sends an empty part, as HTML does.
  await expect(sent(page)).toHaveText(
    '[["photo","cat.png:2000"],["docs","a.pdf:10"],["docs","c.txt:10"],["notes",":0"]]',
  )

  await section(page).getByRole('button', { name: 'Remove cat.png' }).click()
  await expect(state(page)).toContainText('"photo":[]')
  await section(page).getByRole('button', { name: 'Reset' }).click()
  await expect(section(page).locator('[data-shapeon~="file-upload-item"]')).toHaveCount(0)
})

test('a controlled upload takes the good files of a pick that has a bad one too', async ({
  page,
}) => {
  // Notes: controlled, two files at most, 100 bytes each.
  await input(page, 2).setInputFiles([file('n0.txt', 5, 'text/plain')])
  await expect(state(page)).toContainText('"notes":["n0.txt"]')
  await input(page, 2).setInputFiles([
    file('n1.txt', 5, 'text/plain'),
    file('big.txt', 500, 'text/plain'),
  ])
  await expect(state(page)).toContainText('"notes":["n0.txt","n1.txt"]')
  await expect(section(page).getByText('big.txt: Larger than 100 B.')).toBeVisible()
  // Full: a third is refused, the two stay.
  await input(page, 2).setInputFiles([file('n2.txt', 5, 'text/plain')])
  await expect(section(page).getByText('n2.txt: No more than 2 files.')).toBeVisible()
  await expect(state(page)).toContainText('"notes":["n0.txt","n1.txt"]')
})

test('the button opens the picker from the keyboard, and dropped files are taken', async ({
  page,
  browserName,
}) => {
  // The zone is no button; the one inside it is the way for the keyboard.
  await expect(dropzone(page, 1)).not.toHaveAttribute('role')
  await expect(dropzone(page, 1)).not.toHaveAttribute('tabindex')
  const choose = section(page).getByRole('button', { name: 'Choose files' }).first()
  const picker = choose
    .locator('xpath=ancestor::*[contains(concat(" ", @data-shapeon, " "), " file-upload-root ")]')
    .locator('input[type="file"]')
  // The click that opens the picker is counted, and kept from the system's dialog: waiting for
  // that dialog raced with the key in CI, and the test failed now and then.
  await picker.evaluate((element) =>
    element.addEventListener('click', (event) => {
      event.preventDefault()
      element.dataset.opened = String(Number(element.dataset.opened ?? 0) + 1)
    }),
  )
  await choose.focus()
  await expect(choose).toBeFocused()
  await choose.press('Enter')
  await expect(picker).toHaveAttribute('data-opened', '1')
  await expect(picker).toHaveAttribute('multiple', '')
  await picker.setInputFiles([file('drop.txt', 10, 'text/plain')])
  await expect(section(page).getByText('drop.txt', { exact: true })).toBeVisible()

  // A drop on the zone.
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer()
    data.items.add(new File(['hello'], 'dropped.pdf', { type: 'application/pdf' }))
    return data
  })
  await dropzone(page, 1).dispatchEvent('dragenter', { dataTransfer: transfer })
  await dropzone(page, 1).dispatchEvent('dragover', { dataTransfer: transfer })
  await expect(dropzone(page, 1)).toHaveAttribute('data-dragging', '')
  await dropzone(page, 1).dispatchEvent('drop', { dataTransfer: transfer })
  // Chromium gives no entries for a DataTransfer made by a script; a real drop has them.
  if (browserName !== 'chromium')
    await expect(section(page).getByText('dropped.pdf', { exact: true })).toBeVisible()
  await expect(dropzone(page, 1)).not.toHaveAttribute('data-dragging')
})

test("the field's label opens the picker, and its description reaches the button", async ({
  page,
}) => {
  await expect(
    section(page).getByRole('button', { name: 'Choose a file' }).first(),
  ).toHaveAccessibleDescription('An image, up to 1 MB.')
  const [chooser] = await Promise.all([
    page.waitForEvent('filechooser'),
    section(page).getByText('Photo', { exact: true }).click(),
  ])
  expect(chooser.isMultiple()).toBe(false)
})

test('a file dropped on the list is taken, as on the zone', async ({ page, browserName }) => {
  // Chromium gives no entries for a DataTransfer made by a script; a real drop has them.
  test.skip(browserName === 'chromium', 'No files in a drop made by a script.')
  await input(page, 1).setInputFiles([file('first.pdf', 10, 'application/pdf')])
  const root = dropzone(page, 1).locator(
    'xpath=ancestor::*[contains(concat(" ", @data-shapeon, " "), " file-upload-root ")]',
  )
  const item = root.locator('[data-shapeon~="file-upload-item"]').first()
  await expect(item).toBeVisible()
  const transfer = await page.evaluateHandle(() => {
    const data = new DataTransfer()
    data.items.add(new File(['second'], 'second.pdf', { type: 'application/pdf' }))
    return data
  })
  await item.dispatchEvent('dragover', { dataTransfer: transfer })
  await item.dispatchEvent('drop', { dataTransfer: transfer })
  await expect(root.getByText('second.pdf', { exact: true })).toBeVisible()
  await expect(dropzone(page, 1)).not.toHaveAttribute('data-dragging')
})
