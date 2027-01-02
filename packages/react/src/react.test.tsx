import { act, type ComponentProps, createRef, type ReactNode, StrictMode, useState } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Accordion, AccordionItem, AccordionRoot, AccordionTrigger } from './accordion'
import { Alert } from './alert'
import { Avatar } from './avatar'
import { Breadcrumbs } from './breadcrumbs'
import { Button } from './button'
import {
  Calendar,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarEventUpdate,
  CalendarGrid,
  type CalendarNewEventData,
  CalendarRoot,
  CalendarTitle,
  useCalendar,
} from './calendar'
import { Card } from './card'
import { Checkbox, type UseCheckboxReturn, useCheckbox } from './checkbox'
import { CheckboxGroup, useCheckboxGroup } from './checkbox-group'
import { Combobox, type UseComboboxReturn, useCombobox } from './combobox'
import { ConfirmDialog } from './confirm-dialog'
import { DataTable, type DataTableColumn, type DataTableQuery } from './data-table'
import {
  DatePicker,
  DateRangePicker,
  type UseDatePickerReturn,
  type UseDateRangePickerReturn,
  useDatePicker,
  useDateRangePicker,
} from './date-picker'
import { Dialog, DialogTrigger, useDialog } from './dialog'
import { Drawer, DrawerClose, useDrawer } from './drawer'
import { EmptyState } from './empty-state'
import { Field } from './field'
import { FileUpload, useFileUpload } from './file-upload'
import { Input } from './input'
import {
  Kanban,
  type KanbanColumnValue,
  KanbanContent,
  KanbanLabel,
  KanbanRoot,
  useKanban,
} from './kanban'
import { MaskInput, type UseMaskInputReturn, useMaskInput } from './mask-input'
import { Menu, useMenu } from './menu'
import { MultiSelect, type UseMultiSelectReturn, useMultiSelect } from './multi-select'
import {
  NumberInput,
  NumberInputRoot,
  type UseNumberInputReturn,
  useNumberInput,
} from './number-input'
import { Pagination, usePagination } from './pagination'
import {
  PasswordInput,
  PasswordInputInput,
  PasswordInputRoot,
  PasswordInputToggle,
  usePasswordInput,
} from './password-input'
import { PinInput, type UsePinInputReturn, usePinInput } from './pin-input'
import { Popover, PopoverClose, usePopover } from './popover'
import { Progress } from './progress'
import { RadioGroup, useRadioGroup } from './radio-group'
import { RatingGroup, RatingGroupRoot, useRatingGroup } from './rating-group'
import { Select, type UseSelectReturn, useSelect } from './select'
import { Skeleton } from './skeleton'
import { Slider, SliderRoot, SliderThumb, useSlider } from './slider'
import {
  SortableList,
  SortableListContent,
  SortableListLabel,
  SortableListRoot,
  useSortableList,
} from './sortable-list'
import { Steps, useSteps } from './steps'
import { Switch, type UseSwitchReturn, useSwitch } from './switch'
import { Tabs, TabsList, TabsRoot, TabsTrigger, useTabs } from './tabs'
import { Tag } from './tag'
import { Textarea } from './textarea'
import { ru, ShapeonProvider, uz } from './texts'
import { Timer, TimerActionTrigger, TimerRoot } from './timer'
import { createToaster, Toaster, ToastRoot, toaster } from './toast'
import { ToggleGroup, useToggleGroup } from './toggle-group'
import { Tooltip, useTooltip } from './tooltip'

const none: { value: number; label: string }[] = []
const items = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
]

const tabs = [
  { value: 1, label: 'One', content: 'Panel one' },
  { value: 2, label: 'Two', content: 'Panel two' },
]

/** What a router gives: a component that takes `href`. */
const Link = (props: ComponentProps<'a'>) => <a data-router="" {...props} />

let host: HTMLElement
let root: ReturnType<typeof createRoot>
const error = vi.spyOn(console, 'error')

beforeEach(() => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true)
  error.mockClear()
  host = document.body.appendChild(document.createElement('div'))
  root = createRoot(host)
})
afterEach(async () => {
  await act(async () => root.unmount())
  host.remove()
})
const render = (node: ReactNode) => act(async () => root.render(<StrictMode>{node}</StrictMode>))
const find = (selector: string) => document.querySelector(selector) as HTMLElement

it('renders on the server without warnings, popups closed', () => {
  const html = renderToString(
    <>
      <Button loading>Save</Button>
      <Field label="City" error="Wrong">
        <Select items={items} name="city" defaultValue={2} />
      </Field>
      <Dialog trigger="Open" title="Title" defaultOpen />
      <Checkbox defaultChecked>Checkbox</Checkbox>
      <Switch checked onCheckedChange={() => {}}>
        Switch
      </Switch>
      <RadioGroup items={items} value={2} />
      <Textarea defaultValue="Text" autoResize />
      <Menu items={items} defaultOpen>
        Menu
      </Menu>
      <Tooltip content="Hint" defaultOpen>
        Tooltip
      </Tooltip>
      <ConfirmDialog trigger="Ask" title="Sure?" defaultOpen />
      <Popover trigger="Info" title="Info" defaultOpen />
      <Drawer trigger="Details" title="Details" defaultOpen />
      <PasswordInput aria-label="Password" defaultValue="secret" />
      <Steps
        items={[
          { label: 'One', content: 'First' },
          { label: 'Two', content: 'Second' },
        ]}
      />
      <Alert type="error" title="No place left" />
      <Toaster />
      <Toaster portal={false} label="In place" />
      <Tabs items={tabs} />
      <Avatar src="/a.png" name="Ali" />
      <Avatar name="Vali" />
      <Pagination pageCount={3} href="/{page}" />
      <Progress label="Upload" value={40} />
      <Breadcrumbs items={[{ label: 'Home', href: '/' }, { label: 'Here' }]} />
    </>,
  )
  expect(html).toContain('Panel one')
  expect(html).not.toContain('Panel two')
  expect(html).toMatch(/<img[^>]* src="\/a.png"/)
  expect(html).toContain('>V</span>')
  expect(html).toContain('href="/3"')
  expect(html).toContain('aria-valuenow="40"')
  expect(html).toContain('--shapeon-progress:40')
  expect(html).toMatch(/<span[^>]* aria-current="page"[^>]*>Here<\/span>/)
  expect(html).toContain('role="alert"')
  // With a portal it comes after the first render; the toasts come later than both.
  expect(html.match(/role="region"/g)).toHaveLength(1)
  expect(html.match(/checked=""/g)).toHaveLength(3)
  expect(html).toContain('>Text</textarea>')
  expect(html).toContain('>Two</span>')
  expect(html).toContain('Wrong')
  expect(html).not.toMatch(/role="(dialog|alertdialog|menu|tooltip)"/)
  expect(html).toMatch(/<input[^>]* type="password"[^>]* value="secret"/)
  expect(html).toMatch(/<button[^>]* aria-current="step"/)
  expect(html).toMatch(/<div[^>]* hidden=""[^>]*>Second<\/div>/)
  expect(error).not.toHaveBeenCalled()
})

it('gives refs of both kinds, and takes them back', async () => {
  const object = createRef<HTMLButtonElement>()
  const callback = vi.fn()
  await render(
    <>
      <Button ref={object} />
      <Input ref={callback} />
    </>,
  )
  expect(object.current?.tagName).toBe('BUTTON')
  expect(callback.mock.lastCall?.[0]?.tagName).toBe('INPUT')
  await render(null)
  expect(object.current).toBeNull()
  expect(callback.mock.lastCall?.[0]).toBeNull()
})

it('the click handler of the user runs first and can cancel ours', async () => {
  await render(
    <Dialog title="T" trigger="Open">
      x
    </Dialog>,
  )
  await act(async () => find('button').click())
  expect(find('[role=dialog]')).not.toBeNull()
})

it('a loading submit button does not send the form', async () => {
  const submit = vi.fn((event: { preventDefault(): void }) => event.preventDefault())
  const form = (loading: boolean) => (
    <form onSubmit={submit}>
      <Button type="submit" loading={loading}>
        <b>Send</b>
      </Button>
    </form>
  )
  await render(form(true))
  await act(async () => find('b').click())
  expect(submit).not.toHaveBeenCalled()
  await render(form(false))
  await act(async () => find('b').click())
  expect(submit).toHaveBeenCalledOnce()
})

it('an input takes null and zero', async () => {
  await render(<Input value={null} onValueChange={() => {}} />)
  expect((find('input') as HTMLInputElement).value).toBe('')
  await render(<Input value={0} onValueChange={() => {}} />)
  expect((find('input') as HTMLInputElement).value).toBe('0')
  expect(error).not.toHaveBeenCalled()
})

it('shows the label when the items arrive after the value', async () => {
  await render(<Select items={none} value={2} placeholder="Choose" />)
  expect(find('[data-shapeon=select-value]').textContent).toBe('Choose')
  await render(<Select items={items} value={2} placeholder="Choose" />)
  expect(find('[data-shapeon=select-value]').textContent).toBe('Two')
})

it('the attributes of a whole control go to the element with focus', async () => {
  await render(
    <>
      <Checkbox className="c" aria-label="All" id="all" data-x="1" />
      <Select items={items} className="s" aria-label="Number" />
    </>,
  )
  const input = find('#all')
  expect(input.getAttribute('type')).toBe('checkbox')
  expect(input.getAttribute('aria-label')).toBe('All')
  expect(input.getAttribute('aria-labelledby')).toBeNull()
  expect(find('label.c').dataset.x).toBe('1')
  expect(find('.s button').getAttribute('aria-label')).toBe('Number')
  expect(find('.s').getAttribute('aria-label')).toBeNull()
  expect(error).not.toHaveBeenCalled()
})

it('a control has no label when there is nothing to show', async () => {
  const text = false as ReactNode
  await render(
    <>
      <Checkbox>{text}</Checkbox>
      <RadioGroup items={items} label={text} />
      <Field label={text} description={text}>
        <Input />
      </Field>
    </>,
  )
  expect(find('[data-shapeon=checkbox-label]')).toBeNull()
  expect(find('[data-shapeon=radio-group-label]')).toBeNull()
  expect(find('[data-shapeon=field-label]')).toBeNull()
  expect(find('input:not([type])').getAttribute('aria-describedby')).toBeNull()
})

it('a radio group takes the focus at first', async () => {
  await render(<RadioGroup items={items} defaultValue={2} autoFocus />)
  expect((document.activeElement as HTMLInputElement).value).toBe('2')
})

it('a question closes only for the same opening, and once', async () => {
  let finish: (value?: unknown) => void = () => {}
  const onConfirm = vi.fn(() => new Promise((resolve) => (finish = resolve)))
  const onOpenChange = vi.fn()
  const view = (open: boolean) => (
    <ConfirmDialog title="Sure?" open={open} onOpenChange={onOpenChange} onConfirm={onConfirm} />
  )
  await render(view(true))
  const confirm = () => find('[data-shapeon~=confirm-dialog-confirm]')
  await act(async () => {
    confirm().click()
    confirm().click()
  })
  expect(onConfirm).toHaveBeenCalledOnce()
  expect(confirm().hasAttribute('data-loading')).toBe(true)
  // The app closes it and asks something else while the first answer is still on its way.
  await render(view(false))
  await render(view(true))
  expect(confirm().hasAttribute('data-loading')).toBe(false)
  await act(async () => finish())
  expect(onOpenChange).not.toHaveBeenCalled()
  await act(async () => confirm().click())
  await act(async () => finish(false))
  expect(onOpenChange).not.toHaveBeenCalled()
  await act(async () => confirm().click())
  await act(async () => finish())
  expect(onOpenChange).toHaveBeenCalledExactlyOnceWith(false)
})

it('a popover is named by its title, its close button by its own words', async () => {
  stubResizeObserver()
  const onOpenChange = vi.fn()
  await render(
    <Popover trigger="Filters" title="Filters" description="Pick some." onOpenChange={onOpenChange}>
      <PopoverClose>Done</PopoverClose>
    </Popover>,
  )
  const trigger = find('[data-shapeon~=popover-trigger]')
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  await act(async () => trigger.click())
  const panel = find('[role=dialog]')
  expect(panel.dataset.shapeon).toBe('popover-content')
  expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
  const name = (attr: string) => document.getElementById(String(panel.getAttribute(attr)))
  // The engine finds the title and the description a moment after the panel is on the page.
  await vi.waitFor(() => expect(name('aria-labelledby')?.textContent).toBe('Filters'))
  expect(name('aria-describedby')?.textContent).toBe('Pick some.')
  const close = find('[data-shapeon~=popover-close]')
  expect(close.hasAttribute('aria-label')).toBe(false)
  await act(async () => close.click())
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
  await vi.waitFor(() => expect(find('[role=dialog]')).toBeNull())
})

it('a drawer tells the app once that it closed, and a cancelled close keeps it', async () => {
  const onOpenChange = vi.fn()
  await render(
    <Drawer trigger="Details" title="Order" side="start" onOpenChange={onOpenChange}>
      <DrawerClose onClick={(event) => event.preventDefault()}>Stay</DrawerClose>
      <DrawerClose>Done</DrawerClose>
    </Drawer>,
  )
  const trigger = find('[data-shapeon~=drawer-trigger]')
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  await act(async () => trigger.click())
  const panel = find('[role=dialog]')
  expect(panel.dataset.shapeon).toBe('drawer-content')
  expect(panel.dataset.swipeDirection).toBe('left')
  const [stay, done] = document.querySelectorAll<HTMLElement>('[data-shapeon~=drawer-close]')
  await act(async () => stay?.click())
  expect(find('[role=dialog]')).not.toBeNull()
  await act(async () => done?.click())
  await vi.waitFor(() => expect(find('[role=dialog]')).toBeNull())
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(onOpenChange.mock.calls).toEqual([[true], [false]])
})

it('a dialog draws its shade only while it is modal, also when that changes while it is open', async () => {
  const shade = () => document.querySelectorAll('[data-shapeon~=dialog-backdrop]').length
  await render(<Dialog title="Beside" modal={false} defaultOpen />)
  await vi.waitFor(() => expect(find('[role=dialog]')).not.toBeNull())
  expect(shade()).toBe(0)
  await render(<Dialog title="Beside" defaultOpen />)
  await vi.waitFor(() => expect(shade()).toBe(1))
  await render(<Dialog title="Beside" modal={false} defaultOpen />)
  await vi.waitFor(() => expect(shade()).toBe(0))
  expect(find('[role=dialog]')).not.toBeNull()
})

it('a drawer takes its side from the page, and has no backdrop when it is not modal', async () => {
  document.documentElement.dir = 'rtl'
  try {
    await render(
      <>
        <Drawer title="Start" side="start" modal={false} defaultOpen />
        <Drawer title="Given" side="start" dir="ltr" defaultOpen />
      </>,
    )
    const [start, given] = document.querySelectorAll<HTMLElement>('[role=dialog]')
    expect(start?.dataset.swipeDirection).toBe('right')
    expect(given?.dataset.swipeDirection).toBe('left')
    expect(document.querySelectorAll('[data-shapeon~=drawer-backdrop]')).toHaveLength(1)
  } finally {
    document.documentElement.removeAttribute('dir')
  }
})

it('a password shows and hides, and hides again when its form is sent', async () => {
  const onVisibleChange = vi.fn()
  await render(
    <form onSubmit={(event) => event.preventDefault()}>
      <PasswordInput aria-label="Password" onVisibleChange={onVisibleChange} />
    </form>,
  )
  const input = find('input') as HTMLInputElement
  const toggle = find('[data-shapeon~=password-input-toggle]')
  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-label')).toBe('Show password')
  expect(toggle.getAttribute('aria-controls')).toBe(input.id)
  await act(async () => toggle.click())
  expect(input.type).toBe('text')
  expect(toggle.getAttribute('aria-label')).toBe('Hide password')
  await act(async () => (find('form') as HTMLFormElement).requestSubmit())
  expect(input.type).toBe('password')
  expect(onVisibleChange.mock.calls).toEqual([[true], [false]])
  // Already hidden: nothing to tell.
  await act(async () => (find('form') as HTMLFormElement).reset())
  expect(onVisibleChange).toHaveBeenCalledTimes(2)
})

it('the button of a password input points at its input, whose id is that of the root', async () => {
  error.mockImplementation(() => {})
  await render(
    <>
      <PasswordInputRoot id="pass">
        <PasswordInputInput aria-label="One" id="other" disabled />
        <PasswordInputToggle />
      </PasswordInputRoot>
      <Field label="Two">
        <PasswordInput />
      </Field>
    </>,
  )
  const [one, two] = document.querySelectorAll('input')
  const [first, second] = document.querySelectorAll('[data-shapeon~=password-input-toggle]')
  expect(one?.id).toBe('pass')
  expect(one?.disabled).toBe(true)
  expect(first?.getAttribute('aria-controls')).toBe('pass')
  expect(second?.getAttribute('aria-controls')).toBe(two?.id)
  expect(document.querySelector('label')?.htmlFor).toBe(two?.id)
  expect(error.mock.calls.flat().join(' ')).toContain('give it to PasswordInputRoot')
  error.mockReset()
})

it('steps go in order, and a step given from outside is brought into range', async () => {
  const onStepChange = vi.fn()
  const items = [{ label: 'One' }, { label: 'Two' }, { label: 'Three' }]
  await render(<Steps items={items} step={7} onStepChange={onStepChange} />)
  const triggers = () =>
    document.querySelectorAll<HTMLButtonElement>('[data-shapeon~=steps-trigger]')
  // Seven is past the end: every step is done.
  expect(find('[data-shapeon~=steps-root]').hasAttribute('data-complete')).toBe(true)
  expect([...triggers()].map((button) => button.textContent)).toEqual([
    '1One, completed',
    '2Two, completed',
    '3Three, completed',
  ])
  await render(<Steps key="again" items={items} defaultStep={0} onStepChange={onStepChange} />)
  expect(triggers()[2]?.disabled).toBe(true)
  await act(async () => find('[data-shapeon~=steps-next]').click())
  expect(onStepChange).toHaveBeenLastCalledWith(1)
  await act(async () => triggers()[0]?.click())
  expect(onStepChange).toHaveBeenLastCalledWith(0)
  expect(find('[data-shapeon~=steps-list]').getAttribute('aria-label')).toBe('Steps')
  expect(find('[data-shapeon~=steps-list]').getAttribute('role')).toBe('list')
  // Fewer steps than the open one: every step is done, and the app hears so.
  await act(async () => find('[data-shapeon~=steps-next]').click())
  await act(async () => find('[data-shapeon~=steps-next]').click())
  expect(onStepChange).toHaveBeenLastCalledWith(2)
  onStepChange.mockClear()
  await render(<Steps key="again" items={items.slice(0, 1)} onStepChange={onStepChange} />)
  expect(onStepChange.mock.calls).toEqual([[1]])
  expect(find('[data-shapeon~=steps-root]').hasAttribute('data-complete')).toBe(true)
})

it('a hint does not change that its button is disabled', async () => {
  await render(
    <Tooltip content="Hint" disabled>
      Save
    </Tooltip>,
  )
  expect((find('button') as HTMLButtonElement).disabled).toBe(true)
})

it('says where a part belongs', () => {
  expect(() => renderToString(<DialogTrigger />)).toThrow(
    '[shapeon] <DialogTrigger> must be inside <DialogRoot>.',
  )
})

it('a required select without a name is valid once something is chosen', async () => {
  const view = (value: number | null) => <Select items={items} value={value} required />
  await render(view(null))
  const native = find('select') as HTMLSelectElement
  expect(native.checkValidity()).toBe(false)
  await render(view(2))
  await vi.waitFor(() => expect(native.checkValidity()).toBe(true))
  await render(view(null))
  await vi.waitFor(() => expect(native.checkValidity()).toBe(false))
})

it('toasts survive StrictMode, follow the store and leave nothing behind', async () => {
  const chat = createToaster()
  const drawn = (store: typeof chat) =>
    render(
      <Toaster toaster={store} className="own">
        {(toast) => <ToastRoot>{toast.title}!</ToastRoot>}
      </Toaster>,
    )
  chat.show('Early')
  await drawn(chat)
  expect(find('.own').textContent).toBe('Early!')
  await act(async () => void toaster.show({ title: 'Other', duration: 0 }))
  expect(find('.own').textContent).toBe('Early!')
  await drawn(toaster)
  expect(find('.own').textContent).toBe('Other!')
  expect(chat.getState().region).toBeUndefined()
  await render(null)
  expect(toaster.getState()).toMatchObject({ toasts: [], region: undefined })
  toaster.dismiss()
  // `chat` keeps its toast with no Toaster: it would warn two seconds later, in another test.
  chat.dismiss()
  expect(error).not.toHaveBeenCalled()
})

it('a part of a toast that has nothing to show is not drawn', async () => {
  const store = createToaster()
  await render(<Toaster toaster={store} closeLabel="Yopish" />)
  await act(async () => void store.show({ title: '', description: 0, closable: false }))
  expect(find('[role=status]').innerHTML).toBe('<div data-shapeon="toast-description">0</div>')
  await act(async () => void store.show({ title: 'a' }))
  expect(find('button').getAttribute('aria-label')).toBe('Yopish')
  await act(async () => store.dismiss())
})

it('an alert takes another role', async () => {
  await render(<Alert role="note" type="warning" title={0} description="" className="a" />)
  expect(find('[role=note]').outerHTML).toBe(
    '<div role="note" class="a" data-shapeon="alert-root" data-type="warning"><div data-shapeon="alert-title">0</div></div>',
  )
})

const people = [
  { id: 1, name: 'Ali', city: 'Toshkent', age: 31 },
  { id: 2, name: 'Oʻrol', city: 'Buxoro', age: 24 },
  { id: 3, name: 'Dilnoza', city: 'Toshkent', age: 45 },
]
const peopleColumns: DataTableColumn<(typeof people)[number]>[] = [
  { key: 'name', label: 'Name', sortable: true },
  { key: 'city', label: 'City' },
  { key: 'age', label: 'Age', sortable: true, align: 'end', cell: (row) => <b>{row.age}</b> },
]
const texts = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent)

it('data table: the rows, a sort on a header, a search, and nothing found', async () => {
  await render(<DataTable rows={people} columns={peopleColumns} label="People" searchable />)
  const table = find('table')
  expect(table.getAttribute('aria-label')).toBe('People')
  expect(texts('th')).toEqual(['Name', 'City', 'Age'])
  expect(texts('tbody tr td:first-child')).toEqual(['Ali', 'Oʻrol', 'Dilnoza'])
  expect(find('td[data-align="end"]').innerHTML).toBe('<b>31</b>')
  const [byName, byAge] = document.querySelectorAll<HTMLButtonElement>('th button')
  expect(document.querySelectorAll('th')[1]?.getAttribute('aria-sort')).toBeNull()
  // Up, down, then as they came.
  await act(async () => byAge?.click())
  expect(byAge?.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  expect(texts('tbody td:first-child')).toEqual(['Oʻrol', 'Ali', 'Dilnoza'])
  await act(async () => byAge?.click())
  expect(texts('tbody td:first-child')).toEqual(['Dilnoza', 'Ali', 'Oʻrol'])
  await act(async () => byAge?.click())
  expect(byAge?.closest('th')?.getAttribute('aria-sort')).toBe('none')
  expect(byName?.textContent).toBe('Name')
  // The search: every word, any Uzbek apostrophe; the status says how many.
  const search = find('input[type="search"]') as HTMLInputElement
  expect(search.getAttribute('aria-label')).toBe('Search')
  await act(async () => typeInto(search, "o'rol"))
  expect(texts('tbody td:first-child')).toEqual(['Oʻrol'])
  // Said a moment after the search stops changing.
  await vi.waitFor(() => expect(find('[role="status"]').textContent).toBe('1 row'))
  await act(async () => typeInto(search, 'nobody'))
  expect(find('tbody td').getAttribute('colspan')).toBe('3')
  expect(find('tbody td').textContent).toBe('Nothing found')
  expect(find('[data-shapeon~="data-table-pagination"], nav')).toBeNull()
})

it('data table: pages, the query from the app, and the words of the texts', async () => {
  const change = vi.fn()
  const query: Partial<DataTableQuery> = {
    pageSize: 2,
    page: 2,
    sort: { key: 'name', direction: 'asc' },
  }
  await render(
    <ShapeonProvider texts={uz}>
      <DataTable
        rows={people}
        columns={peopleColumns}
        label="Paged"
        query={query}
        onQueryChange={change}
      />
      <DataTable rows={[]} columns={peopleColumns} label="Empty" />
    </ShapeonProvider>,
  )
  // Ali, Dilnoza on the first page; Oʻrol on the second.
  expect(texts('table[aria-label="Paged"] tbody td:first-child')).toEqual(['Oʻrol'])
  const pages = find('nav')
  expect(pages.getAttribute('aria-current')).toBeNull()
  expect(texts('nav [aria-current="page"]')).toEqual(['2'])
  await act(async () =>
    (
      find(
        'nav button[aria-label="1-sahifa"], nav [data-shapeon~="pagination-page"]',
      ) as HTMLElement
    ).click(),
  )
  expect(change).toHaveBeenLastCalledWith(
    { ...query, search: '', filters: {}, cursor: null, page: 1 },
    { signal: expect.any(AbortSignal) },
  )
  // Controlled: the page stays until the app gives the new one.
  expect(texts('table[aria-label="Paged"] tbody td:first-child')).toEqual(['Oʻrol'])
  expect(texts('table[aria-label="Empty"] tbody td')).toEqual(['Hozircha qator yo‘q'])
})

it('data table: boxes select rows, the header box the page, and a form gets the keys', async () => {
  const change = vi.fn()
  await render(
    <form>
      <DataTable
        rows={people}
        columns={peopleColumns}
        label="Pick"
        selectable
        name="people"
        defaultSelected={[2]}
        onSelectedChange={change}
      />
    </form>,
  )
  const boxes = () => [
    ...document.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]'),
  ]
  const all = find('thead input[type="checkbox"]') as HTMLInputElement
  expect(boxes().map((box) => box.checked)).toEqual([false, true, false])
  expect(boxes()[0]?.getAttribute('aria-label')).toBe('Select Ali')
  expect(all.indeterminate).toBe(true)
  expect(find('tbody tr[data-selected]').textContent).toContain('Oʻrol')
  await act(async () => boxes()[0]?.click())
  expect(change).toHaveBeenLastCalledWith(['1', '2'])
  await act(async () => all.click())
  expect(change).toHaveBeenLastCalledWith(['1', '2', '3'])
  expect(all.checked).toBe(true)
  expect(all.indeterminate).toBe(false)
  expect(new FormData(find('form') as HTMLFormElement).getAll('people')).toEqual(['1', '2', '3'])
  await act(async () => all.click())
  expect(change).toHaveBeenLastCalledWith([])
  expect(document.querySelectorAll('input[type="hidden"]')).toHaveLength(0)
})

it('data table: a selection that the app keeps as it was shows as it was', async () => {
  const change = vi.fn()
  await render(
    <DataTable
      rows={people}
      columns={peopleColumns}
      label="Kept"
      selectable
      selected={[1]}
      onSelectedChange={change}
    />,
  )
  const row = find('tbody input[type="checkbox"]') as HTMLInputElement
  const all = find('thead input[type="checkbox"]') as HTMLInputElement
  await act(async () => row.click())
  expect(change).toHaveBeenLastCalledWith([])
  expect(row.checked).toBe(true)
  await act(async () => all.click())
  expect(change).toHaveBeenLastCalledWith(['1', '2', '3'])
  expect(all.checked).toBe(false)
  expect(all.indeterminate).toBe(true)
})

it('data table: rows from a server as they came, a signal per query, and its pages wait', async () => {
  const change = vi.fn()
  // The server's second page, in its own order.
  const page = [people[2], people[0]] as typeof people
  const view = (loading: boolean) => (
    <DataTable
      rows={page}
      columns={peopleColumns}
      label="Server"
      server={{ total: 5 }}
      loading={loading}
      defaultQuery={{ pageSize: 2, page: 2 }}
      onQueryChange={change}
    />
  )
  await render(view(false))
  expect(texts('tbody td:first-child')).toEqual(['Dilnoza', 'Ali'])
  expect(texts('nav [aria-current="page"]')).toEqual(['2'])
  await act(async () => (find('th button') as HTMLElement).click())
  expect(change).toHaveBeenCalledTimes(1)
  const [asked, { signal }] = change.mock.calls[0] as [DataTableQuery, { signal: AbortSignal }]
  expect(asked).toMatchObject({ sort: { key: 'name', direction: 'asc' }, page: 1 })
  // The server orders: the rows stay until it gives others.
  expect(texts('tbody td:first-child')).toEqual(['Dilnoza', 'Ali'])
  expect(signal.aborted).toBe(false)
  await render(view(true))
  expect(find('table').getAttribute('aria-busy')).toBe('true')
  expect(find('nav [aria-current="page"]').getAttribute('aria-disabled')).toBe('true')
  await act(async () => (find('th button') as HTMLElement).click())
  expect(signal.aborted).toBe(true)
  await render(
    <DataTable
      key="new"
      rows={[]}
      columns={peopleColumns}
      label="Empty server"
      server={{ total: 0 }}
      loading
      defaultQuery={{ page: 4 }}
      onQueryChange={change}
    />,
  )
  // Before the first answer: the page asked stays, and the empty table says rows are coming.
  expect(change).toHaveBeenCalledTimes(2)
  expect(texts('tbody td')).toEqual(['Loading…'])
})

it('data table: once a server has answered, a page past its count goes to the last', async () => {
  const change = vi.fn()
  await render(
    <DataTable
      rows={[]}
      columns={peopleColumns}
      label="Answered"
      server={{ total: 3 }}
      loading={false}
      defaultQuery={{ pageSize: 2, page: 5 }}
      onQueryChange={change}
    />,
  )
  expect(change).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }), expect.anything())
})

it('data table: a wide table scrolls across in a named box; a narrow one is a plain box', async () => {
  const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth')
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get: () => 900,
  })
  try {
    await render(
      <DataTable rows={[{ id: 1, name: 'Ali' }]} columns={[{ key: 'name' }]} label="Wide" />,
    )
    const box = find('[data-shapeon~="data-table-viewport"]')
    expect(box.contains(find('table'))).toBe(true)
    expect(box.getAttribute('role')).toBe('region')
    expect(box.getAttribute('aria-label')).toBe('Wide')
    expect(box.tabIndex).toBe(0)
    expect(box.style.overflowX).toBe('auto')
    expect(box.hasAttribute('data-virtual')).toBe(false)
    await act(async () => box.focus())
  } finally {
    if (width) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', width)
    else delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth
  }
  // Narrow now: when the focus leaves, the box is measured again and is a region no more.
  const box = find('[data-shapeon~="data-table-viewport"]')
  await act(async () => box.blur())
  expect(box.hasAttribute('role')).toBe(false)
  expect(box.style.overflowX).toBe('')
  // Drawn again from the start: the width is measured when the box comes.
  await render(
    <DataTable
      key="narrow"
      rows={[{ id: 1, name: 'Ali' }]}
      columns={[{ key: 'name' }]}
      label="Narrow"
    />,
  )
  const narrow = find('[data-shapeon~="data-table-viewport"]')
  expect(narrow.hasAttribute('role')).toBe(false)
  expect(narrow.hasAttribute('tabindex')).toBe(false)
  expect(narrow.style.overflowX).toBe('')
})

it('data table: `empty` in place of the texts when there are no rows', async () => {
  await render(
    <DataTable rows={[]} columns={[{ key: 'name' }]} label="None" empty={<b>Loading orders</b>} />,
  )
  expect(find('td b').textContent).toBe('Loading orders')
})

it('data table: virtual, the rows in view drawn, the one with the focus kept', async () => {
  const many = Array.from({ length: 1000 }, (_, at) => ({ id: at + 1, name: `Row ${at + 1}` }))
  await render(
    <DataTable
      rows={many}
      columns={[{ key: 'name', label: 'Name' }]}
      label="Many"
      selectable
      virtual={{ rowHeight: 40, overscan: 2 }}
    />,
  )
  const box = find('[data-shapeon~="data-table-viewport"]')
  expect(box.getAttribute('role')).toBe('region')
  expect(find('table').getAttribute('aria-rowcount')).toBe('1001')
  // Before the box is measured: a box 600 pixels high, and two more rows.
  const places = () =>
    [...document.querySelectorAll('tbody tr[aria-rowindex]')].map((row) =>
      Number(row.getAttribute('aria-rowindex')),
    )
  expect(places()).toHaveLength(17)
  expect(find('tbody tr[aria-hidden]').style.height).toBe(`${(1000 - 17) * 40}px`)
  // The focus on the first row's box; then far down.
  const first = find('tbody input[type="checkbox"]') as HTMLInputElement
  await act(async () => first.focus())
  box.scrollTop = 20_000
  await act(async () => box.dispatchEvent(new Event('scroll')))
  expect(places()[0]).toBe(2)
  expect(places().slice(1, 3)).toEqual([500, 501])
  expect(document.activeElement).toBe(first)
  expect(nav()).toBeNull()
})

const nav = () => document.querySelector('nav')

it('data table: virtual, the row with the focus is kept where an order moves it', async () => {
  const many = Array.from({ length: 1000 }, (_, at) => ({ id: at + 1, name: `Row ${at + 1}` }))
  const view = (rows: typeof many) => (
    <DataTable
      rows={rows}
      columns={[{ key: 'name', label: 'Name' }]}
      label="Moved"
      selectable
      virtual={{ rowHeight: 40, overscan: 2 }}
    />
  )
  await render(view(many))
  const first = find('tbody input[type="checkbox"]') as HTMLInputElement
  await act(async () => first.focus())
  // The same rows the other way round: the first is now the last.
  await render(view([...many].reverse()))
  expect(first.isConnected).toBe(true)
  expect(document.activeElement).toBe(first)
  expect(first.closest('tr')?.getAttribute('aria-rowindex')).toBe('1001')
})

it('looks: a card, a tag, a skeleton, and an empty state with the words of the texts', async () => {
  await render(
    <ShapeonProvider texts={uz}>
      <Card title="Order" description="" footer={<b>Save</b>} className="c">
        Body
      </Card>
      <Tag type="success">Paid</Tag>
      <Skeleton style={{ inlineSize: '40px' }} />
      <EmptyState icon={<i />} description="Later">
        <b>Add</b>
      </EmptyState>
      <EmptyState as="section" title={null} />
    </ShapeonProvider>,
  )
  expect(find('[data-shapeon~="card"]').outerHTML).toBe(
    '<div class="c" data-shapeon="card"><div data-shapeon="card-header"><div data-shapeon="card-title">Order</div></div>Body<div data-shapeon="card-footer"><b>Save</b></div></div>',
  )
  expect(find('[data-shapeon~="tag"]').outerHTML).toBe(
    '<span data-shapeon="tag" data-type="success">Paid</span>',
  )
  expect(find('[data-shapeon~="skeleton"]').outerHTML).toBe(
    '<span style="inline-size: 40px;" data-shapeon="skeleton" aria-hidden="true"></span>',
  )
  expect(find('div[data-shapeon~="empty-state"]').outerHTML).toBe(
    '<div data-shapeon="empty-state"><div data-shapeon="empty-state-icon" aria-hidden="true"><i></i></div><div data-shapeon="empty-state-title">Hozircha hech narsa yo‘q</div><div data-shapeon="empty-state-description">Later</div><b>Add</b></div>',
  )
  expect(find('section').outerHTML).toBe('<section data-shapeon="empty-state"></section>')
})

it('tabs: late items, and values of any kind', async () => {
  const onValueChange = vi.fn()
  await render(<Tabs items={none} onValueChange={onValueChange} />)
  expect(find('[role=tabpanel]')).toBeNull()
  await render(<Tabs items={tabs} onValueChange={onValueChange} keepMounted />)
  expect(find('[role=tabpanel]:not([hidden])').textContent).toBe('Panel one')
  await act(async () => find('[role=tab]:nth-child(2)').click())
  expect(onValueChange.mock.calls).toEqual([[2]])
  expect(find('[role=tabpanel]:not([hidden])').textContent).toBe('Panel two')
  // The app has the last word.
  await render(<Tabs items={tabs} value={1} onValueChange={onValueChange} />)
  await act(async () => find('[role=tab]:nth-child(2)').click())
  expect(onValueChange.mock.lastCall).toEqual([2])
  expect(find('[role=tabpanel]').textContent).toBe('Panel one')
  // None open: a tab whose value is the text "null" is not open either.
  await render(<Tabs items={[{ value: 'null', label: 'Null', content: 'x' }]} value={null} />)
  expect(find('[role=tabpanel]')).toBeNull()
  expect(error).not.toHaveBeenCalled()
})

const faq = [
  { value: 1, label: 'One', content: 'Answer one' },
  { value: 2, label: 'Two', content: 'Answer two' },
  { value: 'off', label: 'Off', content: 'Never', disabled: true },
]
const triggers = () => [
  ...document.querySelectorAll<HTMLButtonElement>('[data-shapeon~="accordion-trigger"]'),
]
const openText = () =>
  [...document.querySelectorAll('[data-shapeon~="accordion-content"]:not([hidden])')].map(
    (content) => content.textContent,
  )

it('accordion: on the server, the open item only, each trigger in a heading', () => {
  const html = renderToString(<Accordion items={faq} defaultValue={[2]} headingLevel={2} />)
  expect(html).toContain('Answer two')
  expect(html).not.toContain('Answer one')
  expect(html).toMatch(
    /<h2[^>]* data-shapeon="accordion-heading"[^>]*><button[^>]* aria-expanded="true"/,
  )
  expect(error).not.toHaveBeenCalled()
})

it('accordion: one open at a time, which closes again, with values of any kind', async () => {
  const onValueChange = vi.fn()
  await render(<Accordion items={faq} onValueChange={onValueChange} />)
  expect(openText()).toEqual([])
  await act(async () => triggers()[0]?.click())
  expect(openText()).toEqual(['Answer one'])
  await act(async () => triggers()[1]?.click())
  expect(openText()).toEqual(['Answer two'])
  await act(async () => triggers()[1]?.click())
  expect(openText()).toEqual([])
  expect(onValueChange.mock.calls).toEqual([[[1]], [[2]], [[]]])
  // A disabled item is a disabled button: no click reaches it.
  expect(triggers()[2]?.disabled).toBe(true)
  // Headings at level 3 unless 2 to 6.
  await render(<Accordion items={faq} headingLevel={9 as never} />)
  expect(find('[data-shapeon~="accordion-heading"]').tagName).toBe('H3')
  expect(error).not.toHaveBeenCalled()
})

it('accordion: several open, one that stays open, and the app has the last word', async () => {
  await render(<Accordion items={faq} multiple defaultValue={[1]} />)
  await act(async () => triggers()[1]?.click())
  expect(openText()).toEqual(['Answer one', 'Answer two'])
  await render(<Accordion key="kept" items={faq} collapsible={false} defaultValue={[1]} />)
  expect(triggers()[0]?.getAttribute('aria-disabled')).toBe('true')
  await act(async () => triggers()[0]?.click())
  expect(openText()).toEqual(['Answer one'])
  expect(triggers()[1]?.getAttribute('aria-disabled')).toBeNull()
  const onValueChange = vi.fn()
  await render(<Accordion key="app" items={faq} value={[2]} onValueChange={onValueChange} />)
  await act(async () => triggers()[0]?.click())
  expect(onValueChange.mock.lastCall).toEqual([[1]])
  expect(openText()).toEqual(['Answer two'])
  // Not a list, from plain JavaScript: nothing open, nothing thrown.
  await render(<Accordion key="text" items={faq} value={'1' as never} />)
  expect(openText()).toEqual([])
  // Two from the app with one at a time: the first one.
  await render(<Accordion key="two" items={faq} defaultValue={[2, 1]} />)
  expect(openText()).toEqual(['Answer two'])
  expect(error).not.toHaveBeenCalled()
})

it('accordion: a click handler of the app can stop the toggle', async () => {
  const onValueChange = vi.fn()
  await render(
    <AccordionRoot onValueChange={onValueChange}>
      <AccordionItem value="a">
        <AccordionTrigger onClick={(event) => event.preventDefault()}>A</AccordionTrigger>
      </AccordionItem>
    </AccordionRoot>,
  )
  await act(async () => triggers()[0]?.click())
  expect(onValueChange).not.toHaveBeenCalled()
  expect(triggers()[0]?.getAttribute('aria-expanded')).toBe('false')
})

it('accordion: a part outside its item says where it belongs', () => {
  expect(() =>
    renderToString(
      <AccordionRoot>
        <AccordionTrigger>Lost</AccordionTrigger>
      </AccordionRoot>,
    ),
  ).toThrow('<AccordionTrigger> must be inside <AccordionItem>.')
  expect(() => renderToString(<AccordionItem value="a" />)).toThrow(
    '<AccordionItem> must be inside <AccordionRoot>.',
  )
})

it('tabs: says that nothing is open at first', async () => {
  const list = (
    <TabsList aria-label="Tabs">
      <TabsTrigger value="a">A</TabsTrigger>
    </TabsList>
  )
  await render(<TabsRoot defaultValue={null}>{list}</TabsRoot>)
  expect(error).not.toHaveBeenCalled()
  await render(<TabsRoot key="2">{list}</TabsRoot>)
  expect(error.mock.lastCall?.[0]).toContain('[shapeon] Tabs: set `value` or `defaultValue`')
})

it('avatar: initials when the picture fails, and a new picture starts again', async () => {
  const onError = vi.fn()
  const ref = createRef<HTMLSpanElement>()
  await render(<Avatar ref={ref} src="/a.png" name="Ali Valiyev" imageProps={{ onError }} />)
  expect(ref.current?.tagName).toBe('SPAN')
  await act(async () => find('img').dispatchEvent(new Event('error')))
  expect(onError).toHaveBeenCalledOnce()
  expect(find('[role=img]').textContent).toBe('AV')
  await render(<Avatar src="/b.png" name="Ali Valiyev" />)
  expect(find('[role=img]')).toBeNull()
  await act(async () => find('img').dispatchEvent(new Event('load')))
  expect(find('img').dataset.state).toBe('loaded')
})

it('pagination: follows the app, and keeps its page when there are fewer', async () => {
  const onPageChange = vi.fn()
  const current = () => find('[aria-current]').textContent
  await render(<Pagination pageCount={9} defaultPage={9} onPageChange={onPageChange} />)
  expect(current()).toBe('9')
  await render(<Pagination pageCount={4} defaultPage={9} onPageChange={onPageChange} />)
  expect(current()).toBe('4')
  await act(async () => find('[aria-label="Previous page"]').click())
  expect(current()).toBe('3')
  await render(<Pagination pageCount={4} page={1} onPageChange={onPageChange} />)
  await act(async () => find('[aria-label="Next page"]').click())
  expect(current()).toBe('1')
  expect(onPageChange.mock.calls).toEqual([[3], [2]])
})

it('pagination: a name that the app gives wins over the default', async () => {
  await render(<Pagination pageCount={3} aria-label="Search results" />)
  expect(find('nav').getAttribute('aria-label')).toBe('Search results')
  await render(<Pagination pageCount={3} />)
  expect(find('nav').getAttribute('aria-label')).toBe('Pagination')
})

it('progress: a name of its own wins, and the value is said', async () => {
  await render(
    <>
      <Progress label="Upload" value={3} max={4} valueText="{value} of {max}" />
      <Progress aria-label="Loading" label="Shown" />
    </>,
  )
  const [first, second] = document.querySelectorAll('[role="progressbar"]')
  expect(first?.getAttribute('aria-labelledby')).toBe(find('[data-shapeon~="progress-label"]').id)
  expect(first?.getAttribute('aria-valuetext')).toBe('3 of 4')
  expect(first?.textContent).toBe('Upload3 of 4')
  expect((first as HTMLElement).style.getPropertyValue('--shapeon-progress')).toBe('75')
  expect(second?.hasAttribute('aria-labelledby')).toBe(false)
  expect(second?.getAttribute('data-state')).toBe('indeterminate')
  // Nothing to say while the value is not known.
  expect(second?.textContent).toBe('Shown')
})

it('breadcrumbs: an address that runs code is no link, also with a router', async () => {
  await render(
    <Breadcrumbs
      items={[{ label: 'Bad', href: 'javascript:alert(1)' }, { label: 'Now' }]}
      linkAs={Link}
    />,
  )
  expect(document.querySelector('a')).toBeNull()
  expect(find('span[data-shapeon~="breadcrumbs-link"]').textContent).toBe('Bad')
})

it('breadcrumbs: the last step is the page, and a step without an address is text', async () => {
  await render(
    <Breadcrumbs
      items={[{ label: 'Home', href: '/' }, { label: 'Shop' }, { label: 'Phone', href: '/p' }]}
      linkAs={Link}
      separator="›"
    />,
  )
  expect(find('nav').getAttribute('aria-label')).toBe('Breadcrumb')
  expect([...document.querySelectorAll('a[data-router]')].map((a) => a.textContent)).toEqual([
    'Home',
    'Phone',
  ])
  expect(find('[aria-current="page"]').textContent).toBe('Phone')
  expect(find('span[data-shapeon~="breadcrumbs-link"]').textContent).toBe('Shop')
  const separators = document.querySelectorAll('[data-shapeon~="breadcrumbs-separator"]')
  expect([...separators].map((el) => [el.textContent, el.getAttribute('aria-hidden')])).toEqual([
    ['›', 'true'],
    ['›', 'true'],
  ])
  expect(document.querySelectorAll('ol > li')).toHaveLength(3)
  await render(
    <>
      <Breadcrumbs aria-label="Path" items={[{ label: 'Home', href: '' }]} separator={null} />
      <Breadcrumbs items={[]} />
    </>,
  )
  // A name of its own wins, an empty address is text, and no steps draw nothing.
  expect(find('nav').getAttribute('aria-label')).toBe('Path')
  expect(document.querySelectorAll('nav')).toHaveLength(1)
  expect(find('nav').innerHTML).not.toContain('<a')
})

it('checkbox group: a field names the group, and each box keeps its own id', async () => {
  const onValueChange = vi.fn()
  await render(
    <form>
      <Field label="Days" description="Any">
        <CheckboxGroup items={items} name="days" defaultValue={[2]} onValueChange={onValueChange} />
      </Field>
      <CheckboxGroup items={items} aria-label="Off" disabled />
    </form>,
  )
  const [group, off] = document.querySelectorAll<HTMLElement>('[role="group"]')
  const label = find('[data-shapeon~="field-label"]')
  expect(group?.getAttribute('aria-labelledby')).toBe(label.id)
  expect(label.getAttribute('for')).toBe(group?.id)
  expect(group?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  const boxes = [...(group?.querySelectorAll('input') ?? [])]
  expect(boxes.map((box) => [box.checked, box.getAttribute('aria-describedby')])).toEqual([
    [false, null],
    [true, null],
  ])
  expect(new Set(boxes.map((box) => box.id)).size).toBe(2)
  await act(async () => boxes[0]?.click())
  expect(onValueChange).toHaveBeenLastCalledWith([1, 2], { items })
  expect(new FormData(find('form') as HTMLFormElement).getAll('days')).toEqual(['1', '2'])
  expect([...(off?.querySelectorAll('input') ?? [])].map((box) => box.disabled)).toEqual([
    true,
    true,
  ])
  // A name of its own wins.
  expect(off?.getAttribute('aria-label')).toBe('Off')
  expect(off?.hasAttribute('aria-labelledby')).toBe(false)
})

it('checkbox group: a reset goes back to defaultValue, and a refused change is forgotten', async () => {
  const onValueChange = vi.fn()
  await render(
    <form>
      <CheckboxGroup
        items={items}
        name="days"
        value={[1]}
        defaultValue={[2]}
        onValueChange={onValueChange}
      />
    </form>,
  )
  const boxes = [...document.querySelectorAll('input')]
  await act(async () => boxes[1]?.click())
  expect(onValueChange).toHaveBeenLastCalledWith([1, 2], expect.anything())
  // The app kept [1].
  await act(async () => boxes[0]?.click())
  expect(onValueChange).toHaveBeenLastCalledWith([], expect.anything())
  onValueChange.mockClear()
  await act(async () => {
    ;(find('form') as HTMLFormElement).reset()
    await new Promise((done) => setTimeout(done))
  })
  expect(onValueChange.mock.calls).toEqual([[[2], { items: [items[1]] }]])
  // The app kept [1], and so does the form.
  expect(new FormData(find('form') as HTMLFormElement).getAll('days')).toEqual(['1'])
})

const thumbs = () => [...document.querySelectorAll<HTMLElement>('[role=slider]')]
const key = (element: HTMLElement | undefined, name: string) =>
  act(async () => {
    element?.focus()
    element?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
  })

it('slider: on the server, named by its field, each thumb of a range with its own name', () => {
  const html = renderToString(
    <Field label="Price">
      <Slider defaultValue={[100, 400]} max={500} name="price" />
    </Field>,
  )
  expect(html.match(/role="slider"/g)).toHaveLength(2)
  expect(html).toContain('aria-valuenow="100"')
  expect(html).toContain('aria-valuenow="400"')
  expect(html).toContain('aria-label="Minimum"')
  expect(html).toContain('aria-label="Maximum"')
  expect(error).not.toHaveBeenCalled()
})

it('slider: keys move it, a number stays a number and a list a list', async () => {
  const one = vi.fn()
  const two = vi.fn()
  await render(
    <>
      <Slider aria-label="Volume" defaultValue={5} max={10} onValueChange={one} />
      <Slider thumbLabels={['From', 'To']} defaultValue={[2, 8]} max={10} onValueChange={two} />
    </>,
  )
  const [volume, from, to] = thumbs()
  expect(volume?.getAttribute('aria-label')).toBe('Volume')
  await key(volume, 'ArrowRight')
  expect(one.mock.lastCall).toEqual([6])
  await key(volume, 'End')
  expect(one.mock.lastCall).toEqual([10])
  await key(to, 'ArrowLeft')
  expect(two.mock.lastCall).toEqual([[2, 7]])
  expect(from?.getAttribute('aria-label')).toBe('From')
  // No label is drawn outside a Field: the thumbs point at none.
  expect(to?.hasAttribute('aria-labelledby')).toBe(false)
  expect(volume?.hasAttribute('aria-labelledby')).toBe(false)
  expect(error).not.toHaveBeenCalled()
})

it('slider: numbers in the language of the texts, and the form gets each thumb', async () => {
  await render(
    <ShapeonProvider texts={uz}>
      <form aria-label="Filter">
        <Slider
          aria-label="Narx"
          name="price"
          defaultValue={[1000, 250000]}
          max={500000}
          step={1000}
          formatOptions={{ style: 'currency', currency: 'UZS', maximumFractionDigits: 0 }}
          showValue
          marks={[0, 500000]}
        />
      </form>
    </ShapeonProvider>,
  )
  const [from] = thumbs()
  expect(from?.getAttribute('aria-valuetext')).toBe('1\u00a0000\u00a0so‘m')
  expect(from?.getAttribute('aria-label')).toBe('Narx, Eng kami')
  expect(find('[data-shapeon~="slider-value-text"]').textContent).toBe(
    '1\u00a0000\u00a0so‘m – 250\u00a0000\u00a0so‘m',
  )
  expect(find('[data-shapeon~="slider-marker"]').textContent).toBe('0\u00a0so‘m')
  expect(new FormData(find('form') as HTMLFormElement).getAll('price')).toEqual(['1000', '250000'])
})

it('slider: values that are no numbers, and a range the wrong way round', async () => {
  const change = vi.fn()
  await render(
    <>
      <Slider aria-label="A" value={Number.NaN} onValueChange={change} />
      <Slider aria-label="B" defaultValue={'7' as never} min={10} max={0} step={-1} />
      <Slider aria-label="C" defaultValue={[3, Number.POSITIVE_INFINITY, 9]} max={10} />
    </>,
  )
  const [a, b, c, d] = thumbs()
  expect(a?.getAttribute('aria-valuenow')).toBe('0')
  expect(b?.getAttribute('aria-valuemin')).toBe('0')
  expect(b?.getAttribute('aria-valuemax')).toBe('10')
  await key(b, 'ArrowRight')
  expect(b?.getAttribute('aria-valuenow')).toBe('1')
  expect([c?.getAttribute('aria-valuenow'), d?.getAttribute('aria-valuenow')]).toEqual(['3', '9'])
  expect(thumbs()).toHaveLength(4)
})

it('slider: limits the engine cannot work with, a currency Intl does not know, and marks', async () => {
  vi.spyOn(console, 'error').mockImplementation(() => {})
  await render(
    <>
      <Slider aria-label="Step" defaultValue={40} step={Number.POSITIVE_INFINITY} />
      <Slider aria-label="Gap" defaultValue={[2, 4]} max={10} minStepsBetweenThumbs={99} />
      <Slider aria-label="Flat" defaultValue={5} min={5} max={5} />
      <Slider
        aria-label="Money"
        defaultValue={3}
        formatOptions={{ style: 'currency', currency: 'NOT-A-CODE' }}
        marks={[0, 50, 50, Number.NaN, 100]}
        largeStep={-5}
      />
    </>,
  )
  const [step, from, to, flat, money] = thumbs()
  // An endless step leaves the value where it was, not at the start.
  expect(step?.getAttribute('aria-valuenow')).toBe('40')
  await key(step, 'ArrowRight')
  expect(step?.getAttribute('aria-valuenow')).toBe('41')
  // The thumbs keep the distance that fits between them.
  expect([from?.getAttribute('aria-valuenow'), to?.getAttribute('aria-valuenow')]).toEqual([
    '2',
    '4',
  ])
  expect(flat?.getAttribute('aria-valuemax')).toBe('6')
  expect(flat?.getAttribute('style')).not.toContain('NaN')
  expect(money?.getAttribute('aria-valuetext')).toBe('3')
  // A large step below zero is the engine's own: ten steps up, never back.
  await key(money, 'PageUp')
  expect(Number(money?.getAttribute('aria-valuenow'))).toBeGreaterThan(3)
  expect(
    [...document.querySelectorAll('[data-shapeon~="slider-marker"]')].map(
      (mark) => mark.textContent,
    ),
  ).toEqual(['0', '50', '100'])
})

let probed: ReturnType<typeof useSlider> | undefined
function SliderProbe() {
  probed = useSlider({ defaultValue: [10, 20] })
  return null
}

it('slider: setValue keeps the shape the app gave', async () => {
  await render(<SliderProbe />)
  await act(async () => probed?.setValue(50))
  expect(probed?.value).toEqual([10, 20])
  await act(async () => probed?.setValue([12, 18]))
  expect(probed?.value).toEqual([12, 18])
  expect(probed?.thumbLabel(1)).toBe('Maximum')
})

it('slider: parts, and a part outside its root says where it belongs', () => {
  const html = renderToString(
    <SliderRoot defaultValue={3}>
      <SliderThumb index={0} aria-label="Own" />
    </SliderRoot>,
  )
  expect(html).toContain('aria-valuenow="3"')
  expect(html).toMatch(/<input[^>]*hidden/)
  expect(() => renderToString(<SliderThumb index={0} />)).toThrow(
    '<SliderThumb> must be inside <SliderRoot>.',
  )
})

it('number input: the form gets the plain number, and a refused change is undone', async () => {
  const change = vi.fn()
  const usd = { style: 'currency', currency: 'USD' } as const
  const tree = (
    <form>
      <Field label="Price" description="Any">
        <NumberInput name="price" defaultValue={1234.5} formatOptions={usd} />
      </Field>
      <NumberInput aria-label="Zero" name="zero" value={0} onValueChange={change} />
      <NumberInput aria-label="Empty" name="empty" value={null} onValueChange={change} />
    </form>
  )
  expect(renderToString(tree)).toContain('value="$1,234.50"')
  await render(tree)
  const [price, zero, empty] = document.querySelectorAll<HTMLInputElement>('[role="spinbutton"]')
  expect(price?.value).toBe('$1,234.50')
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(price?.id)
  expect(price?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  expect([zero?.value, empty?.value, zero?.getAttribute('aria-label')]).toEqual(['0', '', 'Zero'])
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([
    ['price', '1234.5'],
    ['zero', '0'],
    ['empty', ''],
  ])
  await act(async () => {
    zero?.focus()
    if (zero) typeInto(zero, '7')
  })
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith(7))
  // The app kept 0.
  await vi.waitFor(() => expect(zero?.value).toBe('0'))
  expect(error).not.toHaveBeenCalled()
})

it('number input: after a refusal, the number from the app is written anew', async () => {
  const change = vi.fn()
  await render(<NumberInput aria-label="N" value={3} onValueChange={change} />)
  const input = find('input[role="spinbutton"]') as HTMLInputElement
  await act(async () => {
    input.focus()
    typeInto(input, '7.')
  })
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith(7))
  await vi.waitFor(() => expect(input.value).toBe('3'))
  await render(<NumberInput aria-label="N" value={7} onValueChange={change} />)
  await vi.waitFor(() => expect(input.value).toBe('7'))
})

/** Starts empty and takes every change. */
function Kept() {
  const [value, setValue] = useState<number | null>(null)
  return (
    <form>
      <NumberInput aria-label="K" name="k" value={value} onValueChange={setValue} />
    </form>
  )
}

it('number input: a reset goes back to the first value, also to null', async () => {
  await render(<Kept />)
  const input = find('input[role="spinbutton"]') as HTMLInputElement
  const sent = () => new FormData(find('form') as HTMLFormElement).get('k')
  await act(async () => {
    input.focus()
    typeInto(input, '5')
  })
  await vi.waitFor(() => expect(sent()).toBe('5'))
  await act(async () => {
    ;(find('form') as HTMLFormElement).reset()
    await new Promise((done) => setTimeout(done))
  })
  await vi.waitFor(() => expect([input.value, sent()]).toEqual(['', '']))
})

/** Types into a controlled input as the browser does, past React's own record of the value. */
function typeInto(input: HTMLInputElement, text: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value')?.set?.call(input, text)
  input.dispatchEvent(new Event('input', { bubbles: true }))
}

it('mask input: the form gets what was typed, and a refused change is undone', async () => {
  const change = vi.fn()
  const tree = (
    <form>
      <Field label="Phone" description="Any">
        <MaskInput mask="+998 (##) ###-##-##" name="phone" defaultValue="+998901234567" />
      </Field>
      <MaskInput aria-label="Kept" mask="##-##" name="kept" value="12" onValueChange={change} />
    </form>
  )
  expect(renderToString(tree)).toContain('value="+998 (90) 123-45-67"')
  await render(tree)
  const [phone, kept] = document.querySelectorAll<HTMLInputElement>('[data-shapeon~="mask-input"]')
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(phone?.id)
  expect(phone?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([
    ['phone', '901234567'],
    ['kept', '12'],
  ])
  await act(async () => {
    kept?.focus()
    if (kept) typeInto(kept, '12-3')
  })
  expect(change).toHaveBeenCalledWith('123', { text: '12-3', complete: false })
  // The app kept 12.
  expect(kept?.value).toBe('12')
  expect(error).not.toHaveBeenCalled()
})

it('pin input: boxes on the server, the code in the form, and a refused change is undone', async () => {
  const change = vi.fn()
  const tree = (
    <form>
      <Field label="Code" description="Any">
        <PinInput name="code" defaultValue="12" />
      </Field>
      <PinInput label="Kept" name="kept" count={2} value="1" onValueChange={change} />
    </form>
  )
  const html = renderToString(tree)
  expect(html.match(/aria-label="\d of 4"/g)).toHaveLength(4)
  await render(tree)
  const [code, kept] = document.querySelectorAll<HTMLElement>('[data-shapeon~="pin-input-control"]')
  expect(code?.getAttribute('aria-labelledby')).toBe(find('[data-shapeon~="field-label"]').id)
  const first = code?.querySelector('input') as HTMLInputElement
  expect(first.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([
    ['code', '12'],
    ['kept', '1'],
  ])
  const second = kept?.querySelectorAll('input')[1] as HTMLInputElement
  await act(async () => {
    second.focus()
    typeInto(second, '2')
  })
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith('12', { complete: true }))
  // The app kept 1.
  await vi.waitFor(() => expect(second.value).toBe(''))
  expect(error).not.toHaveBeenCalled()
})

it('pin input: autoSubmit sends a typed code, not one that a reset puts back; a new count counts', async () => {
  const submit = vi.fn((event: { preventDefault(): void }) => event.preventDefault())
  const tree = (count: number) => (
    <form onSubmit={submit}>
      <PinInput label="A" name="a" count={count} autoSubmit defaultValue="12" />
    </form>
  )
  await render(tree(2))
  const box = document.querySelectorAll<HTMLInputElement>(
    '[data-part="input"]',
  )[1] as HTMLInputElement
  await act(async () => {
    box.focus()
    typeInto(box, '3')
  })
  await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  await act(async () => {
    ;(find('form') as HTMLFormElement).reset()
    await new Promise((done) => setTimeout(done, 20))
  })
  expect(box.value).toBe('2')
  expect(submit).toHaveBeenCalledTimes(1)
  await render(tree(3))
  await vi.waitFor(() =>
    expect(
      [...document.querySelectorAll('[data-part="input"]')].map((one) =>
        one.getAttribute('aria-label'),
      ),
    ).toEqual(['1 of 3', '2 of 3', '3 of 3']),
  )
})

/** The list is placed by a library that watches its size, which jsdom cannot. */
function stubResizeObserver() {
  vi.stubGlobal(
    'ResizeObserver',
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  )
}

it('combobox: the label on the server, the value in the form, and a field names it', async () => {
  stubResizeObserver()
  const tree = (
    <form>
      <Field label="Town" description="Any">
        <Combobox name="town" items={items} defaultValue={2} />
      </Field>
      <Combobox label="Plain" items={items} />
    </form>
  )
  const html = renderToString(tree)
  expect(html).toContain('value="Two"')
  expect(html).toContain('type="hidden" name="town" value="2"')
  await render(tree)
  const [town, plain] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(town?.id)
  expect(town?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  // Without a name, nothing; the text of the input never goes.
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([['town', '2']])
  await act(async () => {
    plain?.focus()
    if (plain) typeInto(plain, 'on')
  })
  await vi.waitFor(() =>
    expect([...document.querySelectorAll('[role="option"]')].map((el) => el.textContent)).toEqual([
      'One',
    ]),
  )
  // An emptied input is no value.
  await act(async () => {
    town?.focus()
    if (town) typeInto(town, '')
  })
  await vi.waitFor(() => expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([]))
  expect(error).not.toHaveBeenCalled()
})

it('combobox: a refused change keeps the label, and a reset goes back to the first value', async () => {
  stubResizeObserver()
  const change = vi.fn()
  await render(
    <form>
      <Combobox label="Kept" name="kept" items={items} value={1} onValueChange={change} />
      <Combobox label="Own" name="own" items={items} />
    </form>,
  )
  const [kept, own] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  const pick = async (input: HTMLInputElement | undefined, label: string) => {
    await act(async () => {
      input?.focus()
      input?.click()
    })
    const option = await vi.waitFor(() => {
      const list = document.getElementById(input?.getAttribute('aria-controls') ?? '')
      const found = [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(
        (el) => el.textContent === label,
      )
      if (!found) throw new Error(`no option ${label}`)
      return found
    })
    await act(async () => {
      option.click()
      // The engine gives focus back to the input a frame later.
      await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
    })
  }
  await pick(kept, 'Two')
  expect(change).toHaveBeenCalledWith(2, { item: items[1] })
  await vi.waitFor(() => expect(kept?.value).toBe('One'))
  await pick(own, 'Two')
  await vi.waitFor(() => expect(own?.value).toBe('Two'))
  const sent = () => [...new FormData(find('form') as HTMLFormElement)]
  expect(sent()).toEqual([
    ['kept', '1'],
    ['own', '2'],
  ])
  await act(async () => {
    ;(find('form') as HTMLFormElement).reset()
    await new Promise((done) => setTimeout(done))
  })
  await vi.waitFor(() => expect([own?.value, sent()]).toEqual(['', [['kept', '1']]]))
  expect(error).not.toHaveBeenCalled()
})

it('combobox: no clear button for a value whose item is not known yet, nor where it cannot change', async () => {
  stubResizeObserver()
  await render(
    <>
      <Combobox label="Known" items={items} value={1} clearable />
      <Combobox label="Unknown" items={items} value={9} clearable />
      <Combobox label="Read only" items={items} value={1} readOnly clearable />
      <Combobox label="Disabled" items={items} value={1} disabled clearable />
    </>,
  )
  const buttons = document.querySelectorAll<HTMLButtonElement>(
    '[data-shapeon~="combobox-clear-trigger"]',
  )
  expect([...buttons].map((button) => button.hidden)).toEqual([false, true, true, true])
  expect(buttons[0]?.getAttribute('aria-label')).toBe('Clear')
})

it('combobox: a refused clear keeps the label; with `multiple` the button takes out every value', async () => {
  stubResizeObserver()
  const one = vi.fn()
  const many = vi.fn()
  await render(
    <>
      <Combobox label="Kept" items={items} value={1} onValueChange={one} clearable />
      <Combobox label="Many" items={items} multiple value={[1, 2]} onValueChange={many} clearable />
    </>,
  )
  const [kept] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  const [clearOne, clearMany] = document.querySelectorAll<HTMLButtonElement>(
    '[data-shapeon~="combobox-clear-trigger"]',
  )
  await act(async () => clearOne?.click())
  expect(one).toHaveBeenCalledWith(null, { item: null })
  // Two frames: the engine writes the text of the input a frame after a change.
  await act(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done))))
  expect(kept?.value).toBe('One')
  expect(clearOne?.hidden).toBe(false)
  await act(async () => clearMany?.click())
  expect(many).toHaveBeenCalledWith([], { items: [] })
})

it('multi-select: every value in the form, in the order of the items; refused, reset, required', async () => {
  stubResizeObserver()
  // jsdom cannot scroll; the engine scrolls the highlighted option into view.
  Element.prototype.scrollTo ??= () => {}
  const three = [...items, { value: 3, label: 'Three' }]
  const change = vi.fn()
  const tree = (
    <form>
      <MultiSelect label="Own" name="own" items={three} defaultValue={[3, 1]} />
      <MultiSelect label="Kept" name="kept" items={three} value={[2]} onValueChange={change} />
      <MultiSelect label="Needed" items={three} required />
    </form>
  )
  // On the server: the labels in the order of the items.
  expect(renderToString(tree)).toContain('One, Three')
  await render(tree)
  const form = find('form') as HTMLFormElement
  const sent = () => [...new FormData(form)]
  expect(sent()).toEqual([
    ['own', '1'],
    ['own', '3'],
    ['kept', '2'],
  ])
  const [own, kept, needed] = document.querySelectorAll<HTMLElement>('[role="combobox"]')
  const pick = async (trigger: HTMLElement | undefined, label: string) => {
    await act(async () => trigger?.click())
    const option = await vi.waitFor(() => {
      const list = document.getElementById(trigger?.getAttribute('aria-controls') ?? '')
      const found = [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(
        (el) => el.textContent === label,
      )
      if (!found) throw new Error(`no option ${label}`)
      return found
    })
    await act(async () => option.click())
    // The list stays open after a pick: closed by its trigger, as a second click does.
    expect(trigger?.getAttribute('aria-expanded')).toBe('true')
    await act(async () => trigger?.click())
    await vi.waitFor(() => expect(trigger?.getAttribute('aria-expanded')).toBe('false'))
  }
  // Numbers stay numbers, in the order of the items.
  await pick(own, 'Two')
  await vi.waitFor(() => expect(own?.textContent).toBe('One, Two, Three'))
  // The app refuses: the values stay.
  await pick(kept, 'One')
  expect(change).toHaveBeenCalledWith([1, 2], { items: [three[0], three[1]] })
  await vi.waitFor(() => expect(kept?.textContent).toBe('Two'))
  expect(sent()).toEqual([
    ['own', '1'],
    ['own', '2'],
    ['own', '3'],
    ['kept', '2'],
  ])
  // Required: at least one value.
  const native = form.querySelectorAll('select')[2] as HTMLSelectElement
  expect(native.checkValidity()).toBe(false)
  await pick(needed, 'Three')
  await vi.waitFor(() => expect(native.checkValidity()).toBe(true))
  await act(async () => {
    form.reset()
    await new Promise((done) => setTimeout(done))
  })
  await vi.waitFor(() => expect(own?.textContent).toBe('One, Three'))
  expect(error).not.toHaveBeenCalled()
})

it('date picker: in the format of the app', async () => {
  await render(
    <form>
      <DatePicker label="Day" name="day" format="dd | mm | yyyy" defaultValue="2026-12-18" />
    </form>,
  )
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  expect([input.value, input.placeholder]).toEqual(['18 | 12 | 2026', 'dd | mm | yyyy'])
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([['day', '2026-12-18']])
})

it('date picker: text on the server, ISO in the form, a refused day goes back', async () => {
  stubResizeObserver()
  const change = vi.fn()
  const tree = (
    <form>
      <Field label="Delivery" description="Any">
        <DatePicker name="delivery" defaultValue="2026-12-18" />
      </Field>
      <DatePicker label="Kept" name="kept" value="2026-12-15" onValueChange={change} />
      <DateRangePicker
        label="Stay"
        startName="from"
        endName="to"
        defaultValue={{ start: '2026-12-10', end: '2026-12-03' }}
      />
    </form>
  )
  const html = renderToString(tree)
  expect(html).toContain('value="12/18/2026"')
  expect(html).toContain('type="hidden" name="delivery" value="2026-12-18"')
  await render(tree)
  const inputs = document.querySelectorAll<HTMLInputElement>('[data-shapeon~="date-picker-input"]')
  const [delivery, kept, from, to] = inputs
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(delivery?.id)
  expect(delivery?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  // A range in its order; the form gets ISO dates, never the text of the inputs.
  expect([from?.value, to?.value]).toEqual(['12/03/2026', '12/10/2026'])
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([
    ['delivery', '2026-12-18'],
    ['kept', '2026-12-15'],
    ['from', '2026-12-03'],
    ['to', '2026-12-10'],
  ])
  // Refused: the text goes back.
  await act(async () => {
    kept?.focus()
    if (kept) typeInto(kept, '12/20/2026')
    kept?.blur()
  })
  expect(change).toHaveBeenCalledWith('2026-12-20')
  await vi.waitFor(() => expect(kept?.value).toBe('12/15/2026'))
  expect(error).not.toHaveBeenCalled()
})

it('date picker: a day typed and refused before the last one is shown keeps its text and mark', async () => {
  stubResizeObserver()
  await render(<DatePicker label="Deadline" min="2026-01-01" max="2026-12-31" />)
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  const enter = () =>
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  // Both in one turn: React renders the first day only after the second is typed.
  await act(async () => {
    input.focus()
    typeInto(input, '12/20/2026')
    enter()
    await Promise.resolve()
    typeInto(input, '01/05/2027')
    enter()
  })
  // The engine writes the text of a new value a frame later.
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(input.value).toBe('01/05/2027')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(input.validationMessage).not.toBe('')
  expect(find('input[type="hidden"]')).toBeNull()
})

it('date picker: a text typed right after a day is chosen is not written over', async () => {
  stubResizeObserver()
  await render(<DatePicker label="Deadline" />)
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  await act(async () => {
    input.focus()
    typeInto(input, '12/20/2026')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await Promise.resolve()
    // Before the engine writes the text of that day, a frame later.
    typeInto(input, '12/2')
  })
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(input.value).toBe('12/2')
})

/** Sets the day of `AppPicker` from a test. */
let setDay: (day: string) => void = () => {}

/** A picker whose day the app holds, and sets on its own too. */
function AppPicker() {
  const [day, set] = useState<string | null>('2026-02-01')
  setDay = set
  return (
    <DatePicker label="Deadline" max="2026-12-31" value={day} onValueChange={(next) => set(next)} />
  )
}

/** Sets the day of `StubbornPicker`, which takes no change from the user. */
let setOwnDay: (day: string) => void = () => {}

function StubbornPicker() {
  const [day, set] = useState<string | null>('2026-02-01')
  setOwnDay = set
  return <DatePicker label="Deadline" value={day} onValueChange={() => {}} />
}

it('date picker: a day the app refused and then sets on its own is written', async () => {
  stubResizeObserver()
  await render(<StubbornPicker />)
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  const frame = () => act(() => new Promise((done) => setTimeout(done, 50)))
  await act(async () => {
    input.focus()
    typeInto(input, '01/10/2026')
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  })
  await frame()
  // Refused: the text of the app's day comes back.
  expect(input.value).toBe('02/01/2026')
  await act(async () => typeInto(input, '1'))
  await act(async () => setOwnDay('2026-01-10'))
  await frame()
  expect(input.value).toBe('01/10/2026')
})

it('date picker: a day the app sets again later clears a refusal', async () => {
  stubResizeObserver()
  await render(<AppPicker />)
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  const enter = () =>
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  const frame = () => act(() => new Promise((done) => setTimeout(done, 50)))
  // A day the user chose, then one the app sets on its own.
  await act(async () => {
    input.focus()
    typeInto(input, '01/10/2026')
    enter()
  })
  await frame()
  await act(async () => setDay('2026-03-01'))
  await frame()
  // Refused, then the app sets the first day again: the value changed, the text goes with it.
  await act(async () => {
    typeInto(input, '01/05/2027')
    enter()
  })
  expect(input.getAttribute('aria-invalid')).toBe('true')
  await act(async () => setDay('2026-01-10'))
  await frame()
  expect(input.getAttribute('aria-invalid')).toBeNull()
  expect(input.value).toBe('01/10/2026')
})

it('file upload: on the server, and in a field', async () => {
  const tree = (
    <form>
      <Field label="Photo" description="Any">
        <FileUpload name="photo" accept="image/*" />
      </Field>
      <FileUpload label="Docs" name="docs" maxFiles={2} accept={['.pdf', '.txt']} form="other" />
    </form>
  )
  const html = renderToString(tree)
  expect(html).toContain('type="file"')
  expect(html).toContain('Choose a file')
  expect(html).toContain('Choose files')
  await render(tree)
  const [photo, docs] = document.querySelectorAll<HTMLInputElement>('input[type="file"]')
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(photo?.id)
  expect(find('[data-shapeon~="file-upload-trigger"]').getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  expect([photo?.accept, photo?.multiple, photo?.name]).toEqual(['image/*', false, 'photo'])
  // The browser checks the kinds of file too; the picker shows only them.
  expect([docs?.accept, docs?.multiple, docs?.getAttribute('form')]).toEqual([
    '.pdf,.txt',
    true,
    'other',
  ])
  expect(error).not.toHaveBeenCalled()
})

it('texts: a provider gives its words and language; an inner one and a prop win', async () => {
  stubResizeObserver()
  const tree = (
    <ShapeonProvider texts={uz}>
      <DatePicker label="Sana" name="day" defaultValue="2026-12-18" />
      <FileUpload label="Hujjat" name="doc" />
      <ShapeonProvider texts={{ pagination: { next: 'Oldinga' } }}>
        <Pagination pageCount={3} previousLabel="Ortga" />
      </ShapeonProvider>
    </ShapeonProvider>
  )
  // The same words on the server.
  const html = renderToString(tree)
  expect(html).toContain('value="18.12.2026"')
  expect(html).toContain('placeholder="kk.oo.yyyy"')
  expect(html).toContain('Faylni shu yerga tashlang yoki')
  await render(tree)
  const name = (text: string) => document.querySelector(`[aria-label="${text}"]`)
  expect(name('Kalendarni ochish')).not.toBeNull()
  expect(name('Oldinga')).not.toBeNull()
  expect(name('Ortga')).not.toBeNull()
  expect(name('2-sahifa')).not.toBeNull()
  expect(find('[data-shapeon~="pagination-root"]').getAttribute('aria-label')).toBe('Sahifalar')
  expect(find('[data-shapeon~="file-upload-trigger"]').textContent).toBe('faylni tanlang')
  expect(error).not.toHaveBeenCalled()
})

it('combobox: each search gets a signal that the next one ends', async () => {
  stubResizeObserver()
  const searches: AbortSignal[] = []
  await render(
    <Combobox
      label="Signals"
      items={items}
      filter={false}
      onSearchChange={(_text, { signal }) => searches.push(signal)}
    />,
  )
  const input = find('input[role="combobox"]') as HTMLInputElement
  await act(async () => {
    input.focus()
    typeInto(input, 'o')
  })
  await act(async () => typeInto(input, 'on'))
  await vi.waitFor(() => expect(searches.length).toBeGreaterThanOrEqual(2))
  expect(searches.slice(0, -1).every((signal) => signal.aborted)).toBe(true)
  expect(searches[searches.length - 1]?.aborted).toBe(false)
  expect(error).not.toHaveBeenCalled()
})

it('combobox: the label stays when results leave its item out, and Escape gives up typing', async () => {
  stubResizeObserver()
  const change = vi.fn()
  const view = (shown: typeof items) => (
    <Combobox
      label="Kept"
      items={shown}
      filter={false}
      value={1}
      onValueChange={change}
      open={false}
    />
  )
  await render(view(items))
  const input = find('[role="combobox"]') as HTMLInputElement
  expect(input.value).toBe('One')
  // Results from a server without the selected item.
  await render(view(items.slice(1)))
  expect(input.value).toBe('One')
  await act(async () => {
    input.focus()
    typeInto(input, 'Tw')
  })
  expect(input.value).toBe('Tw')
  // The list is closed: the engine says nothing about Escape there.
  await act(async () => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  })
  await vi.waitFor(() => expect(input.value).toBe('One'))
  expect(change).not.toHaveBeenCalled()
  expect(error).not.toHaveBeenCalled()
})

it('combobox: Enter right after results from a server came picks the first, before the engine highlights it', async () => {
  stubResizeObserver()
  const settle = () => act(() => new Promise((done) => setTimeout(done, 50)))
  const highlighted = () => find('[role=option][data-highlighted]')?.textContent
  /** Types, then results come and Enter goes in the same moment: before the engine's highlight. */
  const enterAsResultsCome = async (results: typeof items, loading: boolean) => {
    const change = vi.fn()
    const view = (shown: typeof items, busy: boolean) => (
      <StrictMode>
        <Combobox
          key={String(loading)}
          label="Found"
          items={shown}
          filter={false}
          loading={busy}
          onValueChange={change}
        />
      </StrictMode>
    )
    await act(async () => root.render(view(items, false)))
    const input = find('[role="combobox"]') as HTMLInputElement
    await act(async () => {
      input.focus()
      typeInto(input, 'Tw')
    })
    await settle()
    // The engine highlighted the first of the items before the results.
    expect(highlighted()).toBe('One')
    act(() => {
      flushSync(() => root.render(view(results, loading)))
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    })
    await settle()
    return change
  }
  // The results left the highlighted item out: Enter picks their first, as in a search box.
  expect(await enterAsResultsCome(items.slice(1), false)).toHaveBeenCalledWith(
    2,
    expect.objectContaining({ item: items[1] }),
  )
  // More results are on their way: the list on the page is for a text typed before.
  expect(await enterAsResultsCome(items.slice(1), true)).not.toHaveBeenCalled()
})

it('combobox: a list opened again, not typed in, keeps its value on an Enter as results come', async () => {
  stubResizeObserver()
  const change = vi.fn()
  const view = (shown: typeof items) => (
    <StrictMode>
      <Combobox
        label="Found"
        items={shown}
        filter={false}
        defaultValue={1}
        onValueChange={change}
      />
    </StrictMode>
  )
  await act(async () => root.render(view(items)))
  const input = find('[role="combobox"]') as HTMLInputElement
  // Typed once, then left: the list closes with the value's label in the input.
  await act(async () => {
    input.focus()
    typeInto(input, 'On')
  })
  await act(async () => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  })
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(input.value).toBe('One')
  // Opened again with a click: not suggesting, so the engine picks no result by itself.
  await act(async () => input.click())
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(find('[role=listbox]')).not.toBeNull()
  act(() => {
    flushSync(() => root.render(view(items.slice(1))))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  })
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(change).not.toHaveBeenCalled()
})

it('combobox: no Enter pick from results that came before the last typing', async () => {
  stubResizeObserver()
  const change = vi.fn()
  await render(<Combobox label="Found" items={items} filter={false} onValueChange={change} />)
  const input = find('[role="combobox"]') as HTMLInputElement
  const settle = () => act(() => new Promise((done) => setTimeout(done, 50)))
  const key = async (name: string) => {
    await act(async () => {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
    })
    await settle()
  }
  await act(async () => input.focus())
  await key('ArrowDown')
  expect(find('[role=option][data-highlighted]')?.textContent).toBe('One')
  // Typing after the arrow: the engine forgets the highlight; the results on the page are for
  // the text before, as when an app waits a moment before it searches.
  await act(async () => typeInto(input, 'T'))
  await settle()
  expect(find('[role=option][data-highlighted]')).toBeNull()
  await key('Enter')
  expect(change).not.toHaveBeenCalled()
})

it('combobox with several values: a pick empties the input at once, before the next render', async () => {
  stubResizeObserver()
  const change = vi.fn()
  await render(<Combobox label="Stops" items={items} multiple onValueChange={change} />)
  const input = find('[role="combobox"]') as HTMLInputElement
  await act(async () => {
    input.focus()
    typeInto(input, 'Tw')
  })
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(find('[role=option][data-highlighted]')?.textContent).toBe('Two')
  // A key typed right after the pick goes into an empty input, not after the old text. The engine
  // handles a key a microtask later; React renders the pick only when the act ends.
  await act(async () => {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await Promise.resolve()
    await Promise.resolve()
    expect(change).toHaveBeenCalledWith([2], expect.anything())
    expect(input.value).toBe('')
  })
  await act(() => new Promise((done) => setTimeout(done, 50)))
  expect(change).toHaveBeenCalledWith([2], expect.anything())
  expect(input.value).toBe('')
})

let counted: ReturnType<typeof useNumberInput> | undefined

/** A number input worked from outside, with its value shown next to it. */
function Counted() {
  const count = useNumberInput({ name: 'count', defaultValue: 1 })
  counted = count
  return (
    <>
      <NumberInput api={count} label="Count" />
      <output>{count.value}</output>
    </>
  )
}

it('works on the state of its hook, from outside', async () => {
  await render(<Counted />)
  await act(async () => counted?.setValue(5))
  expect(find('output').textContent).toBe('5')
  expect((find('input[name="count"]') as HTMLInputElement).value).toBe('5')
  expect(error).not.toHaveBeenCalled()
})

function WithOptions() {
  return <NumberInputRoot api={useNumberInput({})} min={2} />
}

function OutOfField() {
  const count = useNumberInput({})
  return (
    <Field label="Count">
      <NumberInput api={count} />
    </Field>
  )
}

function InField() {
  return <NumberInput api={useNumberInput({})} />
}

it('says that options next to an api go to its hook, and a hook out of the Field', async () => {
  await render(<WithOptions />)
  expect(error).toHaveBeenCalledWith(expect.stringContaining('min go to its hook'))
  error.mockClear()
  await render(<OutOfField />)
  expect(error).toHaveBeenCalledWith(expect.stringContaining('another Field than its hook'))
  error.mockClear()
  await render(
    <Field label="Count">
      <InField />
    </Field>,
  )
  expect(error).not.toHaveBeenCalled()
})

/** Every component with state, each given the api of its hook. */
function AllGiven() {
  return (
    <>
      <Checkbox api={useCheckbox({})}>Box</Checkbox>
      <CheckboxGroup api={useCheckboxGroup({ items })} label="Group" />
      <Combobox api={useCombobox({ items })} label="Search" />
      <DatePicker api={useDatePicker({ name: 'day' })} label="Day" />
      <DateRangePicker api={useDateRangePicker({ startName: 'from' })} label="Stay" />
      <Dialog api={useDialog({})} title="Dialog" />
      <Popover api={usePopover({})} title="Popover" />
      <Drawer api={useDrawer({})} title="Drawer" />
      <PasswordInput api={usePasswordInput({})} aria-label="Password" />
      <Steps api={useSteps({ count: 2 })} items={[{ label: 'One' }, { label: 'Two' }]} />
      <FileUpload api={useFileUpload({ name: 'files', maxFiles: 3 })} label="Files" />
      <MaskInput api={useMaskInput({ mask: '##-##' })} aria-label="Code" />
      <Menu api={useMenu({})} items={items}>
        Menu
      </Menu>
      <MultiSelect api={useMultiSelect({ items })} label="Many" />
      <NumberInput api={useNumberInput({})} label="Number" />
      <Pagination api={usePagination({ pageCount: 5 })} />
      <PinInput api={usePinInput({ count: 6 })} label="Pin" />
      <RadioGroup api={useRadioGroup({ items })} label="Radio" />
      <Select api={useSelect({ items })} label="One" />
      <Switch api={useSwitch({})}>Switch</Switch>
      <Tabs api={useTabs({ defaultValue: 1 })} items={tabs} />
      <Tooltip api={useTooltip({})} content="Hint">
        Hover
      </Tooltip>
    </>
  )
}

it('takes the api of its hook in every component with state, saying nothing', async () => {
  await render(<AllGiven />)
  expect(error).not.toHaveBeenCalled()
  // The lists come from the hooks.
  expect(document.querySelectorAll('[data-shapeon~="radio-group-item"]')).toHaveLength(2)
  expect(document.querySelectorAll('[data-shapeon~="checkbox-group-root"] input')).toHaveLength(2)
  // So do the options that the simple forms draw from.
  expect(document.querySelectorAll('[data-shapeon~="pin-input-input"]')).toHaveLength(6)
  expect(find('[data-shapeon~="file-upload-trigger"]').textContent).toBe('Choose files')
})

interface Worked {
  day: UseDatePickerReturn
  stay: UseDateRangePickerReturn
  one: UseSelectReturn
  many: UseMultiSelectReturn
  pin: UsePinInputReturn
  number: UseNumberInputReturn
  mask: UseMaskInputReturn
}
let worked: Worked | undefined

/** Components worked only through the same names. */
function Named() {
  worked = {
    day: useDatePicker({ name: 'day', defaultValue: '2026-12-18', max: '2026-12-31' }),
    stay: useDateRangePicker({ startName: 'from', endName: 'to' }),
    one: useSelect({ items }),
    many: useMultiSelect({ items }),
    pin: usePinInput({}),
    number: useNumberInput({ defaultValue: 5 }),
    mask: useMaskInput({ mask: '##-##' }),
  }
  return (
    <>
      <DatePicker api={worked.day} label="Day" />
      <DateRangePicker api={worked.stay} label="Stay" />
      <Select api={worked.one} label="One" />
      <MultiSelect api={worked.many} label="Many" />
      <PinInput api={worked.pin} label="Pin" />
      <NumberInput api={worked.number} label="Number" />
      <MaskInput api={worked.mask} aria-label="Code" />
    </>
  )
}

it('works every component through the same names', async () => {
  await render(<Named />)
  const now = () => worked as Worked
  // A day, its calendar, and the month after only within `max`.
  expect(now().day.value).toBe('2026-12-18')
  expect(now().day.canGoNext).toBe(false)
  expect(now().day.canGoPrev).toBe(true)
  await act(async () => now().day.goToPrev())
  expect(now().day.calendar().title).toBe('November 2026')
  expect(now().day.canGoNext).toBe(true)
  await act(async () => now().day.setValue('2026-12-20'))
  expect(now().day.value).toBe('2026-12-20')
  await act(async () => now().day.clear())
  expect(now().day.value).toBe(null)
  // A range is a whole range or nothing.
  await act(async () => now().stay.setValue({ start: '2026-12-01', end: '2026-12-05' }))
  expect(now().stay.value).toEqual({ start: '2026-12-01', end: '2026-12-05' })
  await act(async () => now().stay.setValue({ start: '2026-12-09', end: '2026-12-07' }))
  expect(now().stay.value).toEqual({ start: '2026-12-07', end: '2026-12-09' })
  // Lists: one, many, one out of many.
  await act(async () => now().one.setValue(2))
  expect(now().one.value).toBe(2)
  await act(async () => now().one.clear())
  expect(now().one.value).toBe(null)
  await act(async () => now().many.setValue([1, 2]))
  await act(async () => now().many.remove(1))
  expect(now().many.value).toEqual([2])
  await act(async () => now().many.clear())
  expect(now().many.value).toEqual([])
  // Inputs.
  await act(async () => now().pin.setValue('12'))
  await act(async () => now().pin.clear())
  expect(now().pin.value).toBe('')
  await act(async () => now().number.clear())
  expect(now().number.value).toBe(null)
  await act(async () => now().mask.setValue('12-34'))
  expect([now().mask.value, now().mask.text]).toEqual(['1234', '12-34'])
  await act(async () => now().mask.clear())
  expect(now().mask.value).toBe('')
  expect(error).not.toHaveBeenCalled()
})

interface Focused {
  one: UseSelectReturn
  many: UseMultiSelectReturn
  mask: UseMaskInputReturn
  box: UseCheckboxReturn
  toggle: UseSwitchReturn
  search: UseComboboxReturn
}
let focused: Focused | undefined

function Focusable() {
  focused = {
    one: useSelect({ items }),
    many: useMultiSelect({ items }),
    mask: useMaskInput({ mask: '##-##' }),
    box: useCheckbox({}),
    toggle: useSwitch({}),
    search: useCombobox({ items }),
  }
  return (
    <>
      <Select api={focused.one} label="One" />
      <MultiSelect api={focused.many} label="Many" />
      <MaskInput api={focused.mask} aria-label="Code" />
      <Checkbox api={focused.box}>Box</Checkbox>
      <Switch api={focused.toggle}>Switch</Switch>
      <Combobox api={focused.search} label="Search" />
    </>
  )
}

it('focuses each control from outside, and clears a combobox with its text', async () => {
  await render(<Focusable />)
  const now = () => focused as Focused
  const focusOf = async (api: { focus(): void }, selector: string) => {
    await act(async () => api.focus())
    expect(document.activeElement).toBe(find(selector))
  }
  await focusOf(now().one, '[data-shapeon~="select-trigger"]')
  await focusOf(now().many, '[data-shapeon~="multi-select-trigger"]')
  await focusOf(now().mask, '[data-shapeon~="mask-input"]')
  await focusOf(now().box, '[data-shapeon~="checkbox-root"] input')
  await focusOf(now().toggle, '[data-shapeon~="switch-root"] input')
  await act(async () => now().search.setValue(1))
  expect(now().search.text).toBe('One')
  await act(async () => now().search.clear())
  expect([now().search.value, now().search.text]).toEqual([null, ''])
  expect((find('[data-shapeon~="combobox-input"]') as HTMLInputElement).value).toBe('')
  expect(error).not.toHaveBeenCalled()
})

it('takes the signs of the simple forms, and lets your style win over its own', async () => {
  const shop = createToaster()
  await render(
    <>
      <NumberInput label="Count" increment="Add" decrement="Less" />
      <Pagination pageCount={20} defaultPage={10} previous="Back" next="On" ellipsis="gap" />
      <DateRangePicker label="Stay" separator="to" />
      <Toaster toaster={shop} close="Shut" />
      <Checkbox style={{ position: 'absolute', color: 'red' }}>Box</Checkbox>
    </>,
  )
  await act(async () => {
    shop.show({ title: 'Saved' })
  })
  const text = (selector: string) => find(selector).textContent
  expect(text('[data-shapeon~="number-input-increment-trigger"]')).toBe('Add')
  expect(text('[data-shapeon~="number-input-decrement-trigger"]')).toBe('Less')
  expect(text('[data-shapeon~="pagination-previous"]')).toBe('Back')
  expect(text('[data-shapeon~="pagination-next"]')).toBe('On')
  expect(text('[data-shapeon~="pagination-ellipsis"]')).toBe('gap')
  expect(text('[data-shapeon~="date-picker-separator"]')).toBe('to')
  expect(text('[data-shapeon~="toast-close"]')).toBe('Shut')
  // Shapeon needs a position on the label; yours wins, and the rest of yours stays.
  const box = find('[data-shapeon~="checkbox-root"]')
  expect([box.style.position, box.style.color]).toEqual(['absolute', 'red'])
  expect(error).not.toHaveBeenCalled()
})

it('shows nothing for a sign given as null, and keeps its own style for an undefined one', async () => {
  await render(
    <>
      <NumberInput label="Count" increment={null} />
      <Switch style={{ position: undefined, color: 'blue' }}>Switch</Switch>
    </>,
  )
  expect(find('[data-shapeon~="number-input-increment-trigger"]').textContent).toBe('')
  const toggle = find('[data-shapeon~="switch-root"]')
  expect([toggle.style.position, toggle.style.color]).toEqual(['relative', 'blue'])
})

it('select: a virtual list draws part of its items, each with its place among all', async () => {
  stubResizeObserver()
  const items = Array.from({ length: 1000 }, (_, at) => ({
    value: at + 1,
    label: `Item ${at + 1}`,
  }))
  await render(<Select label="Many" items={items} defaultOpen virtual />)
  // The list opens after the first render.
  await vi.waitFor(() =>
    expect(document.querySelectorAll('[role="option"]').length).toBeGreaterThan(0),
  )
  const options = document.querySelectorAll('[role="option"]')
  expect(options.length).toBeLessThan(100)
  expect(options[0]?.getAttribute('aria-setsize')).toBe('1000')
  expect(options[0]?.getAttribute('aria-posinset')).toBe('1')
  expect(document.querySelector('[data-shapeon="select-space"]')?.getAttribute('aria-hidden')).toBe(
    'true',
  )
})

const stars = (root: ParentNode = document) => [
  ...root.querySelectorAll<HTMLElement>('[data-shapeon~="rating-group-item"]'),
]
const frame = () => act(() => new Promise<void>((done) => requestAnimationFrame(() => done())))
/** A key as the browser sends it: one that can be prevented. */
const press = async (element: HTMLElement | undefined, name: string) => {
  await act(async () => {
    element?.focus()
    element?.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    )
  })
  await frame()
}

it('rating: on the server, named and described by its field, the input checked', () => {
  const html = renderToString(
    <Field label="Service" description="From 1 to 5.">
      <RatingGroup name="service" defaultValue={3} />
    </Field>,
  )
  expect(html.match(/role="radio"/g)).toHaveLength(5)
  expect(html).toContain('aria-checked="true"')
  const input = html.match(/<input[^>]*>/)?.[0]
  expect(input).toContain('type="radio"')
  expect(input).toContain('value="3"')
  expect(input).toContain('checked=""')
  expect(input).toContain('name="service"')
  expect(error).not.toHaveBeenCalled()
})

function Rated({ change }: { change: (value: number | null) => void }) {
  const [value, setValue] = useState<number | null>(2)
  return (
    <RatingGroup
      label="Service"
      value={value}
      onValueChange={(next) => {
        change(next)
        setValue(next)
      }}
    />
  )
}

it('rating: keys change it, the app has the last word, below the first star there is none', async () => {
  const change = vi.fn()
  await render(<Rated change={change} />)
  const [one, two] = stars()
  expect(two?.tabIndex).toBe(0)
  await press(two, 'ArrowRight')
  expect(change.mock.lastCall).toEqual([3])
  expect(document.activeElement?.getAttribute('aria-posinset')).toBe('3')
  await press(document.activeElement as HTMLElement, 'Home')
  await press(document.activeElement as HTMLElement, 'ArrowLeft')
  expect(change.mock.lastCall).toEqual([null])
  // No star is the rating: the first takes the focus, and Tab finds it.
  expect(document.activeElement).toBe(one)
  expect(one?.tabIndex).toBe(0)
  await press(one, 'End')
  expect(change.mock.lastCall).toEqual([5])
  expect(find('[role=radiogroup]').getAttribute('aria-labelledby')).toBe(
    find('[data-shapeon~="rating-group-label"]').id,
  )
  expect(error).not.toHaveBeenCalled()
})

it('rating: the form gets the rating under its name, nothing for none, and asks when required', async () => {
  await render(
    <form aria-label="Review">
      <RatingGroup aria-label="Food" name="food" defaultValue={3.5} allowHalf />
      <RatingGroup aria-label="Service" name="service" required />
      <RatingGroup aria-label="Average" name="average" required readOnly />
      <RatingGroup aria-label="Off" name="off" defaultValue={2} disabled />
      <RatingGroup aria-label="Nameless" defaultValue={4} />
    </form>,
  )
  const form = find('form') as HTMLFormElement
  expect([...new FormData(form)]).toEqual([['food', '3.5']])
  // A required rating with none stops the form; a read-only one is not asked for.
  expect(form.checkValidity()).toBe(false)
  const [service, average] = [
    ...form.querySelectorAll<HTMLInputElement>('[name=service], [name=average]'),
  ]
  expect(service?.validity.valueMissing).toBe(true)
  expect(average?.required).toBe(false)
  expect(find('[aria-label="Food"]').getAttribute('aria-required')).toBeNull()
  expect(find('[aria-label="Service"]').getAttribute('aria-required')).toBe('true')
  // The input is no radio for screen readers, and the keys go on to the stars.
  expect(service?.getAttribute('aria-hidden')).toBe('true')
  expect(service?.tabIndex).toBe(-1)
  await act(async () => service?.click())
  await frame()
  expect(service?.checked).toBe(false)
  expect(document.activeElement?.getAttribute('aria-label')).toBe('1 star')
  await press(stars(find('[aria-label="Service"]'))[2], 'ArrowRight')
  expect([...new FormData(form)]).toEqual([
    ['food', '3.5'],
    ['service', '1'],
  ])
  expect(form.checkValidity()).toBe(true)
})

it('rating: the names of the stars in the language of the texts', async () => {
  await render(
    <>
      <RatingGroup aria-label="En" defaultValue={2} />
      <ShapeonProvider texts={uz}>
        <RatingGroup aria-label="Uz" defaultValue={3.5} allowHalf />
      </ShapeonProvider>
      <ShapeonProvider texts={ru}>
        <RatingGroup aria-label="Ru" defaultValue={2.5} allowHalf />
      </ShapeonProvider>
    </>,
  )
  const names = (label: string) =>
    stars(find(`[aria-label="${label}"]`)).map((star) => star.getAttribute('aria-label'))
  expect(names('En')).toEqual(['1 star', '2 stars', '3 stars', '4 stars', '5 stars'])
  expect(names('Uz')[3]).toBe('3,5 yulduz')
  expect(names('Ru')).toEqual(['1 звезда', '2 звезды', '2,5 звезды', '4 звезды', '5 звёзд'])
})

it('rating: a count and values that are no sound numbers', async () => {
  await render(
    <>
      <RatingGroup aria-label="A" count={Number.NaN} defaultValue={Number.NaN} />
      <RatingGroup aria-label="B" count={1e9} defaultValue={-2} />
      <RatingGroup aria-label="C" count={2.7} defaultValue={99} />
      <RatingGroup aria-label="D" count={0} defaultValue={2.4} />
      <RatingGroup aria-label="E" defaultValue={2.3} allowHalf />
      <RatingGroup aria-label="F" defaultValue={'3' as never} />
    </>,
  )
  const of = (label: string) => stars(find(`[aria-label="${label}"]`))
  const checked = (label: string) =>
    of(label).findIndex((star) => star.getAttribute('aria-checked') === 'true') + 1
  expect(of('A')).toHaveLength(5)
  expect(checked('A')).toBe(0)
  expect(of('B')).toHaveLength(100)
  expect(checked('B')).toBe(0)
  expect(of('C')).toHaveLength(2)
  expect(checked('C')).toBe(2)
  expect(of('D')).toHaveLength(5)
  expect(checked('D')).toBe(2)
  expect(of('E')[2]?.getAttribute('aria-label')).toBe('2.5 stars')
  expect(checked('F')).toBe(0)
})

function Shrinking({ change }: { change: (value: number | null) => void }) {
  const [count, setCount] = useState(5)
  return (
    <>
      <RatingGroup aria-label="Rated" count={count} defaultValue={5} onValueChange={change} />
      <button type="button" onClick={() => setCount(3)}>
        Fewer
      </button>
    </>
  )
}

it('rating: fewer stars than the rating bring it down to the last one', async () => {
  const change = vi.fn()
  await render(<Shrinking change={change} />)
  await act(async () => find('button').click())
  expect(change.mock.lastCall).toEqual([3])
  expect(stars()).toHaveLength(3)
  expect(stars()[2]?.tabIndex).toBe(0)
})

let ownRating: ReturnType<typeof useRatingGroup> | undefined
function OwnRating() {
  ownRating = useRatingGroup({ defaultValue: 4, count: 4 })
  return <RatingGroupRoot api={ownRating} aria-label="Own" />
}

it('rating: parts and the hook give the same state', async () => {
  await render(<OwnRating />)
  const rating = () => ownRating
  expect(rating()?.value).toBe(4)
  expect(rating()?.items).toEqual([1, 2, 3, 4])
  expect(rating()?.formatValue(3.5)).toBe('3.5')
  await act(async () => rating()?.setValue(null))
  expect(rating()?.value).toBeNull()
  await act(async () => rating()?.setValue(9))
  expect(rating()?.value).toBe(4)
  // While the pointer rests on a star, the app's value is set, not the star under the pointer.
  const second = stars()[1]
  await act(async () => {
    second?.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }))
    second?.dispatchEvent(new MouseEvent('pointermove', { bubbles: true }))
  })
  expect(rating()?.hoveredValue).toBe(2)
  await act(async () => rating()?.setValue(3))
  expect(rating()?.value).toBe(3)
  expect(error).not.toHaveBeenCalled()
})

const alignments = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
  { value: 'justify', label: 'Justify', disabled: true },
]
const buttonsOf = (label: string) => [
  ...find(`[aria-label="${label}"]`).querySelectorAll<HTMLButtonElement>('button'),
]
const named = (label: string, text: string) =>
  buttonsOf(label).find((button) => button.textContent === text) as HTMLButtonElement

it('toggle group: on the server, one Tab stop on the pressed button, none on the group', () => {
  const html = renderToString(
    <>
      <ToggleGroup aria-label="Alignment" items={alignments} defaultValue="center" />
      <ToggleGroup aria-label="Format" items={items} multiple defaultValue={[2]} />
    </>,
  )
  expect(html).toContain('role="radiogroup"')
  expect(html).toMatch(/aria-checked="true"[^>]*tabindex="0"|tabindex="0"[^>]*aria-checked="true"/)
  expect(html.match(/tabindex="0"/g)).toHaveLength(2)
  expect(html).toContain('aria-pressed="true"')
  expect(html).not.toMatch(/data-shapeon="toggle-group-root"[^>]*tabindex/)
  expect(error).not.toHaveBeenCalled()
})

function Aligned({ change }: { change: (value: string | null) => void }) {
  const [value, setValue] = useState<string | null>('center')
  return (
    <ToggleGroup
      aria-label="Alignment"
      items={alignments}
      value={value}
      onValueChange={(next) => {
        change(next)
        setValue(next)
      }}
    />
  )
}

it('toggle group: the arrows move the focus at once, past a disabled button and round', async () => {
  const change = vi.fn()
  await render(<Aligned change={change} />)
  const center = named('Alignment', 'Center')
  await press(center, 'ArrowRight')
  expect(document.activeElement).toBe(named('Alignment', 'Right'))
  await press(named('Alignment', 'Right'), 'ArrowRight')
  expect(document.activeElement).toBe(named('Alignment', 'Left'))
  await press(named('Alignment', 'Left'), 'End')
  expect(document.activeElement).toBe(named('Alignment', 'Right'))
  await press(named('Alignment', 'Right'), 'Home')
  expect(document.activeElement).toBe(named('Alignment', 'Left'))
  // Up and down do nothing in a row.
  await press(named('Alignment', 'Left'), 'ArrowDown')
  expect(document.activeElement).toBe(named('Alignment', 'Left'))
  await act(async () => named('Alignment', 'Left').click())
  expect(change.mock.lastCall).toEqual(['left'])
  expect(named('Alignment', 'Left').getAttribute('aria-checked')).toBe('true')
  expect(named('Alignment', 'Left').tabIndex).toBe(0)
  // A click on the pressed one leaves none pressed.
  await act(async () => named('Alignment', 'Left').click())
  expect(change.mock.lastCall).toEqual([null])
  await act(async () => named('Alignment', 'Justify').click())
  expect(change).toHaveBeenCalledTimes(2)
  expect(error).not.toHaveBeenCalled()
})

it('toggle group: several pressed, in the order of the items, with their items', async () => {
  const change = vi.fn()
  await render(
    <ToggleGroup
      aria-label="Format"
      items={alignments}
      multiple
      defaultValue={['right']}
      onValueChange={change}
    />,
  )
  await act(async () => named('Format', 'Left').click())
  expect(change.mock.lastCall?.[0]).toEqual(['left', 'right'])
  expect(change.mock.lastCall?.[1].items.map((item: { label: string }) => item.label)).toEqual([
    'Left',
    'Right',
  ])
  expect(named('Format', 'Left').getAttribute('aria-pressed')).toBe('true')
  expect(find('[aria-label="Format"]').getAttribute('role')).toBe('group')
})

it('toggle group: a column, right to left, no looping, and a disabled group', async () => {
  await render(
    <>
      <ToggleGroup aria-label="Column" items={alignments} orientation="vertical" />
      <ToggleGroup aria-label="Rtl" items={alignments} dir="rtl" loopFocus={false} />
      <ToggleGroup aria-label="Off" items={alignments} defaultValue="left" disabled />
    </>,
  )
  await press(named('Column', 'Left'), 'ArrowRight')
  expect(document.activeElement).toBe(named('Column', 'Left'))
  await press(named('Column', 'Left'), 'ArrowDown')
  expect(document.activeElement).toBe(named('Column', 'Center'))
  await press(named('Rtl', 'Center'), 'ArrowLeft')
  expect(document.activeElement).toBe(named('Rtl', 'Right'))
  await press(named('Rtl', 'Right'), 'ArrowLeft')
  // The last one that can be pressed: no way round without `loopFocus`.
  expect(document.activeElement).toBe(named('Rtl', 'Right'))
  expect(buttonsOf('Off').map((button) => [button.disabled, button.tabIndex])).toEqual([
    [true, -1],
    [true, -1],
    [true, -1],
    [true, -1],
  ])
})

let ownGroup: ReturnType<typeof useToggleGroup<(typeof alignments)[number], true>> | undefined
function OwnGroup() {
  ownGroup = useToggleGroup({ items: alignments, multiple: true, defaultValue: 'left' as never })
  return null
}

it('toggle group: values that are no values, and the hook', async () => {
  const group = () => ownGroup
  await render(
    <>
      <ToggleGroup aria-label="A" items={alignments} defaultValue={['left'] as never} />
      <ToggleGroup aria-label="B" items={alignments} defaultValue={Number.NaN as never} />
      <ToggleGroup aria-label="C" items={alignments} defaultValue={'nowhere' as never} />
      <OwnGroup />
    </>,
  )
  for (const label of ['A', 'B', 'C'])
    expect(
      buttonsOf(label).filter((button) => button.getAttribute('aria-checked') === 'true'),
    ).toEqual([])
  // With nothing pressed, the first button that can be pressed is the stop.
  expect(named('C', 'Left').tabIndex).toBe(0)
  expect(group()?.value).toEqual([])
  await act(async () => group()?.setValue(['right', 'right', 'nowhere']))
  // A value with no item stays, after those of the items: its item can come later.
  expect(group()?.value).toEqual(['right', 'nowhere'])
  expect(group()?.items.map((item) => item.label)).toEqual(['Right'])
  expect(error).not.toHaveBeenCalled()
})

it('toggle group: a change keeps a value with no item, keys with a modifier, an empty id', async () => {
  const change = vi.fn()
  await render(
    <>
      <ToggleGroup
        aria-label="Kept"
        items={alignments}
        multiple
        value={['later']}
        onValueChange={change}
      />
      <ToggleGroup aria-label="Plain" items={alignments} id="" />
    </>,
  )
  await act(async () => named('Kept', 'Left').click())
  expect(change.mock.lastCall?.[0]).toEqual(['left', 'later'])
  expect(change.mock.lastCall?.[1].items).toHaveLength(1)
  const left = named('Plain', 'Left')
  left.focus()
  const alt = new KeyboardEvent('keydown', {
    key: 'ArrowRight',
    altKey: true,
    bubbles: true,
    cancelable: true,
  })
  await act(async () => left.dispatchEvent(alt))
  expect(alt.defaultPrevented).toBe(false)
  expect(document.activeElement).toBe(left)
  // With an empty id the group still finds its buttons.
  await press(left, 'ArrowRight')
  expect(document.activeElement).toBe(named('Plain', 'Center'))
})

it('timer: on the server the time from the start, named for screen readers in each language', () => {
  const html = renderToString(
    <>
      <Timer countdown startMs={125_000} controls />
      <ShapeonProvider texts={uz}>
        <Timer startMs={3_661_000} />
      </ShapeonProvider>
      <ShapeonProvider texts={ru}>
        <Timer startMs={122_000} />
      </ShapeonProvider>
    </>,
  )
  expect(html).toContain('role="timer"')
  expect(html).toContain('aria-label="2 minutes 5 seconds"')
  expect(html).toContain('aria-label="1 soat 1 daqiqa 1 soniya"')
  expect(html).toContain('aria-label="2 минуты 2 секунды"')
  expect(html.replace(/<!-- -->/g, '')).toMatch(
    />02<\/span><span[^>]*aria-hidden="true"[^>]*>:<\/span><span[^>]*>05</,
  )
  // Only the buttons that would do something show.
  const buttons = (html.match(/<button[^>]*>/g) ?? []).map((tag) => [
    tag.match(/data-action="(\w+)"/)?.[1],
    tag.includes('hidden=""'),
  ])
  expect(buttons).toEqual([
    ['start', false],
    ['pause', true],
    ['resume', true],
    ['reset', true],
  ])
  expect(error).not.toHaveBeenCalled()
})

it('timer: limits the engine threw on, and an action it does not know', async () => {
  await render(
    <>
      <Timer data-testid="a" countdown startMs={-5} interval={0} />
      <Timer data-testid="b" startMs={Number.NaN} targetMs={Number.POSITIVE_INFINITY} />
      <Timer data-testid="c" startMs={10_000} targetMs={5_000} />
      <Timer data-testid="d" countdown startMs={1_000} targetMs={4_000} />
      <TimerRoot data-testid="e">
        <TimerActionTrigger action={'explode' as never}>Boom</TimerActionTrigger>
      </TimerRoot>
    </>,
  )
  const text = (id: string) => find(`[data-testid="${id}"] [role=timer]`).textContent
  expect(text('a')).toBe('00:00')
  expect(text('b')).toBe('00:00')
  expect(text('c')).toBe('00:10')
  // A countdown that has nothing to count shows its end.
  expect(text('d')).toBe('00:04')
  expect((find('[data-testid="e"] button') as HTMLButtonElement).hidden).toBe(true)
  expect(error).not.toHaveBeenCalled()
})

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
]
const handleOf = (text: string) => find(`button[aria-label="Move ${text}"]`) as HTMLButtonElement
const orderOf = (selector = '[data-shapeon~="sortable-list-content"]') =>
  [...find(selector).querySelectorAll('li')].map((item) => item.textContent)

it('sortable list: on the server, a list of items with handles that say how to move them', () => {
  const html = renderToString(<SortableList label="Fruits" items={fruits} name="fruits" />)
  expect(html).toContain('<ul')
  expect(html.match(/<li/g)).toHaveLength(3)
  expect(html).toContain('aria-label="Move Apple"')
  expect(html).toMatch(/aria-describedby="[^"]+-instructions"/)
  expect(html).toContain('role="status"')
  expect(html.match(/type="hidden"/g)).toHaveLength(3)
  expect(error).not.toHaveBeenCalled()
})

function Fruits({ change }: { change: (...args: unknown[]) => void }) {
  const [order, setOrder] = useState<string[]>(['cherry'])
  return (
    <form data-testid="form">
      <SortableList
        label="Fruits"
        items={fruits}
        value={order}
        name="fruits"
        onValueChange={(next, details) => {
          change(next, details)
          setOrder(next)
        }}
      />
    </form>
  )
}

it('sortable list: moved with the keys, said aloud, sent in order, and put back by a reset', async () => {
  const change = vi.fn()
  await render(<Fruits change={change} />)
  expect(orderOf()).toEqual(['Cherry', 'Apple', 'Banana'])
  const content = find('[data-shapeon~="sortable-list-content"]')
  const label = find('[data-shapeon~="sortable-list-label"]')
  expect(content.getAttribute('aria-labelledby')).toBe(label.id)
  const status = () => find('[role="status"]').textContent
  await press(handleOf('Cherry'), ' ')
  expect(status()).toBe('Picked up Cherry. Position 1 of 3.')
  expect(find('[data-dragging] button')).toBe(handleOf('Cherry'))
  await press(handleOf('Cherry'), 'ArrowDown')
  expect(orderOf()).toEqual(['Apple', 'Cherry', 'Banana'])
  // The item moved under the focus: the focus stays on its handle.
  expect(document.activeElement).toBe(handleOf('Cherry'))
  expect(change).not.toHaveBeenCalled()
  await press(handleOf('Cherry'), 'Enter')
  expect(change.mock.lastCall?.[0]).toEqual(['apple', 'cherry', 'banana'])
  expect(change.mock.lastCall?.[1].move).toMatchObject({ value: 'cherry', from: 0, to: 1 })
  expect(status()).toBe('Dropped Cherry at position 2 of 3.')
  expect(document.activeElement).toBe(handleOf('Cherry'))
  const form = find('[data-testid="form"]') as HTMLFormElement
  expect(new FormData(form).getAll('fruits')).toEqual(['apple', 'cherry', 'banana'])
  await act(async () => {
    form.reset()
    await new Promise((done) => setTimeout(done))
  })
  expect(orderOf()).toEqual(['Cherry', 'Apple', 'Banana'])
  expect(change.mock.lastCall?.[1].move).toBeNull()
  expect(error).not.toHaveBeenCalled()
})

it('sortable list: Escape puts it back, and a disabled item has no handle to press', async () => {
  const change = vi.fn()
  await render(
    <SortableList
      label="Fruits"
      items={fruits.map((item) => ({ ...item, disabled: item.value === 'banana' }))}
      onValueChange={change}
    />,
  )
  await press(handleOf('Apple'), ' ')
  await press(handleOf('Apple'), 'End')
  expect(orderOf()).toEqual(['Banana', 'Cherry', 'Apple'])
  await press(handleOf('Apple'), 'Escape')
  expect(orderOf()).toEqual(['Apple', 'Banana', 'Cherry'])
  expect(handleOf('Banana').disabled).toBe(true)
  expect(change).not.toHaveBeenCalled()
})

let ownList: ReturnType<typeof useSortableList<(typeof fruits)[number]>> | undefined
function OwnList() {
  ownList = useSortableList({ items: fruits, defaultValue: ['banana'] })
  return (
    <SortableListRoot api={ownList} data-testid="own">
      <SortableListLabel>Mine</SortableListLabel>
      <SortableListContent />
    </SortableListRoot>
  )
}

it('sortable list: the hook, given to the root, and its own order', async () => {
  await render(<OwnList />)
  expect(orderOf('[data-testid="own"] ul')).toEqual(['Banana', 'Apple', 'Cherry'])
  expect(find('[data-testid="own"] ul').getAttribute('aria-labelledby')).toBeTruthy()
  await act(async () => ownList?.setValue(['cherry', 'nowhere', 'cherry']))
  expect(ownList?.value).toEqual(['cherry', 'apple', 'banana'])
  expect(orderOf('[data-testid="own"] ul')).toEqual(['Cherry', 'Apple', 'Banana'])
  expect(error).not.toHaveBeenCalled()
})

const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]
const tasks = [
  { value: 'a', label: 'Alpha', column: 'todo' },
  { value: 'b', label: 'Bravo', column: 'todo' },
  { value: 'c', label: 'Charlie', column: 'doing' },
]
const cardHandle = (text: string) =>
  find(`button[aria-label="Move card ${text}"]`) as HTMLButtonElement
const columnHandle = (text: string) =>
  find(`button[aria-label="Move column ${text}"]`) as HTMLButtonElement
const boardOf = (selector = '[data-shapeon~="kanban-content"]') =>
  [...find(selector).querySelectorAll('[data-shapeon~="kanban-column"]')].map((column) => [
    column.querySelector('h3')?.textContent,
    [...column.querySelectorAll('li')].map((card) => card.textContent),
  ])

it('kanban: on the server, columns with titles, counts and cards with handles', () => {
  const html = renderToString(<Kanban label="Sprint" columns={stages} cards={tasks} />)
  expect(html.match(/<section/g)).toHaveLength(3)
  expect(html.match(/<li/g)).toHaveLength(3)
  expect(html).toContain('aria-label="Move card Alpha"')
  expect(html).toContain('aria-label="Move column Doing"')
  expect(html).toContain('>1 / 2</span>')
  expect(html).toMatch(/aria-describedby="[^"]+-instructions"/)
  expect(html).toContain('role="status"')
  expect(error).not.toHaveBeenCalled()
})

function Board({ change }: { change: (...args: unknown[]) => void }) {
  const [board, setBoard] = useState<KanbanColumnValue[]>([{ column: 'todo', cards: ['b', 'a'] }])
  return (
    <Kanban
      label="Sprint"
      columns={stages}
      cards={tasks}
      value={board}
      onValueChange={(next, details) => {
        change(next, details)
        setBoard(next)
      }}
      renderCard={(card) => <span data-card="">{card.label}</span>}
    />
  )
}

it('kanban: a card moved with the keys to the next column, said aloud and kept', async () => {
  const change = vi.fn()
  await render(<Board change={change} />)
  expect(boardOf()).toEqual([
    ['To do', ['Bravo', 'Alpha']],
    ['Doing', ['Charlie']],
    ['Done', []],
  ])
  const status = () => find('[role="status"]').textContent
  await press(cardHandle('Alpha'), ' ')
  expect(status()).toBe('Picked up Alpha. To do, position 2 of 2.')
  await press(cardHandle('Alpha'), 'ArrowRight')
  expect(boardOf()[1]).toEqual(['Doing', ['Charlie', 'Alpha']])
  // The card moved to another column under the focus: the focus stays on its handle.
  expect(document.activeElement).toBe(cardHandle('Alpha'))
  expect(change).not.toHaveBeenCalled()
  await press(cardHandle('Alpha'), 'Enter')
  expect(change.mock.lastCall?.[0]).toEqual([
    { column: 'todo', cards: ['b'] },
    { column: 'doing', cards: ['c', 'a'] },
    { column: 'done', cards: [] },
  ])
  expect(change.mock.lastCall?.[1].move).toMatchObject({
    type: 'card',
    value: 'a',
    from: { column: 'todo', index: 1 },
    to: { column: 'doing', index: 1 },
  })
  expect(status()).toBe('Dropped Alpha in Doing at position 2 of 2.')
  expect(find('[data-shapeon~="kanban-column"][data-full] h3').textContent).toBe('Doing')
  expect(document.activeElement).toBe(cardHandle('Alpha'))
  expect(error).not.toHaveBeenCalled()
})

function PickBoard({
  change,
  picked,
}: {
  change: (...args: unknown[]) => void
  picked: (selected: string[]) => void
}) {
  const [board, setBoard] = useState<KanbanColumnValue[] | undefined>()
  const [selected, setSelected] = useState<string[]>([])
  return (
    <Kanban
      label="Sprint"
      columns={stages}
      cards={tasks}
      multiple
      selected={selected}
      onSelectedChange={(next) => {
        picked(next)
        setSelected(next)
      }}
      value={board}
      onValueChange={(next, details) => {
        change(next, details)
        setBoard(next)
      }}
    />
  )
}

it('kanban: multiple, cards picked with Shift and Space move together past a full column', async () => {
  const change = vi.fn()
  const picked = vi.fn()
  await render(<PickBoard change={change} picked={picked} />)
  const handle = (text: string) =>
    find(`button[aria-label^="Move card ${text}"]`) as HTMLButtonElement
  const status = () => find('[role="status"]').textContent
  const shiftSpace = async (element: HTMLElement) => {
    await act(async () => {
      element.focus()
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key: ' ', shiftKey: true, bubbles: true, cancelable: true }),
      )
    })
    await frame()
  }
  await shiftSpace(handle('Alpha'))
  await shiftSpace(handle('Bravo'))
  expect(picked.mock.lastCall?.[0]).toEqual(['a', 'b'])
  expect(handle('Alpha').getAttribute('aria-label')).toBe('Move card Alpha, selected')
  expect(find('[data-value="b"]').hasAttribute('data-selected')).toBe(true)
  expect(status()).toBe('Bravo selected. 2 cards selected.')
  await press(handle('Bravo'), ' ')
  expect(status()).toBe('Picked up 2 cards. To do, positions 1 to 2 of 2.')
  // Doing has room for one more card only: the two go on to Done.
  await press(handle('Bravo'), 'ArrowRight')
  expect(boardOf()).toEqual([
    ['To do', []],
    ['Doing', ['Charlie']],
    ['Done', ['Alpha', 'Bravo']],
  ])
  expect(document.activeElement).toBe(handle('Bravo'))
  await press(handle('Bravo'), 'Enter')
  expect(change.mock.lastCall?.[1].move).toMatchObject({
    type: 'cards',
    values: ['a', 'b'],
    to: [
      { column: 'done', index: 0 },
      { column: 'done', index: 1 },
    ],
  })
  expect(status()).toBe('Dropped 2 cards in Done at positions 1 to 2 of 2.')
  // Escape on the board, with no drag going on, lets them go.
  await press(handle('Alpha'), 'Escape')
  expect(picked.mock.lastCall?.[0]).toEqual([])
  expect(status()).toBe('No card selected.')
  expect(error).not.toHaveBeenCalled()
})

function AddBoard({ add }: { add: (card: unknown) => void }) {
  const [cards, setCards] = useState(tasks)
  return (
    <Kanban
      label="Sprint"
      columns={stages}
      cards={cards}
      onAdd={(card) => {
        add(card)
        setCards((all) => [
          ...all,
          { value: `new-${all.length}`, label: card.text, column: String(card.column) },
        ])
      }}
    />
  )
}

it('kanban: onAdd, a card added under a column, and a full column takes none', async () => {
  const add = vi.fn()
  await render(<AddBoard add={add} />)
  const trigger = (column: string) =>
    find(`button[aria-label^="Add a card to ${column}"]`) as HTMLButtonElement
  const field = () => find('[data-shapeon~="kanban-add-input"]') as HTMLInputElement
  const status = () => find('[role="status"]').textContent
  const send = async (text: string) => {
    field().value = text
    await act(async () => {
      ;(field().form as HTMLFormElement).requestSubmit()
    })
  }
  expect(trigger('To do').textContent).toBe('Add a card')
  await act(async () => trigger('To do').click())
  expect(document.activeElement).toBe(field())
  expect(field().getAttribute('aria-label')).toBe('New card in To do')
  await send('  Echo ')
  expect(add).toHaveBeenLastCalledWith({ text: 'Echo', column: 'todo' })
  expect(boardOf()[0]).toEqual(['To do', ['Alpha', 'Bravo', 'Echo']])
  expect(field().value).toBe('')
  expect(document.activeElement).toBe(field())
  expect(status()).toBe('Added Echo to To do.')
  // Spaces alone send nothing.
  await send('   ')
  expect(add).toHaveBeenCalledTimes(1)
  await press(field(), 'Escape')
  expect(find('[data-shapeon~="kanban-add-form"]')).toBeNull()
  expect(document.activeElement).toBe(trigger('To do'))
  // Doing has room for one more card: then it is full, and says so.
  await act(async () => trigger('Doing').click())
  await send('Foxtrot')
  expect(boardOf()[1]).toEqual(['Doing', ['Charlie', 'Foxtrot']])
  await press(field(), 'Escape')
  expect(trigger('Doing').getAttribute('aria-label')).toBe(
    'Add a card to Doing: the column is full',
  )
  expect(trigger('Doing').getAttribute('aria-disabled')).toBe('true')
  await act(async () => trigger('Doing').click())
  expect(find('[data-shapeon~="kanban-add-form"]')).toBeNull()
  expect(status()).toBe('Doing is full: it takes no more cards.')
  expect(error).not.toHaveBeenCalled()
})

it('kanban: a full column is passed over, a column moves, and one collapses', async () => {
  const change = vi.fn()
  await render(<Board change={change} />)
  await press(cardHandle('Bravo'), ' ')
  await press(cardHandle('Bravo'), 'ArrowRight')
  await press(cardHandle('Bravo'), 'Enter')
  // Doing has room for two: the next card goes past it.
  await press(cardHandle('Alpha'), ' ')
  await press(cardHandle('Alpha'), 'ArrowRight')
  expect(find('[role="status"]').textContent).toBe('Alpha: Done, position 1 of 1.')
  await press(cardHandle('Alpha'), 'Escape')
  await press(columnHandle('Done'), ' ')
  await press(columnHandle('Done'), 'Home')
  await press(columnHandle('Done'), ' ')
  expect(boardOf().map(([title]) => title)).toEqual(['Done', 'To do', 'Doing'])
  expect(document.activeElement).toBe(columnHandle('Done'))
  const toggle = find('button[aria-label="Cards in Doing"]')
  expect(toggle.getAttribute('aria-expanded')).toBe('true')
  await act(async () => toggle.click())
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect((find(`#${toggle.getAttribute('aria-controls')}`) as HTMLElement).hidden).toBe(true)
  expect(error).not.toHaveBeenCalled()
})

const teams = [
  { value: 'ux', label: 'UX' },
  { value: 'api', label: 'API' },
]
const laneTasks = [
  { value: 'a', label: 'Alpha', column: 'todo', lane: 'ux' },
  { value: 'b', label: 'Bravo', column: 'todo', lane: 'api' },
  { value: 'c', label: 'Charlie', column: 'doing', lane: 'ux' },
]
/** With lanes: each lane's title, and the cards of each of its parts. */
const lanesShown = () =>
  [...document.querySelectorAll('[data-shapeon~="kanban-lane"]')].map((lane) => [
    lane.querySelector('h3')?.textContent,
    [...lane.querySelectorAll('[data-shapeon~="kanban-cell-content"]')].map((cell) =>
      [...cell.querySelectorAll('li')].map((card) => card.textContent),
    ),
  ])

it('kanban: lanes on the server, and a card moved on to the next lane with the keys', async () => {
  const html = renderToString(
    <Kanban label="Team" columns={stages} cards={laneTasks} lanes={teams} />,
  )
  expect(html.match(/data-shapeon="kanban-lane"/g)).toHaveLength(2)
  expect(html.match(/data-shapeon="kanban-cell"/g)).toHaveLength(6)
  expect(html.match(/<section/g)).toHaveLength(3)
  expect(html).toContain('aria-label="Cards in lane API"')
  // An empty list of lanes is a board without lanes: every card is in its column.
  const plain = renderToString(
    <Kanban label="Team" columns={stages} cards={laneTasks} lanes={[]} />,
  )
  expect(plain.match(/<li/g)).toHaveLength(3)
  expect(plain).not.toContain('data-shapeon="kanban-lane"')
  const change = vi.fn()
  const folded = vi.fn()
  await render(
    <Kanban
      label="Team"
      columns={stages}
      cards={laneTasks}
      lanes={teams}
      onValueChange={change}
      onCollapsedLanesChange={folded}
    />,
  )
  expect(lanesShown()).toEqual([
    ['UX', [['Alpha'], ['Charlie'], []]],
    ['API', [['Bravo'], [], []]],
  ])
  await press(cardHandle('Alpha'), ' ')
  await press(cardHandle('Alpha'), 'ArrowDown')
  expect(find('[role="status"]').textContent).toBe('Alpha: To do, lane API, position 1 of 2.')
  expect(document.activeElement).toBe(cardHandle('Alpha'))
  await press(cardHandle('Alpha'), 'Enter')
  expect(change.mock.lastCall?.[1].move).toMatchObject({
    from: { column: 'todo', lane: 'ux', index: 0 },
    to: { column: 'todo', lane: 'api', index: 0 },
  })
  expect(
    change.mock.lastCall?.[1].lanes.map(
      ({
        lane,
        columns,
      }: {
        lane: { value: string }
        columns: { cards: { value: string }[] }[]
      }) => [lane.value, columns.map((part) => part.cards.map((card) => card.value))],
    ),
  ).toEqual([
    ['ux', [[], ['c'], []]],
    ['api', [['a', 'b'], [], []]],
  ])
  expect(lanesShown()).toEqual([
    ['UX', [[], ['Charlie'], []]],
    ['API', [['Alpha', 'Bravo'], [], []]],
  ])
  const toggle = find('button[aria-label="Cards in lane UX"]')
  await act(async () => toggle.click())
  expect(folded).toHaveBeenLastCalledWith(['ux'])
  expect((find(`#${toggle.getAttribute('aria-controls')}`) as HTMLElement).hidden).toBe(true)
  expect(error).not.toHaveBeenCalled()
})

it('kanban: virtual draws the cards in view and space for the rest, on the server too', async () => {
  const many = Array.from({ length: 200 }, (_, at) => ({
    value: `m${at}`,
    label: `Card ${at}`,
    column: 'todo',
  }))
  const long = (
    <Kanban
      label="Long"
      columns={stages}
      cards={many}
      virtual
      renderCard={(card) => <b>{card.label}</b>}
    />
  )
  const html = renderToString(long)
  const drawn = html.match(/data-shapeon="kanban-card"/g)?.length ?? 0
  expect(drawn).toBeGreaterThan(5)
  expect(drawn).toBeLessThan(60)
  expect(html).toContain('aria-setsize="200"')
  expect(html).toMatch(/aria-hidden="true" data-shapeon="kanban-space" style="height:\d+px/)
  expect(html).toContain('<b>Card 0</b>')
  await render(long)
  const list = find('[data-shapeon~="kanban-column-content"]')
  expect(list.hasAttribute('data-virtual')).toBe(true)
  expect(list.querySelectorAll('[data-shapeon~="kanban-card"]').length).toBe(drawn)
  expect(list.lastElementChild?.getAttribute('data-shapeon')).toBe('kanban-space')
  // Cards whose values read like the keys of the spaces: the last one drawn and the space after it
  // stay two things.
  const odd = many.map((one, at) => ({ ...one, value: `space-${at + 1}` }))
  await render(<Kanban label="Long" columns={stages} cards={odd} virtual />)
  expect(find('[data-value="space-1"]').textContent).toBe('Card 0')
  expect(error).not.toHaveBeenCalled()
})

let ownBoard:
  | ReturnType<typeof useKanban<(typeof stages)[number], (typeof tasks)[number]>>
  | undefined
function OwnBoard() {
  ownBoard = useKanban({ columns: stages, cards: tasks, defaultCollapsed: ['done'] })
  return (
    <KanbanRoot api={ownBoard} data-testid="own-board">
      <KanbanLabel>Mine</KanbanLabel>
      <KanbanContent />
    </KanbanRoot>
  )
}

it('kanban: the hook, given to the root, with its own board', async () => {
  await render(<OwnBoard />)
  const content = find('[data-testid="own-board"] [data-shapeon~="kanban-content"]')
  expect(content.getAttribute('aria-labelledby')).toBeTruthy()
  expect(ownBoard?.collapsed).toEqual(['done'])
  await act(async () => ownBoard?.setValue([{ column: 'done', cards: ['c'] }]))
  expect(boardOf('[data-testid="own-board"] [data-shapeon~="kanban-content"]')).toEqual([
    ['Done', ['Charlie']],
    ['To do', ['Alpha', 'Bravo']],
    ['Doing', []],
  ])
  expect(error).not.toHaveBeenCalled()
})

const meetings = [
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'lunch', label: 'Lunch', start: '2027-01-05T12:00' },
  { value: 'demo', label: 'Demo', start: '2027-01-05T16:00' },
  { value: 'trip', label: 'Trip', start: '2027-01-08', end: '2027-01-12' },
]
// The number of a day takes the keys: the cell holds the events.
const dayButton = (date: string) =>
  find(`[role="gridcell"] [data-shapeon~="calendar-day-number"][data-date="${date}"]`)
const eventButton = (label: string) =>
  [...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-event"]')].find((one) =>
    one.getAttribute('aria-label')?.startsWith(`${label},`),
  ) as HTMLElement

it('calendar: on the server, a grid of the month with its days and events', () => {
  const html = renderToString(
    <Calendar events={meetings} date="2027-01-05" timeZone="Asia/Tashkent" hourCycle={24} />,
  )
  expect(html).toContain('role="grid"')
  expect(html.match(/role="columnheader"/g)).toHaveLength(7)
  // January 2027 from Sunday, December 27, to Saturday, February 6.
  expect(html.match(/role="gridcell"/g)).toHaveLength(42)
  expect(html).toContain('January 2027')
  expect(html).toContain('aria-label="Previous month"')
  expect(html).toContain('aria-label="Planning, 09:00 to 10:00"')
  // Three events fit the three places of a day.
  expect(html).toContain('aria-label="Demo, 16:00"')
  expect(html).not.toContain('calendar-more')
  expect(html).toMatch(/aria-describedby="[^"]+-instructions"/)
  expect(error).not.toHaveBeenCalled()
})

function Month({ change }: { change: (date: string) => void }) {
  const [date, setDate] = useState('2027-01-05')
  return (
    <Calendar
      events={meetings}
      date={date}
      onDateChange={(next) => {
        change(next)
        setDate(next)
      }}
      timeZone="Asia/Tashkent"
      maxEvents={2}
      renderEvent={(event) => <span data-own="">{event.event.label}</span>}
    />
  )
}

it('calendar: the keys move between days and months, and go into the events of a day', async () => {
  const change = vi.fn()
  await render(<Month change={change} />)
  expect(dayButton('2027-01-05').tabIndex).toBe(0)
  await press(dayButton('2027-01-05'), 'ArrowRight')
  expect(document.activeElement).toBe(dayButton('2027-01-06'))
  expect(dayButton('2027-01-06').tabIndex).toBe(0)
  expect(dayButton('2027-01-05').tabIndex).toBe(-1)
  await press(dayButton('2027-01-06'), 'ArrowLeft')
  await press(dayButton('2027-01-05'), 'Enter')
  expect(document.activeElement).toBe(eventButton('Planning'))
  expect(eventButton('Planning').textContent).toBe('Planning')
  await press(eventButton('Planning'), 'ArrowDown')
  // Two places: Planning, then "+2 more".
  expect(document.activeElement?.textContent).toBe('+2 more')
  await press(document.activeElement as HTMLElement, 'Escape')
  expect(document.activeElement).toBe(dayButton('2027-01-05'))
  await press(dayButton('2027-01-05'), 'PageDown')
  expect(change).toHaveBeenLastCalledWith('2027-02-05')
  expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('February 2027')
  expect(document.activeElement).toBe(dayButton('2027-02-05'))
  expect(error).not.toHaveBeenCalled()
})

it('calendar: "+2 more" opens the week, a click on an event is told, the buttons change the month', async () => {
  const clicked = vi.fn()
  const change = vi.fn()
  await render(
    <Calendar
      events={meetings}
      defaultDate="2027-01-05"
      onDateChange={change}
      onEventClick={clicked}
      timeZone="Asia/Tashkent"
      maxEvents={2}
    />,
  )
  const more = find('[data-shapeon~="calendar-more"]')
  expect(more.getAttribute('aria-expanded')).toBe('false')
  await act(async () => more.click())
  expect(more.textContent).toBe('Show less')
  expect(more.getAttribute('aria-expanded')).toBe('true')
  expect(document.activeElement).toBe(more)
  await act(async () => eventButton('Demo').click())
  expect(clicked).toHaveBeenCalledWith(meetings[2])
  await act(async () => find('[data-shapeon~="calendar-next-trigger"]').click())
  expect(change).toHaveBeenLastCalledWith('2027-02-05')
  expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('February 2027')
  expect(error).not.toHaveBeenCalled()
})

it('calendar: an event that repeats comes on each of its days, and a click tells which time', async () => {
  const click = vi.fn()
  const standup = {
    value: 'standup',
    label: 'Standup',
    start: '2027-01-04T10:00',
    end: '2027-01-04T10:15',
    repeat: 'FREQ=WEEKLY;BYDAY=MO;COUNT=3',
  }
  const html = renderToString(
    <Calendar events={[standup]} date="2027-01-05" timeZone="Asia/Tashkent" startOfWeek={1} />,
  )
  expect(html.match(/data-repeat=""/g)).toHaveLength(3)
  await render(
    <Calendar
      events={[standup]}
      defaultDate="2027-01-05"
      timeZone="Asia/Tashkent"
      startOfWeek={1}
      hourCycle={24}
      onEventClick={click}
    />,
  )
  const events = [...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-event"]')]
  expect(events.map((one) => one.getAttribute('aria-label'))).toEqual([
    'Standup, 10:00 to 10:15, repeats',
    'Standup, 10:00 to 10:15, repeats',
    'Standup, 10:00 to 10:15, repeats',
  ])
  expect(new Set(events.map((one) => one.id)).size).toBe(3)
  await act(async () => events[1]?.click())
  expect(click).toHaveBeenCalledWith(standup, {
    start: '2027-01-11T10:00',
    end: '2027-01-11T10:15',
    allDay: false,
  })
})

it('calendar: other time zones at the side of the times, and an event in its own zone', async () => {
  const call = {
    value: 'call',
    label: 'Call',
    start: '2027-01-05T09:00',
    end: '2027-01-05T10:00',
    timeZone: 'America/New_York',
  }
  const props = {
    events: [call],
    date: '2027-01-05',
    view: 'week' as const,
    timeZone: 'Asia/Tashkent',
    startOfWeek: 1 as const,
    hourCycle: 24 as const,
    secondaryTimeZones: ['America/New_York', 'UTC'],
  }
  const html = renderToString(<Calendar {...props} />)
  expect(html).toContain('--shapeon-calendar-zones:2')
  await render(<Calendar {...props} />)
  const corner = document.querySelector('[data-shapeon~="calendar-corner"]')
  expect(
    [...(corner?.querySelectorAll('[data-shapeon~="calendar-zone"]') ?? [])].map((one) => [
      one.textContent,
      one.getAttribute('title'),
    ]),
  ).toEqual([
    ['UTC-5', 'New York'],
    ['UTC', 'UTC'],
  ])
  expect(corner?.textContent).toBe('UTC-5 UTC UTC+5')
  const nine = document.querySelector('[data-shapeon~="calendar-hour"][data-hour="9"]')
  expect(
    [...(nine?.querySelectorAll('[data-shapeon~="calendar-hour-zone"]') ?? [])].map(
      (one) => one.textContent,
    ),
  ).toEqual(['23:00', '04:00'])
  expect(nine?.lastChild?.textContent).toBe('09:00')
  const event = document.querySelector('[data-shapeon~="calendar-event"]')
  expect(event?.getAttribute('aria-label')).toBe('Call, 19:00 to 20:00, 09:00 to 10:00 in New York')
  expect(event?.querySelector('[data-shapeon~="calendar-event-zone"]')?.textContent).toBe(
    '09:00 to 10:00 in New York',
  )
})

it('calendar: the day the clocks change shows the times they skip, and its name says it', async () => {
  const props = {
    events: [{ value: 'run', label: 'Run', start: '2027-03-28T01:00', end: '2027-03-28T04:00' }],
    date: '2027-03-28',
    view: 'week' as const,
    timeZone: 'Europe/Berlin',
    startOfWeek: 1 as const,
    hourCycle: 24 as const,
  }
  expect(renderToString(<Calendar {...props} />)).toContain('02:00\u00a0→ 03:00')
  await render(<Calendar {...props} />)
  const column = document.querySelector('[data-shapeon~="calendar-column"][data-date="2027-03-28"]')
  expect(column?.getAttribute('data-clock-change')).toBe('forward')
  const band = column?.querySelector<HTMLElement>('[data-shapeon~="calendar-clock-change"]')
  expect(band?.textContent).toBe('02:00\u00a0→ 03:00')
  expect(band?.getAttribute('aria-hidden')).toBe('true')
  expect(band?.getAttribute('title')).toBe('Clocks go forward 1 hour at 02:00')
  expect(band?.style.getPropertyValue('--shapeon-calendar-change-from')).toBe('120')
  expect(band?.style.getPropertyValue('--shapeon-calendar-change-to')).toBe('180')
  // It is behind the events of the day: before them in the column.
  expect(column?.firstElementChild).toBe(band)
  expect(
    document
      .querySelector('[data-shapeon~="calendar-day-number"][data-date="2027-03-28"]')
      ?.getAttribute('aria-label'),
  ).toBe('Sunday, March 28, 2027, 1 event. Clocks go forward 1 hour at 02:00')
  expect(document.querySelectorAll('[data-shapeon~="calendar-clock-change"]')).toHaveLength(1)
})

it('calendar: a year has its months, each a grid, and a day opens in the day view', async () => {
  const view = vi.fn()
  const html = renderToString(
    <Calendar events={meetings} date="2027-01-05" view="year" timeZone="Asia/Tashkent" />,
  )
  expect(html).toContain('role="group"')
  expect(html.match(/role="grid"/g)).toHaveLength(12)
  await render(
    <Calendar
      events={meetings}
      defaultDate="2027-01-05"
      defaultView="year"
      onViewChange={view}
      timeZone="Asia/Tashkent"
      startOfWeek={1}
    />,
  )
  expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('2027')
  expect(find('[data-shapeon~="calendar-grid"]').getAttribute('role')).toBe('group')
  const months = [
    ...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-month-grid"]'),
  ]
  expect(months).toHaveLength(12)
  const january = months[0] as HTMLElement
  expect(january.getAttribute('role')).toBe('grid')
  const name = document.getElementById(january.getAttribute('aria-labelledby') ?? '')
  expect(name?.textContent).toBe('January')
  expect(january.querySelectorAll('[role="columnheader"]')).toHaveLength(7)
  expect(january.querySelectorAll('[role="gridcell"]')).toHaveLength(42)
  // A button on each day of its own, none on the days of the months around it: each id once.
  expect(january.querySelectorAll('[data-shapeon~="calendar-day-number"]')).toHaveLength(31)
  expect(document.querySelectorAll('[data-shapeon~="calendar-day-number"]')).toHaveLength(365)
  expect(document.querySelectorAll('[data-shapeon~="calendar-event"]')).toHaveLength(0)
  expect(dayButton('2027-01-05').closest('[data-count]')?.getAttribute('data-count')).toBe('3')
  expect(dayButton('2027-01-05').getAttribute('aria-label')).toBe(
    'Tuesday, January 5, 2027, 3 events',
  )
  expect(dayButton('2027-01-05').tabIndex).toBe(0)
  await press(dayButton('2027-01-05'), 'PageDown')
  expect(document.activeElement).toBe(dayButton('2027-02-05'))
  await act(async () => dayButton('2027-02-05').click())
  expect(view).toHaveBeenLastCalledWith('day')
  expect(find('[data-shapeon~="calendar-root"]').getAttribute('data-view')).toBe('day')
  expect(document.activeElement).toBe(
    find('[data-shapeon~="calendar-day-number"][data-date="2027-02-05"]'),
  )
  expect(error).not.toHaveBeenCalled()
})

let ownCalendar: ReturnType<typeof useCalendar> | undefined
function OwnCalendar() {
  ownCalendar = useCalendar({
    events: meetings,
    defaultDate: '2027-01-05',
    timeZone: 'Asia/Tashkent',
  })
  return (
    <CalendarRoot api={ownCalendar} data-testid="own-calendar">
      <CalendarTitle as="h2" />
      <CalendarGrid />
    </CalendarRoot>
  )
}

it('calendar: the hook, given to a root with parts of its own', async () => {
  await render(<OwnCalendar />)
  expect(find('[data-testid="own-calendar"] h2').textContent).toBe('January 2027')
  expect(find('[role="grid"]').getAttribute('aria-labelledby')).toBe(find('h2').id)
  await act(async () => ownCalendar?.goToNext())
  expect(find('h2').textContent).toBe('February 2027')
  expect(error).not.toHaveBeenCalled()
})

it('calendar: the buttons of the views show a week and a day, with their times and the line of now', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  // Noon in Tashkent.
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const changed = vi.fn()
    await render(
      <Calendar
        events={meetings}
        defaultDate="2027-01-05"
        timeZone="Asia/Tashkent"
        hourCycle={24}
        startOfWeek={1}
        onViewChange={changed}
      />,
    )
    const trigger = (name: string) =>
      [...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-view-trigger"]')].find(
        (one) => one.textContent === name,
      ) as HTMLElement
    expect(trigger('Month').getAttribute('aria-pressed')).toBe('true')
    await act(async () => trigger('Week').click())
    expect(changed).toHaveBeenLastCalledWith('week')
    expect(trigger('Week').getAttribute('aria-pressed')).toBe('true')
    expect(document.querySelectorAll('[role="columnheader"]')).toHaveLength(7)
    expect(find('[data-shapeon~="calendar-corner"]').textContent).toBe('UTC+5')
    const column = find('[data-shapeon~="calendar-column"][data-date="2027-01-05"]')
    expect(column.getAttribute('role')).toBe('gridcell')
    expect(eventButton('Planning').textContent).toBe('Planning 09:00 to 10:00')
    expect(column.contains(eventButton('Planning'))).toBe(true)
    const now = () =>
      find('[data-shapeon~="calendar-now"]').style.getPropertyValue('--shapeon-calendar-now')
    expect(now()).toBe('720')
    await act(async () => {
      vi.advanceTimersByTime(60_000)
    })
    expect(now()).toBe('721')
    // The keys are on the number in the head of each day.
    const head = (date: string) =>
      find(`[role="columnheader"] [data-shapeon~="calendar-day-number"][data-date="${date}"]`)
    expect(head('2027-01-05').tabIndex).toBe(0)
    await press(head('2027-01-05'), 'PageDown')
    expect(document.activeElement).toBe(head('2027-01-12'))
    await act(async () => trigger('Day').click())
    expect(changed).toHaveBeenLastCalledWith('day')
    expect(document.querySelectorAll('[role="columnheader"]')).toHaveLength(1)
    expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('Tuesday, January 12, 2027')
    expect(error).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

/** A week whose events the app keeps: each move comes back to it. */
function RepeatingCalendar({ told }: { told: (change: CalendarEventChange) => void }) {
  const [events, setEvents] = useState<CalendarEventData[]>([
    {
      value: 'standup',
      label: 'Standup',
      start: '2027-01-04T10:00',
      end: '2027-01-04T10:15',
      repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
    },
  ])
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      timeZone="Asia/Tashkent"
      hourCycle={24}
      startOfWeek={1}
      onEventChange={(change) => {
        told(change)
        const { recurrence } = change
        if (!recurrence) return
        setEvents((list) => [
          ...list.map((one) =>
            one.value === change.event.value ? { ...one, ...recurrence.update } : one,
          ),
          ...(recurrence.add ? [{ ...change.event, ...recurrence.add, value: 'new' }] : []),
        ])
      }}
    />
  )
}

it('calendar: a moved time of an event that repeats asks which times change, then all move', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const told = vi.fn()
    await render(<RepeatingCalendar told={told} />)
    const standupOn = (date: string) =>
      find(
        `[data-shapeon~="calendar-column"][data-date="${date}"] [data-shapeon~="calendar-event"]`,
      )
    const key = async (element: HTMLElement, name: string, shiftKey = false) => {
      await act(async () => {
        element.focus()
        element.dispatchEvent(
          new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
        )
      })
      await frame()
    }
    await key(standupOn('2027-01-06'), 'ArrowDown', true)
    await key(standupOn('2027-01-06'), 'Enter')
    const dialog = find('[role="dialog"]')
    expect(dialog.getAttribute('data-shapeon')).toContain('calendar-question')
    const title = document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')
    expect(title?.textContent).toBe('Standup repeats: which times to change?')
    const buttons = [...dialog.querySelectorAll('button')]
    expect(buttons.map((one) => one.textContent)).toEqual([
      'This event',
      'This and following events',
      'All events',
      'Cancel',
    ])
    expect(document.activeElement).toBe(buttons[0])
    expect(find('[data-shapeon~="calendar-header"]').hasAttribute('inert')).toBe(true)
    expect(find('[data-shapeon~="calendar-grid"]').hasAttribute('inert')).toBe(true)
    expect(standupOn('2027-01-06').getAttribute('aria-busy')).toBe('true')
    expect(told).not.toHaveBeenCalled()
    await act(async () => buttons[2]?.click())
    await frame()
    expect(told.mock.calls[0]?.[0].recurrence.scope).toBe('all')
    expect(document.querySelector('[role="dialog"]')).toBe(null)
    expect(find('[data-shapeon~="calendar-grid"]').hasAttribute('inert')).toBe(false)
    expect(
      [...document.querySelectorAll('[data-shapeon~="calendar-event"]')].map((one) =>
        one.getAttribute('aria-label'),
      ),
    ).toEqual([
      'Standup, 10:15 to 10:30, repeats',
      'Standup, 10:15 to 10:30, repeats',
      'Standup, 10:15 to 10:30, repeats',
    ])
    expect(document.activeElement?.id).toMatch(/-day-2027-01-06$/)
    // This one alone: the time leaves its repeat, and a new event takes its place.
    await key(standupOn('2027-01-08'), 'ArrowUp', true)
    await key(standupOn('2027-01-08'), 'Enter')
    await act(async () => find('[data-scope="this"]').click())
    await frame()
    expect(
      [...document.querySelectorAll('[data-shapeon~="calendar-event"]')].map((one) =>
        one.getAttribute('aria-label'),
      ),
    ).toEqual([
      'Standup, 10:15 to 10:30, repeats',
      'Standup, 10:15 to 10:30, repeats',
      'Standup, 10:00 to 10:15',
    ])
  } finally {
    vi.useRealTimers()
  }
})

function MovingCalendar({ told }: { told: (change: CalendarEventChange) => void }) {
  const [events, setEvents] = useState(meetings)
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      timeZone="Asia/Tashkent"
      hourCycle={24}
      startOfWeek={1}
      onEventChange={(change) => {
        told(change)
        setEvents((list) =>
          list.map((one) =>
            one.value === change.event.value
              ? { ...one, start: change.start, end: change.end }
              : one,
          ),
        )
      }}
    />
  )
}

it('calendar: moves an event with the keys and the pointer, says so, and stops with the page', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const told = vi.fn()
    await render(<MovingCalendar told={told} />)
    const key = async (name: string, shiftKey = false) => {
      await act(async () => {
        const button = eventButton('Planning')
        button.focus()
        button.dispatchEvent(
          new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
        )
      })
      await frame()
    }
    const column = (date: string) => find(`[data-shapeon~="calendar-column"][data-date="${date}"]`)
    const status = () => find('[data-shapeon~="calendar-status"]').textContent
    expect(eventButton('Planning').hasAttribute('data-movable')).toBe(true)
    expect(
      eventButton('Planning').querySelector('[data-shapeon~="calendar-event-resize"]'),
    ).not.toBe(null)
    expect(find('[data-shapeon~="calendar-instructions"]').textContent).toContain('Shift')
    await key('ArrowDown', true)
    expect(eventButton('Planning').hasAttribute('data-dragging')).toBe(true)
    expect(status()).toBe('Planning, Tuesday, January 5, 2027, 09:15 to 10:15')
    await key('ArrowRight')
    // Drawn in the next day, it keeps the focus.
    expect(column('2027-01-06').contains(eventButton('Planning'))).toBe(true)
    expect(document.activeElement).toBe(eventButton('Planning'))
    await key('Enter')
    expect(told).toHaveBeenCalledTimes(1)
    expect(eventButton('Planning').hasAttribute('data-dragging')).toBe(false)
    expect(eventButton('Planning').textContent).toBe('Planning 09:15 to 10:15')
    expect(column('2027-01-06').contains(eventButton('Planning'))).toBe(true)
    expect(status()).toBe('Planning moved to Wednesday, January 6, 2027, 09:15 to 10:15')

    // A drag of the pointer that goes on as the calendar leaves the page stops with it.
    for (const [at, cell] of [
      ...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-column"]'),
    ].entries())
      cell.getBoundingClientRect = () =>
        ({ left: at * 100, right: at * 100 + 100, top: 0, bottom: 1440, height: 1440 }) as DOMRect
    const pointer = (type: string, y: number) =>
      Object.assign(
        new MouseEvent(type, { clientX: 250, clientY: y, bubbles: true, cancelable: true }),
        { pointerId: 1, pointerType: 'mouse' },
      )
    await act(async () => {
      eventButton('Planning').dispatchEvent(pointer('pointerdown', 570))
      dispatchEvent(pointer('pointermove', 640))
    })
    expect(eventButton('Planning').hasAttribute('data-dragging')).toBe(true)
    await act(async () => root.render(null))
    dispatchEvent(pointer('pointerup', 640))
    expect(told).toHaveBeenCalledTimes(1)
    expect(error).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

function CreatingCalendar({ made }: { made: (event: CalendarNewEventData) => unknown }) {
  const [events, setEvents] = useState(meetings)
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      timeZone="Asia/Tashkent"
      hourCycle={24}
      startOfWeek={1}
      onEventCreate={(event) => {
        const answer = made(event)
        const add = () => setEvents((list) => [...list, { value: `new-${list.length}`, ...event }])
        if (answer instanceof Promise) return answer.then(add)
        add()
      }}
    />
  )
}

it('calendar: a drag over empty times asks the name of the new event, then the app adds it', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    let answer: unknown
    const made = vi.fn(() => answer)
    await render(<CreatingCalendar made={made} />)
    const columns = () => [
      ...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-column"]'),
    ]
    const pointer = (type: string, y: number) =>
      Object.assign(
        new MouseEvent(type, { clientX: 250, clientY: y, bubbles: true, cancelable: true }),
        { pointerId: 1, pointerType: 'mouse' },
      )
    const drag = async () => {
      for (const [at, cell] of columns().entries())
        cell.getBoundingClientRect = () =>
          ({ left: at * 100, right: at * 100 + 100, top: 0, bottom: 1440, height: 1440 }) as DOMRect
      await act(async () => {
        columns()[2]?.dispatchEvent(pointer('pointerdown', 600))
        dispatchEvent(pointer('pointermove', 700))
        dispatchEvent(pointer('pointerup', 700))
      })
      await frame()
    }
    const field = () => find('[data-shapeon~="calendar-new-event-input"]') as HTMLInputElement
    const status = () => find('[data-shapeon~="calendar-status"]').textContent
    const send = async (text: string) => {
      field().value = text
      await act(async () => {
        ;(field().form as HTMLFormElement).requestSubmit()
      })
      await frame()
    }
    await drag()
    const dialog = find('[role="dialog"]')
    expect(dialog.getAttribute('data-shapeon')).toContain('calendar-new-event')
    const named = (attribute: string) =>
      document.getElementById(dialog.getAttribute(attribute) ?? '')?.textContent
    expect(named('aria-labelledby')).toBe('New event')
    expect(named('aria-describedby')).toBe('Wednesday, January 6, 2027, 10:00 to 11:45')
    expect(document.activeElement).toBe(field())
    expect(field().getAttribute('aria-label')).toBe('Name')
    expect([...dialog.querySelectorAll('button')].map((one) => one.textContent)).toEqual([
      'Add',
      'Cancel',
    ])
    expect(find('[data-shapeon~="calendar-grid"]').hasAttribute('inert')).toBe(true)
    expect(find('[data-draft]')).not.toBeNull()
    expect(made).not.toHaveBeenCalled()
    // Spaces alone send nothing; a name goes to the app without the spaces around it.
    await send('   ')
    expect(made).not.toHaveBeenCalled()
    await send('  Review ')
    expect(made).toHaveBeenLastCalledWith({
      start: '2027-01-06T10:00',
      end: '2027-01-06T11:45',
      allDay: false,
      timeZone: 'Asia/Tashkent',
      label: 'Review',
    })
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(find('[data-draft]')).toBeNull()
    expect(eventButton('Review').getAttribute('aria-label')).toBe('Review, 10:00 to 11:45')
    expect(status()).toBe('Added Review: Wednesday, January 6, 2027, 10:00 to 11:45.')
    expect(document.activeElement?.id).toMatch(/-day-2027-01-06$/)
    // Escape closes it with nothing made.
    await drag()
    await press(field(), 'Escape')
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(made).toHaveBeenCalledTimes(1)
    // A promise keeps it waiting, the name read-only, until it settles.
    let settle: () => void = () => {}
    answer = new Promise<void>((resolve) => {
      settle = resolve
    })
    await drag()
    await send('Call')
    expect(find('[role="dialog"]').hasAttribute('data-pending')).toBe(true)
    expect(field().readOnly).toBe(true)
    expect(field().value).toBe('Call')
    expect(find('[data-shapeon~="calendar-new-event-submit"]').getAttribute('aria-disabled')).toBe(
      'true',
    )
    await act(async () => {
      settle()
      await answer
    })
    await frame()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(eventButton('Call')).not.toBeNull()
    expect(error).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

function DeletingCalendar() {
  const [events, setEvents] = useState<CalendarEventData[]>([
    ...meetings,
    {
      value: 'standup',
      label: 'Standup',
      start: '2027-01-04T11:00',
      end: '2027-01-04T11:15',
      repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
    },
  ])
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      timeZone="Asia/Tashkent"
      hourCycle={24}
      startOfWeek={1}
      onEventDelete={({ event, recurrence }) =>
        setEvents((list) =>
          recurrence?.update
            ? list.map((one) =>
                one.value === event.value ? { ...one, ...recurrence.update } : one,
              )
            : list.filter((one) => one.value !== event.value),
        )
      }
    />
  )
}

it('calendar: the button on an event and Delete on it delete it; a time that repeats asks first', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    await render(<DeletingCalendar />)
    const status = () => find('[data-shapeon~="calendar-status"]').textContent
    const cross = (one: HTMLElement) =>
      one.querySelector<HTMLElement>('[data-shapeon~="calendar-event-delete"]')
    const planning = eventButton('Planning')
    expect(planning.hasAttribute('data-deletable')).toBe(true)
    // After its words and its edge, seen only: the keys delete with Delete.
    expect(planning.lastElementChild).toBe(cross(planning))
    expect(cross(planning)?.getAttribute('aria-hidden')).toBe('true')
    await act(async () => {
      cross(planning)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    })
    await frame()
    expect(eventButton('Planning')).toBeUndefined()
    expect(status()).toBe('Deleted Planning: Tuesday, January 5, 2027, 09:00 to 10:00.')
    await press(eventButton('Lunch'), 'Delete')
    expect(eventButton('Lunch')).toBeUndefined()
    expect(document.activeElement?.id).toMatch(/-day-2027-01-05$/)
    const standup = (date: string) =>
      find(
        `[data-shapeon~="calendar-column"][data-date="${date}"] [data-shapeon~="calendar-event"]`,
      )
    await press(standup('2027-01-06'), 'Delete')
    const dialog = find('[role="dialog"]')
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent).toBe(
      'Standup repeats: which times to delete?',
    )
    expect(standup('2027-01-06').hasAttribute('data-pending')).toBe(true)
    await act(async () => {
      ;(find('[data-shapeon~="calendar-question-choice"]') as HTMLButtonElement).click()
    })
    await frame()
    expect(standup('2027-01-06')).toBeNull()
    expect(standup('2027-01-08')).not.toBeNull()
    expect(status()).toBe('Deleted Standup: Wednesday, January 6, 2027, 11:00 to 11:15.')
    expect(error).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

/** Sets what the editor and its Delete give, as an app would. */
const applyEdit = (
  list: CalendarEventData[],
  { event, label, recurrence }: CalendarEventUpdate,
): CalendarEventData[] => {
  const changed = list.map((one) =>
    one.value === event.value ? { ...one, ...(recurrence ? recurrence.update : { label }) } : one,
  )
  return recurrence?.add
    ? [...changed, { ...event, ...recurrence.add, value: `${event.value}-${changed.length}` }]
    : changed
}

function EditingCalendar() {
  const [events, setEvents] = useState<CalendarEventData[]>([
    ...meetings,
    {
      value: 'standup',
      label: 'Standup',
      start: '2027-01-04T11:00',
      end: '2027-01-04T11:15',
      repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
    },
  ])
  return (
    <Calendar
      events={events}
      defaultDate="2027-01-05"
      defaultView="week"
      timeZone="Asia/Tashkent"
      hourCycle={24}
      startOfWeek={1}
      onEventUpdate={(update) => setEvents((list) => applyEdit(list, update))}
      onEventDelete={({ event }) =>
        setEvents((list) => list.filter((one) => one.value !== event.value))
      }
    />
  )
}

it('calendar: a click on an event opens its editor, which renames or deletes it', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    await render(<EditingCalendar />)
    const click = async (element: HTMLElement | null | undefined) => {
      await act(async () => {
        element?.click()
      })
      await frame()
    }
    const send = async (text: string) => {
      field().value = text
      await act(async () => {
        ;(field().form as HTMLFormElement).requestSubmit()
      })
      await frame()
    }
    const status = () => find('[data-shapeon~="calendar-status"]').textContent
    const field = () => find('[data-shapeon~="calendar-editor-input"]') as HTMLInputElement
    const dialog = () => find('[data-shapeon~="calendar-editor"]')
    const standup = (date: string) =>
      find(
        `[data-shapeon~="calendar-column"][data-date="${date}"] [data-shapeon~="calendar-event"]`,
      )
    const planning = eventButton('Planning')
    expect(planning.getAttribute('aria-haspopup')).toBe('dialog')
    await click(planning)
    expect(dialog().getAttribute('role')).toBe('dialog')
    const named = (attribute: string) =>
      document.getElementById(dialog().getAttribute(attribute) ?? '')?.textContent
    expect(named('aria-labelledby')).toBe('Edit event')
    expect(named('aria-describedby')).toBe('Tuesday, January 5, 2027, 09:00 to 10:00')
    expect(field().value).toBe('Planning')
    expect(document.activeElement).toBe(field())
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 8])
    expect([...dialog().querySelectorAll('button')].map((one) => one.textContent)).toEqual([
      'Save',
      'Delete',
      'Cancel',
    ])
    expect(find('[data-shapeon~="calendar-grid"]').hasAttribute('inert')).toBe(true)
    await send(' Planning 2 ')
    expect(document.querySelector('[data-shapeon~="calendar-editor"]')).toBeNull()
    expect(eventButton('Planning 2')).not.toBeUndefined()
    expect(status()).toBe('Saved Planning 2.')
    expect(document.activeElement).toBe(eventButton('Planning 2'))
    // Escape closes it with the name as it was, the keys back on the event.
    await click(eventButton('Lunch'))
    await press(field(), 'Escape')
    expect(document.querySelector('[data-shapeon~="calendar-editor"]')).toBeNull()
    expect(document.activeElement).toBe(eventButton('Lunch'))
    // Its Delete deletes the event: the keys go to its day.
    await click(eventButton('Lunch'))
    await click(find('[data-shapeon~="calendar-editor-delete"]'))
    expect(eventButton('Lunch')).toBeUndefined()
    expect(status()).toMatch(/^Deleted Lunch: Tuesday, January 5, 2027, 12:00/)
    expect(document.activeElement?.id).toMatch(/-day-2027-01-05$/)
    // A time of an event that repeats asks which of its times take the name.
    await click(standup('2027-01-06'))
    await send('Daily')
    expect(document.querySelector('[data-shapeon~="calendar-editor"]')).toBeNull()
    const question = find('[data-shapeon~="calendar-question"]')
    expect(
      document.getElementById(question.getAttribute('aria-labelledby') ?? '')?.textContent,
    ).toBe('Standup repeats: which times to change?')
    await click(find('[data-shapeon~="calendar-question-choice"]'))
    expect(standup('2027-01-06').getAttribute('aria-label')).toMatch(/^Daily,/)
    expect(standup('2027-01-08').getAttribute('aria-label')).toMatch(/^Standup,/)
    expect(status()).toBe('Saved Daily.')
    expect(error).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('calendar: an id goes on the root, as any attribute', async () => {
  await render(<Calendar events={meetings} defaultDate="2027-01-05" id="month" />)
  expect(find('[data-shapeon~="calendar-root"]').id).toBe('month')
  expect(error).not.toHaveBeenCalled()
})

it('calendar: hydrates over the HTML of a server on another day, then marks today', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  const box = document.body.appendChild(document.createElement('div'))
  let hydrated: ReturnType<typeof hydrateRoot> | undefined
  try {
    vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
    const page = <Calendar events={meetings} date="2027-01-05" timeZone="Asia/Tashkent" />
    const html = renderToString(page)
    // The server marks no today: its day may not be the reader's.
    expect(html).not.toContain('aria-current="date"')
    vi.setSystemTime(new Date('2027-01-06T07:00:00Z'))
    box.innerHTML = html
    await act(async () => {
      hydrated = hydrateRoot(box, page)
    })
    expect(error).not.toHaveBeenCalled()
    expect(box.querySelector('[aria-current="date"]')?.getAttribute('data-date')).toBe('2027-01-06')
  } finally {
    await act(async () => hydrated?.unmount())
    box.remove()
    vi.useRealTimers()
  }
})

it('calendar: the time zone picker shows the zone, finds another by what is typed, and Enter shows the events there', async () => {
  const chosen = vi.fn()
  const props = {
    events: [{ value: 'call', label: 'Call', start: '2027-01-05T10:00:00+05:00' }],
    date: '2027-01-05',
    view: 'day' as const,
    defaultTimeZone: 'Asia/Tashkent',
    timeZonePicker: true,
    hourCycle: 24 as const,
    onTimeZoneChange: chosen,
  }
  expect(renderToString(<Calendar {...props} />)).toContain('Tashkent (UTC+5)')
  await render(<Calendar {...props} />)
  const trigger = find('[data-shapeon~="calendar-zone-trigger"]') as HTMLButtonElement
  expect(trigger.textContent).toBe('Tashkent (UTC+5)')
  expect(trigger.getAttribute('aria-label')).toBe('Time zone: Tashkent (UTC+5)')
  // After the title, before the views.
  expect(trigger.previousElementSibling?.getAttribute('data-shapeon')).toContain('calendar-title')
  const time = () => find('[data-shapeon~="calendar-event"]').getAttribute('aria-label')
  expect(time()).toContain('10:00')
  await act(async () => {
    trigger.click()
  })
  await frame()
  const dialog = find('[data-shapeon~="calendar-zone-picker"]')
  expect(dialog.getAttribute('role')).toBe('dialog')
  expect(document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent).toBe(
    'Time zone',
  )
  const field = find('[data-shapeon~="calendar-zone-picker-input"]') as HTMLInputElement
  expect(document.activeElement).toBe(field)
  const list = find('[data-shapeon~="calendar-zone-picker-list"]')
  expect(field.getAttribute('aria-controls')).toBe(list.id)
  const active = () => document.getElementById(field.getAttribute('aria-activedescendant') ?? '')
  expect(active()?.textContent).toBe('Tashkent UTC+5')
  expect(active()?.getAttribute('aria-current')).toBe('true')
  expect(find('[data-shapeon~="calendar-header"]').hasAttribute('inert')).toBe(true)
  await act(async () => {
    typeInto(field, 'new york')
  })
  await frame()
  const options = [...list.querySelectorAll('[data-shapeon~="calendar-zone-option"]')]
  expect(options.map((one) => one.textContent)).toEqual(['New York UTC-5'])
  expect([...(options[0]?.children ?? [])].map((one) => one.getAttribute('data-shapeon'))).toEqual([
    'calendar-zone-option-name',
    'calendar-zone-option-offset',
  ])
  expect(active()).toBe(options[0])
  expect(active()?.getAttribute('aria-selected')).toBe('true')
  await press(field, 'Enter')
  expect(chosen).toHaveBeenCalledWith('America/New_York')
  expect(document.querySelector('[data-shapeon~="calendar-zone-picker"]')).toBeNull()
  expect(document.activeElement).toBe(find('[data-shapeon~="calendar-zone-trigger"]'))
  expect(find('[data-shapeon~="calendar-zone-trigger"]').textContent).toBe('New York (UTC-5)')
  expect(find('[data-shapeon~="calendar-status"]').textContent).toBe(
    'Time zone changed to New York (UTC-5).',
  )
  // 10:00 in Tashkent is midnight in New York.
  expect(time()).toContain('00:00')
  // Nothing found: its words instead of the zones; Escape closes it with the zone as it was.
  await act(async () => {
    find('[data-shapeon~="calendar-zone-trigger"]').click()
  })
  await frame()
  await act(async () => {
    typeInto(find('[data-shapeon~="calendar-zone-picker-input"]') as HTMLInputElement, 'atlantis')
  })
  await frame()
  expect(find('[data-shapeon~="calendar-zone-picker-empty"]').textContent).toBe(
    'No time zone found',
  )
  await press(find('[data-shapeon~="calendar-zone-picker-input"]'), 'Escape')
  expect(document.querySelector('[data-shapeon~="calendar-zone-picker"]')).toBeNull()
  expect(chosen).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(find('[data-shapeon~="calendar-zone-trigger"]'))
})
