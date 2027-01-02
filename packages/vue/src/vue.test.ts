import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  type App,
  createApp,
  createSSRApp,
  createTextVNode,
  defineComponent,
  type FunctionalComponent,
  h,
  nextTick,
  ref,
  shallowRef,
  type VNodeChild,
  watch,
} from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Accordion } from './accordion'
import { Alert } from './alert'
import { Avatar } from './avatar'
import { Breadcrumbs } from './breadcrumbs'
import { Button } from './button'
import {
  Calendar,
  type CalendarEventChange,
  type CalendarEventData,
  type CalendarEventDeletion,
  type CalendarEventUpdate,
  CalendarGrid,
  type CalendarNewEventData,
  CalendarRoot,
  CalendarTitle,
  type CalendarViewName,
  useCalendar,
} from './calendar'
import { Card } from './card'
import { Checkbox, useCheckbox } from './checkbox'
import { CheckboxGroup, useCheckboxGroup } from './checkbox-group'
import { Combobox, useCombobox } from './combobox'
import { ConfirmDialog } from './confirm-dialog'
import { DataTable, type DataTableColumn, type DataTableQuery } from './data-table'
import { DatePicker, DateRangePicker, useDatePicker, useDateRangePicker } from './date-picker'
import { Dialog, DialogTrigger, useDialog } from './dialog'
import { Drawer, DrawerClose, useDrawer } from './drawer'
import { EmptyState } from './empty-state'
import { Field } from './field'
import { FileUpload, useFileUpload } from './file-upload'
import { Input } from './input'
import { Kanban, KanbanContent, KanbanLabel, KanbanRoot, useKanban } from './kanban'
import { MaskInput, useMaskInput } from './mask-input'
import { Menu, MenuContent, MenuItem, MenuRoot, useMenu } from './menu'
import { MultiSelect, useMultiSelect } from './multi-select'
import { NumberInput, NumberInputRoot, useNumberInput } from './number-input'
import { Pagination, usePagination } from './pagination'
import { PasswordInput, usePasswordInput } from './password-input'
import { PinInput, usePinInput } from './pin-input'
import { Popover, PopoverClose, usePopover } from './popover'
import { Progress } from './progress'
import { RadioGroup, useRadioGroup } from './radio-group'
import { RatingGroup } from './rating-group'
import { Select, useSelect } from './select'
import { Skeleton } from './skeleton'
import { Slider } from './slider'
import {
  SortableList,
  SortableListContent,
  SortableListLabel,
  SortableListRoot,
  useSortableList,
} from './sortable-list'
import { Steps, useSteps } from './steps'
import { Switch, useSwitch } from './switch'
import { Tabs, useTabs } from './tabs'
import { Tag } from './tag'
import { Textarea } from './textarea'
import { ShapeonProvider, uz } from './texts'
import { Timer } from './timer'
import { createToaster, Toaster, ToastRoot, toaster } from './toast'
import { ToggleGroup } from './toggle-group'
import { Tooltip, useTooltip } from './tooltip'

const items = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
]

const tabs = [
  { value: 1, label: 'One', content: 'Panel one' },
  { value: 2, label: 'Two', content: () => h('b', 'Panel two') },
]

/** What a router gives: a component that takes `href`. */
const Link: FunctionalComponent = (_, { attrs, slots }) =>
  h('a', { 'data-router': '', ...attrs }, slots.default?.())

let app: App | undefined
const warn = vi.spyOn(console, 'warn')

beforeEach(() => warn.mockClear())
afterEach(() => {
  app?.unmount()
  app = undefined
  document.body.innerHTML = ''
})
function render(view: () => VNodeChild) {
  app = createApp({ render: view })
  app.mount(document.body.appendChild(document.createElement('div')))
  return nextTick()
}
const find = (selector: string) => document.querySelector(selector) as HTMLElement
/** Vue leaves one in the place of everything that is not drawn. */
const withoutComments = (html: string) => html.replace(/<!--.*?-->/g, '')

it('renders on the server without warnings, popups closed', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => [
        h(Button, { loading: true }, () => 'Save'),
        h(Field, { label: 'City', error: 'Wrong' }, () =>
          h(Select, { items, name: 'city', defaultValue: 2 }),
        ),
        h(Dialog, { trigger: 'Open', title: 'Title', defaultOpen: true }),
        h(Checkbox, { defaultChecked: true }, () => 'Checkbox'),
        h(Switch, { modelValue: true }, () => 'Switch'),
        h(RadioGroup, { items, modelValue: 2 }),
        h(Textarea, { modelValue: 'Text', autoResize: true }),
        h(Textarea, { defaultValue: 'Area' }),
        h(Menu, { items, defaultOpen: true }, () => 'Menu'),
        h(Tooltip, { content: 'Hint', defaultOpen: true }, () => 'Tooltip'),
        h(ConfirmDialog, { trigger: 'Ask', title: 'Sure?', defaultOpen: true }),
        h(Popover, { trigger: 'Info', title: 'Info', defaultOpen: true }),
        h(Drawer, { trigger: 'Details', title: 'Details', defaultOpen: true }),
        h(PasswordInput, { 'aria-label': 'Password', defaultValue: 'secret' }),
        h(Steps, {
          items: [
            { label: 'One', content: 'First' },
            { label: 'Two', content: 'Second' },
          ],
        }),
        h(Input, { defaultValue: 'First' }),
        h(Alert, { type: 'error', title: 'No place left' }),
        h(Toaster),
        h(Toaster, { portal: false, label: 'In place' }),
        h(Tabs, { items: tabs }),
        h(Avatar, { src: '/a.png', name: 'Ali' }),
        h(Avatar, { name: 'Vali' }),
        h(Pagination, { pageCount: 3, href: '/{page}' }),
        h(Progress, { label: 'Upload', value: 40 }),
        h(Breadcrumbs, { items: [{ label: 'Home', href: '/' }, { label: 'Here' }] }),
      ],
    }),
  )
  expect(html).toContain('Panel one')
  expect(html).not.toContain('Panel two')
  expect(html).toMatch(/<img[^>]* src="\/a.png"/)
  expect(html).toContain('>V</span>')
  expect(html).toContain('href="/3"')
  expect(html).toContain('aria-valuenow="40"')
  expect(html).toContain('--shapeon-progress:40')
  expect(withoutComments(html)).toMatch(/<span[^>]* aria-current="page"[^>]*>Here<\/span>/)
  expect(html).toContain('role="alert"')
  // With a portal it comes after the first render; the toasts come later than both.
  expect(html.match(/role="region"/g)).toHaveLength(1)
  expect(html.match(/ checked/g)).toHaveLength(3)
  expect(html).toContain('>Text</textarea>')
  expect(html).toContain('>Area</textarea>')
  expect(html).not.toMatch(/<textarea[^>]* value=/)
  expect(html).toContain(' value="First"')
  expect(html).toMatch(/<input[^>]* type="password"[^>]* value="secret"/)
  expect(html).toMatch(/<button[^>]* aria-current="step"/)
  expect(withoutComments(html)).toMatch(/<div[^>]* hidden[^>]*>Second<\/div>/)
  expect(html).toContain('>Two</span>')
  expect(html).toContain('Wrong')
  expect(html).not.toMatch(/role="(dialog|alertdialog|menu|tooltip)"/)
  expect(warn).not.toHaveBeenCalled()
})

it('a loading submit button does not send the form', async () => {
  const submit = vi.fn((event: Event) => event.preventDefault())
  const loading = ref(true)
  await render(() =>
    h('form', { onSubmit: submit }, [
      h(Button, { type: 'submit', loading: loading.value }, () => h('b', 'Send')),
    ]),
  )
  find('b').click()
  expect(submit).not.toHaveBeenCalled()
  loading.value = false
  await nextTick()
  find('b').click()
  expect(submit).toHaveBeenCalledOnce()
})

it('v-model: null, zero, back to undefined, modifiers', async () => {
  const text = ref<string | number | null | undefined>(null)
  await render(() =>
    h(Input, {
      modelValue: text.value,
      modelModifiers: { trim: true },
      'onUpdate:modelValue': (value) => {
        text.value = value
      },
    }),
  )
  const input = find('input') as HTMLInputElement
  expect(input.value).toBe('')
  expect(input.getAttributeNames()).not.toContain('modelmodifiers')
  text.value = 0
  await nextTick()
  expect(input.value).toBe('0')
  input.value = ' a '
  input.dispatchEvent(new Event('input'))
  expect(text.value).toBe('a')
  text.value = undefined
  await nextTick()
  expect(input.value).toBe('')
  expect(warn).not.toHaveBeenCalled()
})

it('attributes without a value are true', async () => {
  // What `<Input disabled readonly>` compiles to.
  await render(() => h(Input, { disabled: '', readonly: '' } as never))
  const input = find('input') as HTMLInputElement
  expect([input.disabled, input.readOnly]).toEqual([true, true])
})

it('shows the label when the items arrive after the value', async () => {
  const list = ref<typeof items>([])
  await render(() => h(Select, { items: list.value, modelValue: 2, placeholder: 'Choose' }))
  expect(find('[data-shapeon=select-value]').textContent).toBe('Choose')
  list.value = items
  await nextTick()
  expect(find('[data-shapeon=select-value]').textContent).toBe('Two')
})

it('the attributes of a whole control go to the element with focus', async () => {
  const blur = vi.fn()
  await render(() => [
    h(Checkbox, { class: 'c', 'aria-label': 'All', id: 'all', 'data-x': '1', onBlur: blur }),
    h(Select, { items, class: 's', 'aria-label': 'Number' }),
  ])
  const input = find('#all')
  expect(input.getAttribute('type')).toBe('checkbox')
  expect(input.getAttribute('aria-label')).toBe('All')
  expect(input.getAttribute('aria-labelledby')).toBeNull()
  expect(find('label.c').dataset.x).toBe('1')
  expect(find('.s button').getAttribute('aria-label')).toBe('Number')
  expect(find('.s').getAttribute('aria-label')).toBeNull()
  input.dispatchEvent(new FocusEvent('blur'))
  expect(blur).toHaveBeenCalledOnce()
  expect(warn).not.toHaveBeenCalled()
})

it('v-model of a checkbox: undefined at first, and back to undefined', async () => {
  const on = ref<boolean>()
  await render(() =>
    h(Checkbox, {
      modelValue: on.value,
      'onUpdate:modelValue': (value) => {
        on.value = value
      },
    }),
  )
  const input = find('input') as HTMLInputElement
  input.click()
  await vi.waitFor(() => expect(on.value).toBe(true))
  on.value = undefined
  await vi.waitFor(() => expect(input.checked).toBe(false))
})

it('keeps the ARIA attributes that a control has no value for', async () => {
  await render(() => h(Checkbox, { 'aria-labelledby': 'x', 'aria-describedby': 'y' }))
  expect(find('input').getAttribute('aria-labelledby')).toBe('x')
  expect(find('input').getAttribute('aria-describedby')).toBe('y')
})

it('a control has no label when there is nothing to show', async () => {
  await render(() => [
    h(Checkbox, null, () => ''),
    h(Switch, null, () => [null]),
    h(RadioGroup, { items, label: '' }),
    h(Field, { label: '', description: '' }, () => h(Input)),
  ])
  for (const part of ['checkbox-label', 'switch-label', 'radio-group-label', 'field-label'])
    expect(find(`[data-shapeon=${part}]`)).toBeNull()
  expect(find('input:not([type])').getAttribute('aria-describedby')).toBeNull()
})

it('a reset of an untouched form keeps what is on at first', async () => {
  await render(() =>
    h('form', [
      h(Checkbox, { name: 'a', defaultChecked: true }),
      h(Switch, { name: 'b', defaultChecked: true }),
      h(RadioGroup, { name: 'c', items, defaultValue: 2 }),
    ]),
  )
  const form = find('form') as HTMLFormElement
  const sent = () => [...new FormData(form)].join()
  expect(sent()).toBe('a,on,b,on,c,2')
  form.reset()
  await nextTick()
  expect(sent()).toBe('a,on,b,on,c,2')
})

async function type(selector: string, text: string) {
  const input = find(selector) as HTMLInputElement
  input.focus()
  input.value = text
  input.dispatchEvent(new Event('input'))
  await nextTick()
  return input.value
}

it('text that the app refuses or changes does not stay', async () => {
  const digits = ref('')
  await render(() => [
    h(Textarea, { modelValue: 'abc' }),
    h(Input, {
      modelValue: digits.value,
      'onUpdate:modelValue': (text) => {
        digits.value = text.replace(/\D/g, '')
      },
    }),
  ])
  expect(await type('textarea', 'abcd')).toBe('abc')
  expect(await type('input', '12')).toBe('12')
  expect(await type('input', '12x')).toBe('12')
  expect(digits.value).toBe('12')
})

it('text with a modifier is not changed while it is typed', async () => {
  const name = ref('')
  const size = ref<number | string>(0)
  const invalid = ref(false)
  await render(() =>
    h(Field, { invalid: invalid.value }, () => [
      h(Input, {
        class: 'name',
        modelValue: name.value,
        modelModifiers: { trim: true },
        'onUpdate:modelValue': (text) => {
          name.value = text
        },
      }),
      h(Input, {
        class: 'size',
        modelValue: size.value,
        modelModifiers: { number: true },
        'onUpdate:modelValue': (number) => {
          size.value = number
        },
      }),
    ]),
  )
  expect(await type('.name', 'New ')).toBe('New ')
  expect(name.value).toBe('New')
  // Nor when the input renders for another reason.
  invalid.value = true
  await nextTick()
  expect((find('.name') as HTMLInputElement).value).toBe('New ')
  expect(await type('.size', '1.')).toBe('1.')
  expect(size.value).toBe(1)
  expect(await type('.size', '1x')).toBe('1')
  expect(await type('.size', '1.')).toBe('1.')
  invalid.value = false
  await nextTick()
  expect((find('.size') as HTMLInputElement).value).toBe('1.')
  size.value = 2
  await nextTick()
  expect((find('.size') as HTMLInputElement).value).toBe('2')
})

it('an input without v-model keeps its text, and a reset brings the first one back', async () => {
  const invalid = ref(false)
  await render(() =>
    h('form', [
      h(Field, { invalid: invalid.value }, () => h(Input, { defaultValue: 'One' })),
      h(Field, { invalid: invalid.value }, () => h(Textarea, { defaultValue: 1 })),
      h(Field, { invalid: invalid.value }, () => h(Input, { type: 'search' })),
    ]),
  )
  const texts = () =>
    [...document.querySelectorAll<HTMLInputElement>('input, textarea')].map((el) => el.value)
  expect(texts()).toEqual(['One', '1', ''])
  expect(await type('input', 'Two')).toBe('Two')
  expect(await type('textarea', '2')).toBe('2')
  expect(await type('[type=search]', 'x')).toBe('x')
  invalid.value = true
  await nextTick()
  expect(find('input').getAttribute('aria-invalid')).toBe('true')
  expect(texts()).toEqual(['Two', '2', 'x'])
  ;(find('form') as HTMLFormElement).reset()
  expect(texts()).toEqual(['One', '1', ''])
})

it('a radio group takes the focus at first', async () => {
  await render(() => h(RadioGroup, { items, defaultValue: 2, autofocus: true }))
  expect((document.activeElement as HTMLInputElement).value).toBe('2')
  expect(find('[role=radiogroup]').hasAttribute('autofocus')).toBe(false)
})

it('tells about two radios with the same value', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const twice = [...items, { value: '1', label: 'Again' }]
  await render(() => h(RadioGroup, { items: twice }))
  expect(error).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('RadioGroup: two items'))
  error.mockRestore()
})

it('a disabled link of a router in a menu goes nowhere', async () => {
  const go = vi.fn((event: Event) => event.preventDefault())
  // As in Vue Router: its own handler runs before the attributes that it gets.
  const RouterLink = (_: object, { slots }: { slots: { default?: () => VNodeChild } }) =>
    h('a', { href: '#to', onClick: go }, [slots.default?.()])
  const select = vi.fn()
  await render(() =>
    h(MenuRoot, { defaultOpen: true }, () =>
      h(MenuContent, null, () => [
        h(MenuItem, { as: RouterLink, class: 'off', disabled: true, onSelect: select }, () => 'A'),
        h(MenuItem, { as: RouterLink, class: 'on', onSelect: select }, () => 'B'),
      ]),
    ),
  )
  find('.off').click()
  expect(go).not.toHaveBeenCalled()
  expect(select).not.toHaveBeenCalled()
  find('.on').click()
  expect(go).toHaveBeenCalledOnce()
  expect(select).toHaveBeenCalledOnce()
  await vi.waitFor(() => expect(find('[role=menu]')).toBeNull())
})

it('a question stays open when its work fails, and the app hears about it', async () => {
  const failed = vi.fn()
  const update = vi.fn()
  app = createApp({
    render: () =>
      h(ConfirmDialog, {
        title: 'Sure?',
        defaultOpen: true,
        'onUpdate:open': update,
        onConfirm: () => Promise.reject(new Error('Offline')),
      }),
  })
  app.config.errorHandler = failed
  app.mount(document.body.appendChild(document.createElement('div')))
  await nextTick()
  find('[data-shapeon~=confirm-dialog-confirm]').click()
  await vi.waitFor(() => expect(failed).toHaveBeenCalledOnce())
  expect(String(failed.mock.calls[0]?.[0])).toContain('Offline')
  expect(update).not.toHaveBeenCalled()
  expect(find('[data-shapeon~=confirm-dialog-confirm]').hasAttribute('data-loading')).toBe(false)
})

it('a popover is named by its title, its close button by its own words', async () => {
  stubResizeObserver()
  const update = vi.fn()
  await render(() =>
    h(
      Popover,
      { trigger: 'Filters', title: 'Filters', description: 'Pick some.', 'onUpdate:open': update },
      { default: () => h(PopoverClose, null, () => 'Done') },
    ),
  )
  const trigger = find('[data-shapeon~=popover-trigger]')
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  expect(trigger.getAttribute('aria-expanded')).toBe('false')
  trigger.click()
  await vi.waitFor(() => expect(find('[role=dialog]')).not.toBeNull())
  const panel = find('[role=dialog]')
  expect(panel.dataset.shapeon).toBe('popover-content')
  expect(trigger.getAttribute('aria-controls')).toBe(panel.id)
  const name = (attr: string) => document.getElementById(String(panel.getAttribute(attr)))
  // The engine finds the title and the description a moment after the panel is on the page.
  await vi.waitFor(() => expect(name('aria-labelledby')?.textContent).toBe('Filters'))
  expect(name('aria-describedby')?.textContent).toBe('Pick some.')
  const close = find('[data-shapeon~=popover-close]')
  expect(close.hasAttribute('aria-label')).toBe(false)
  close.click()
  await vi.waitFor(() => expect(find('[role=dialog]')).toBeNull())
  expect(update.mock.calls).toEqual([[true], [false]])
})

it('a drawer tells the app once that it closed, and a cancelled close keeps it', async () => {
  const update = vi.fn()
  await render(() =>
    h(
      Drawer,
      { trigger: 'Details', title: 'Order', side: 'start', 'onUpdate:open': update },
      {
        default: () => [
          h(DrawerClose, { onClick: (event: Event) => event.preventDefault() }, () => 'Stay'),
          h(DrawerClose, null, () => 'Done'),
        ],
      },
    ),
  )
  const trigger = find('[data-shapeon~=drawer-trigger]')
  expect(trigger.getAttribute('aria-haspopup')).toBe('dialog')
  trigger.click()
  await vi.waitFor(() => expect(find('[role=dialog]')).not.toBeNull())
  const panel = find('[role=dialog]')
  expect(panel.dataset.shapeon).toBe('drawer-content')
  expect(panel.dataset.swipeDirection).toBe('left')
  const [stay, done] = document.querySelectorAll<HTMLElement>('[data-shapeon~=drawer-close]')
  stay?.click()
  await nextTick()
  expect(find('[role=dialog]')).not.toBeNull()
  done?.click()
  await vi.waitFor(() => expect(find('[role=dialog]')).toBeNull())
  await new Promise((resolve) => setTimeout(resolve, 50))
  expect(update.mock.calls).toEqual([[true], [false]])
})

it('a password shows and hides, and hides again when its form is sent', async () => {
  const update = vi.fn()
  await render(() =>
    h('form', { onSubmit: (event: Event) => event.preventDefault() }, [
      h(PasswordInput, { 'aria-label': 'Password', 'onUpdate:visible': update }),
    ]),
  )
  const input = find('input') as HTMLInputElement
  const toggle = find('[data-shapeon~=password-input-toggle]')
  expect(input.type).toBe('password')
  expect(toggle.getAttribute('aria-label')).toBe('Show password')
  expect(toggle.getAttribute('aria-controls')).toBe(input.id)
  toggle.click()
  await nextTick()
  expect(input.type).toBe('text')
  expect(toggle.getAttribute('aria-label')).toBe('Hide password')
  ;(find('form') as HTMLFormElement).requestSubmit()
  await nextTick()
  expect(input.type).toBe('password')
  expect(update.mock.calls).toEqual([[true], [false]])
  ;(find('form') as HTMLFormElement).reset()
  await nextTick()
  expect(update).toHaveBeenCalledTimes(2)
})

it('steps go in order, and a step given from outside is brought into range', async () => {
  const update = vi.fn()
  const items = [{ label: 'One' }, { label: 'Two' }, { label: 'Three' }]
  const step = ref<number | undefined>(7)
  await render(() => h(Steps, { items, modelValue: step.value, 'onUpdate:modelValue': update }))
  const triggers = () =>
    document.querySelectorAll<HTMLButtonElement>('[data-shapeon~=steps-trigger]')
  expect(find('[data-shapeon~=steps-root]').hasAttribute('data-complete')).toBe(true)
  expect([...triggers()].map((button) => button.textContent)).toEqual([
    '1One, completed',
    '2Two, completed',
    '3Three, completed',
  ])
  step.value = 0
  await nextTick()
  expect(triggers()[2]?.disabled).toBe(true)
  find('[data-shapeon~=steps-next]').click()
  expect(update).toHaveBeenLastCalledWith(1)
  find('[data-shapeon~=steps-list]')
  expect(find('[data-shapeon~=steps-list]').getAttribute('aria-label')).toBe('Steps')
})

it('date picker: a day typed and refused right after another keeps its text and mark', async () => {
  stubResizeObserver()
  await render(() => h(DatePicker, { label: 'Deadline', min: '2026-01-01', max: '2026-12-31' }))
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  const type = (text: string) => {
    input.value = text
    input.dispatchEvent(new Event('input', { bubbles: true }))
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  }
  input.focus()
  // Both before Vue renders the first day.
  type('12/20/2026')
  type('01/05/2027')
  // The engine writes the text of a new value a moment later.
  await new Promise((done) => setTimeout(done, 50))
  expect(input.value).toBe('01/05/2027')
  expect(input.getAttribute('aria-invalid')).toBe('true')
  expect(input.validationMessage).not.toBe('')
})

it('a dialog draws its shade only while it is modal, also when that changes while it is open', async () => {
  const shade = () => document.querySelectorAll('[data-shapeon~=dialog-backdrop]').length
  const modal = ref(false)
  await render(() => h(Dialog, { title: 'Beside', modal: modal.value, defaultOpen: true }))
  await vi.waitFor(() => expect(find('[role=dialog]')).not.toBeNull())
  await nextTick()
  expect(shade()).toBe(0)
  modal.value = true
  await vi.waitFor(() => expect(shade()).toBe(1))
  modal.value = false
  await vi.waitFor(() => expect(shade()).toBe(0))
  expect(find('[role=dialog]')).not.toBeNull()
})

it('the layer of a dialog is behind its window, also when the app opens it', async () => {
  const open = ref(false)
  await render(() => h(Dialog, { open: open.value, title: 'Title' }, { default: () => 'Text' }))
  open.value = true
  await vi.waitFor(() => expect(find('[role=dialog]')).not.toBeNull())
  await nextTick()
  const order = [...document.querySelectorAll<HTMLElement>('body > [data-shapeon]')]
  expect(order.map((el) => el.dataset.shapeon)).toEqual(['dialog-backdrop', 'dialog-positioner'])
})

it('a required select without a name is valid once something is chosen', async () => {
  const value = ref<number | null>(null)
  await render(() => h(Select, { items, modelValue: value.value, required: true }))
  const native = find('select') as HTMLSelectElement
  expect(native.checkValidity()).toBe(false)
  value.value = 2
  await vi.waitFor(() => expect(native.checkValidity()).toBe(true))
  value.value = null
  await vi.waitFor(() => expect(native.checkValidity()).toBe(false))
})

it('v-model.number gives a number', async () => {
  const update = vi.fn()
  await render(() => h(Input, { modelModifiers: { number: true }, 'onUpdate:modelValue': update }))
  const input = find('input') as HTMLInputElement
  input.value = '12'
  input.dispatchEvent(new Event('input'))
  expect(update).toHaveBeenLastCalledWith(12)
})

it('an error slot marks the field only while it shows something', async () => {
  const error = ref('')
  await render(() =>
    h(
      Field,
      { label: 'City' },
      { default: () => h(Input), error: () => [createTextVNode(error.value)] },
    ),
  )
  expect(find('input').getAttribute('aria-invalid')).toBeNull()
  error.value = 'Wrong'
  await nextTick()
  expect(find('input').getAttribute('aria-invalid')).toBe('true')
  expect(find('[data-shapeon=field-error]').textContent).toBe('Wrong')
})

it('toasts follow the store and leave nothing behind', async () => {
  const chat = createToaster()
  const store = shallowRef(chat)
  const shown = ref(true)
  chat.show('Early')
  await render(() =>
    shown.value
      ? h(
          Toaster,
          { toaster: store.value, class: 'own' },
          {
            default: ({ toast }: { toast: { title?: unknown } }) =>
              h(ToastRoot, () => `${toast.title}!`),
          },
        )
      : null,
  )
  await nextTick()
  expect(find('.own').textContent).toBe('Early!')
  toaster.show({ title: () => h('b', 'Other'), duration: 0 })
  await nextTick()
  expect(find('.own').textContent).toBe('Early!')
  store.value = toaster
  await nextTick()
  await nextTick()
  expect(find('.own').children).toHaveLength(1)
  expect(chat.getState().region).toBeUndefined()
  shown.value = false
  await nextTick()
  expect(toaster.getState()).toMatchObject({ toasts: [], region: undefined })
  toaster.dismiss()
  // `chat` keeps its toast with no Toaster: it would warn two seconds later, in another test.
  chat.dismiss()
  expect(warn).not.toHaveBeenCalled()
})

it('a toast draws functions, and no part that has nothing to show', async () => {
  const store = createToaster()
  await render(() => h(Toaster, { toaster: store, closeLabel: 'Yopish' }))
  await nextTick()
  store.show({ title: () => h('b', 'Bold'), description: '', closable: false })
  await nextTick()
  expect(withoutComments(find('[role=status]').innerHTML)).toBe(
    '<div data-shapeon="toast-title"><b>Bold</b></div>',
  )
  store.show('a')
  await nextTick()
  expect(find('button').getAttribute('aria-label')).toBe('Yopish')
  store.dismiss()
})

it('an alert takes another role, and slots', async () => {
  await render(() =>
    h(
      Alert,
      { role: 'note', type: 'warning', description: '', class: 'a' },
      { title: () => h('b', 'Slot') },
    ),
  )
  expect(withoutComments(find('[role=note]').outerHTML)).toBe(
    '<div role="note" class="a" data-shapeon="alert-root" data-type="warning"><div data-shapeon="alert-title"><b>Slot</b></div></div>',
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
  { key: 'age', label: 'Age', sortable: true, align: 'end' },
]
const texts = (selector: string) =>
  [...document.querySelectorAll(selector)].map((element) => element.textContent)

it('data table: the rows, a sort on a header, a search, and nothing found', async () => {
  await render(() =>
    h(
      DataTable as never,
      { rows: people, columns: peopleColumns, label: 'People', searchable: true },
      { 'cell-age': ({ value }: { value: unknown }) => h('b', String(value)) },
    ),
  )
  expect(find('table').getAttribute('aria-label')).toBe('People')
  expect(texts('th')).toEqual(['Name', 'City', 'Age'])
  expect(texts('tbody tr td:first-child')).toEqual(['Ali', 'Oʻrol', 'Dilnoza'])
  expect(find('td[data-align="end"]').innerHTML).toBe('<b>31</b>')
  const [byName, byAge] = document.querySelectorAll<HTMLButtonElement>('th button')
  expect(document.querySelectorAll('th')[1]?.getAttribute('aria-sort')).toBeNull()
  byAge?.click()
  await nextTick()
  expect(byAge?.closest('th')?.getAttribute('aria-sort')).toBe('ascending')
  expect(texts('tbody td:first-child')).toEqual(['Oʻrol', 'Ali', 'Dilnoza'])
  byAge?.click()
  await nextTick()
  expect(texts('tbody td:first-child')).toEqual(['Dilnoza', 'Ali', 'Oʻrol'])
  byAge?.click()
  await nextTick()
  expect(byAge?.closest('th')?.getAttribute('aria-sort')).toBe('none')
  expect(byName?.textContent).toBe('Name')
  expect(find('input[type="search"]').getAttribute('aria-label')).toBe('Search')
  await type('input[type="search"]', "o'rol")
  expect(texts('tbody td:first-child')).toEqual(['Oʻrol'])
  // Said a moment after the search stops changing.
  await vi.waitFor(() => expect(find('[role="status"]').textContent).toBe('1 row'))
  await type('input[type="search"]', 'nobody')
  expect(find('tbody td').getAttribute('colspan')).toBe('3')
  expect(find('tbody td').textContent).toBe('Nothing found')
  expect(find('nav')).toBeNull()
})

it('data table: pages, the query from the app, and the words of the texts', async () => {
  const change = vi.fn()
  const query: Partial<DataTableQuery> = {
    pageSize: 2,
    page: 2,
    sort: { key: 'name', direction: 'asc' },
  }
  await render(() =>
    h(ShapeonProvider, { texts: uz }, () => [
      h(DataTable as never, {
        rows: people,
        columns: peopleColumns,
        label: 'Paged',
        query,
        'onUpdate:query': change,
      }),
      h(DataTable as never, { rows: [], columns: peopleColumns, label: 'Empty' }),
    ]),
  )
  expect(texts('table[aria-label="Paged"] tbody td:first-child')).toEqual(['Oʻrol'])
  expect(texts('nav [aria-current="page"]')).toEqual(['2'])
  ;(find('nav [data-shapeon~="pagination-page"]') as HTMLElement).click()
  await nextTick()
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
  await render(() =>
    h('form', [
      h(DataTable as never, {
        rows: people,
        columns: peopleColumns,
        label: 'Pick',
        selectable: true,
        name: 'people',
        defaultSelected: [2],
        'onUpdate:selected': change,
      }),
    ]),
  )
  const boxes = () => [
    ...document.querySelectorAll<HTMLInputElement>('tbody input[type="checkbox"]'),
  ]
  const all = find('thead input[type="checkbox"]') as HTMLInputElement
  await nextTick()
  expect(boxes().map((box) => box.checked)).toEqual([false, true, false])
  expect(boxes()[0]?.getAttribute('aria-label')).toBe('Select Ali')
  expect(all.indeterminate).toBe(true)
  expect(find('tbody tr[data-selected]').textContent).toContain('Oʻrol')
  boxes()[0]?.click()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith(['1', '2'])
  all.click()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith(['1', '2', '3'])
  expect(all.checked).toBe(true)
  expect(all.indeterminate).toBe(false)
  expect(new FormData(find('form') as HTMLFormElement).getAll('people')).toEqual(['1', '2', '3'])
  all.click()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith([])
  expect(document.querySelectorAll('input[type="hidden"]')).toHaveLength(0)
})

it('data table: a selection that the app keeps as it was shows as it was', async () => {
  const change = vi.fn()
  await render(() =>
    h(DataTable as never, {
      rows: people,
      columns: peopleColumns,
      label: 'Kept',
      selectable: true,
      selected: [1],
      'onUpdate:selected': change,
    }),
  )
  const row = find('tbody input[type="checkbox"]') as HTMLInputElement
  const all = find('thead input[type="checkbox"]') as HTMLInputElement
  row.click()
  await nextTick()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith([])
  expect(row.checked).toBe(true)
  all.click()
  await nextTick()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith(['1', '2', '3'])
  expect(all.checked).toBe(false)
  expect(all.indeterminate).toBe(true)
})

it('data table: rows from a server as they came, a signal per query, and its pages wait', async () => {
  const change = vi.fn()
  const loading = ref(false)
  const page = [people[2], people[0]]
  await render(() =>
    h(DataTable as never, {
      rows: page,
      columns: peopleColumns,
      label: 'Server',
      server: { total: 5 },
      loading: loading.value,
      defaultQuery: { pageSize: 2, page: 2 },
      'onUpdate:query': change,
    }),
  )
  expect(texts('tbody td:first-child')).toEqual(['Dilnoza', 'Ali'])
  expect(texts('nav [aria-current="page"]')).toEqual(['2'])
  ;(find('th button') as HTMLElement).click()
  await nextTick()
  expect(change).toHaveBeenCalledTimes(1)
  const [asked, { signal }] = change.mock.calls[0] as [DataTableQuery, { signal: AbortSignal }]
  expect(asked).toMatchObject({ sort: { key: 'name', direction: 'asc' }, page: 1 })
  expect(texts('tbody td:first-child')).toEqual(['Dilnoza', 'Ali'])
  expect(signal.aborted).toBe(false)
  loading.value = true
  await nextTick()
  expect(find('table').getAttribute('aria-busy')).toBe('true')
  expect(find('nav [aria-current="page"]').getAttribute('aria-disabled')).toBe('true')
  ;(find('th button') as HTMLElement).click()
  await nextTick()
  expect(signal.aborted).toBe(true)
})

it('data table: a server that has not answered yet keeps the page asked', async () => {
  const change = vi.fn()
  await render(() =>
    h(DataTable as never, {
      rows: [],
      columns: peopleColumns,
      label: 'Empty server',
      server: { total: 0 },
      loading: true,
      defaultQuery: { page: 4 },
      'onUpdate:query': change,
    }),
  )
  await nextTick()
  expect(change).not.toHaveBeenCalled()
  expect(texts('tbody td')).toEqual(['Loading…'])
})

it('data table: once a server has answered, a page past its count goes to the last', async () => {
  const change = vi.fn()
  await render(() =>
    h(DataTable as never, {
      rows: [],
      columns: peopleColumns,
      label: 'Answered',
      server: { total: 3 },
      loading: false,
      defaultQuery: { pageSize: 2, page: 5 },
      'onUpdate:query': change,
    }),
  )
  await nextTick()
  expect(change).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }), expect.anything())
})

it('data table: a wide table scrolls across in a named box; a narrow one is a plain box', async () => {
  const width = Object.getOwnPropertyDescriptor(HTMLElement.prototype, 'scrollWidth')
  Object.defineProperty(HTMLElement.prototype, 'scrollWidth', {
    configurable: true,
    get: () => 900,
  })
  const table = (label: string) =>
    h(DataTable as never, { rows: [{ id: 1, name: 'Ali' }], columns: [{ key: 'name' }], label })
  try {
    await render(() => table('Wide'))
    await nextTick()
    const box = find('[data-shapeon~="data-table-viewport"]')
    expect(box.contains(find('table'))).toBe(true)
    expect(box.getAttribute('role')).toBe('region')
    expect(box.getAttribute('aria-label')).toBe('Wide')
    expect(box.tabIndex).toBe(0)
    expect(box.style.overflowX).toBe('auto')
    expect(box.hasAttribute('data-virtual')).toBe(false)
    box.focus()
  } finally {
    if (width) Object.defineProperty(HTMLElement.prototype, 'scrollWidth', width)
    else delete (HTMLElement.prototype as { scrollWidth?: number }).scrollWidth
  }
  // Narrow now: when the focus leaves, the box is measured again and is a region no more.
  const wide = find('[data-shapeon~="data-table-viewport"]')
  wide.blur()
  await nextTick()
  expect(wide.hasAttribute('role')).toBe(false)
  expect(wide.style.overflowX).toBe('')
  app?.unmount()
  await render(() => table('Narrow'))
  await nextTick()
  const box = find('[data-shapeon~="data-table-viewport"]')
  expect(box.hasAttribute('role')).toBe(false)
  expect(box.hasAttribute('tabindex')).toBe(false)
  expect(box.style.overflowX).toBe('')
})

it('data table: virtual, the rows in view drawn, the one with the focus kept', async () => {
  const many = Array.from({ length: 1000 }, (_, at) => ({ id: at + 1, name: `Row ${at + 1}` }))
  await render(() =>
    h(DataTable as never, {
      rows: many,
      columns: [{ key: 'name', label: 'Name' }],
      label: 'Many',
      selectable: true,
      virtual: { rowHeight: 40, overscan: 2 },
    }),
  )
  await nextTick()
  const box = find('[data-shapeon~="data-table-viewport"]')
  expect(box.getAttribute('role')).toBe('region')
  expect(find('table').getAttribute('aria-rowcount')).toBe('1001')
  const places = () =>
    [...document.querySelectorAll('tbody tr[aria-rowindex]')].map((row) =>
      Number(row.getAttribute('aria-rowindex')),
    )
  expect(places()).toHaveLength(17)
  expect(find('tbody tr[aria-hidden]').style.height).toBe(`${(1000 - 17) * 40}px`)
  const first = find('tbody input[type="checkbox"]') as HTMLInputElement
  first.focus()
  await nextTick()
  const frames = vi.spyOn(window, 'requestAnimationFrame')
  box.scrollTop = 20_000
  box.dispatchEvent(new Event('scroll'))
  box.dispatchEvent(new Event('scroll'))
  // Drawn in the next frame, once for both events, not in the scroll event.
  await nextTick()
  expect(places()[1]).toBe(3)
  expect(frames).toHaveBeenCalledTimes(1)
  frames.mockRestore()
  await new Promise((resolve) => requestAnimationFrame(resolve))
  await nextTick()
  expect(places()[0]).toBe(2)
  expect(places().slice(1, 3)).toEqual([500, 501])
  expect(document.activeElement).toBe(first)
  expect(document.querySelector('nav')).toBeNull()
})

it('data table: virtual, the row with the focus is kept where an order moves it', async () => {
  const many = Array.from({ length: 1000 }, (_, at) => ({ id: at + 1, name: `Row ${at + 1}` }))
  const rows = shallowRef(many)
  await render(() =>
    h(DataTable as never, {
      rows: rows.value,
      columns: [{ key: 'name', label: 'Name' }],
      label: 'Moved',
      selectable: true,
      virtual: { rowHeight: 40, overscan: 2 },
    }),
  )
  await nextTick()
  const first = find('tbody input[type="checkbox"]') as HTMLInputElement
  first.focus()
  await nextTick()
  rows.value = [...many].reverse()
  await nextTick()
  await nextTick()
  expect(first.isConnected).toBe(true)
  expect(document.activeElement).toBe(first)
  expect(first.closest('tr')?.getAttribute('aria-rowindex')).toBe('1001')
})

it('looks: a card, a tag, a skeleton, and an empty state with the words of the texts', async () => {
  await render(() =>
    h(ShapeonProvider, { texts: uz }, () => [
      h(
        Card,
        { title: 'Order', description: '', class: 'c' },
        { default: () => 'Body', footer: () => h('b', 'Save') },
      ),
      h(Tag, { type: 'success' }, () => 'Paid'),
      h(Skeleton, { style: 'inline-size: 40px' }),
      h(EmptyState, { description: 'Later' }, { icon: () => h('i'), default: () => h('b', 'Add') }),
      h(EmptyState, { as: 'section', title: null }),
    ]),
  )
  expect(withoutComments(find('[data-shapeon~="card"]').outerHTML)).toBe(
    '<div class="c" data-shapeon="card"><div data-shapeon="card-header"><div data-shapeon="card-title">Order</div></div>Body<div data-shapeon="card-footer"><b>Save</b></div></div>',
  )
  expect(find('[data-shapeon~="tag"]').outerHTML).toBe(
    '<span data-shapeon="tag" data-type="success">Paid</span>',
  )
  expect(find('[data-shapeon~="skeleton"]').outerHTML).toBe(
    '<span style="inline-size: 40px;" data-shapeon="skeleton" aria-hidden="true"></span>',
  )
  expect(withoutComments(find('div[data-shapeon~="empty-state"]').outerHTML)).toBe(
    '<div data-shapeon="empty-state"><div data-shapeon="empty-state-icon" aria-hidden="true"><i></i></div><div data-shapeon="empty-state-title">Hozircha hech narsa yo‘q</div><div data-shapeon="empty-state-description">Later</div><b>Add</b></div>',
  )
  expect(withoutComments(find('section').outerHTML)).toBe(
    '<section data-shapeon="empty-state"></section>',
  )
})

const faq = [
  { value: 1, label: 'One', content: 'Answer one' },
  { value: 2, label: 'Two', content: () => h('b', 'Answer two') },
  { value: 'off', label: 'Off', content: 'Never', disabled: true },
]
const triggers = () => [
  ...document.querySelectorAll<HTMLButtonElement>('[data-shapeon~="accordion-trigger"]'),
]
const openText = () =>
  [...document.querySelectorAll('[data-shapeon~="accordion-content"]:not([hidden])')].map(
    (content) => content.textContent,
  )
const press = async (trigger: HTMLButtonElement | undefined) => {
  trigger?.click()
  await nextTick()
  await nextTick()
}

it('accordion: on the server, the open item only, each trigger in a heading', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => h(Accordion, { items: faq, defaultValue: [2], headingLevel: 2 }),
    }),
  )
  expect(html).toContain('<b>Answer two</b>')
  expect(html).not.toContain('Answer one')
  expect(withoutComments(html)).toMatch(
    /<h2[^>]* data-shapeon="accordion-heading"[^>]*><button[^>]* aria-expanded="true"/,
  )
  expect(warn).not.toHaveBeenCalled()
})

it('accordion: one open at a time, which closes again, with values of any kind', async () => {
  const change = vi.fn()
  const props = shallowRef<Record<string, unknown>>({ items: faq })
  await render(() => h(Accordion as never, { ...props.value, 'onUpdate:modelValue': change }))
  expect(openText()).toEqual([])
  await press(triggers()[0])
  expect(openText()).toEqual(['Answer one'])
  await press(triggers()[1])
  expect(openText()).toEqual(['Answer two'])
  await press(triggers()[1])
  expect(openText()).toEqual([])
  expect(change.mock.calls).toEqual([[[1]], [[2]], [[]]])
  expect(triggers()[2]?.disabled).toBe(true)
  // The app has the last word.
  props.value = { items: faq, modelValue: [2] }
  await nextTick()
  await press(triggers()[0])
  expect(change.mock.lastCall).toEqual([[1]])
  expect(openText()).toEqual(['Answer two'])
  // Not a list, from plain JavaScript: nothing open, nothing thrown.
  props.value = { items: faq, modelValue: '1' }
  await nextTick()
  await nextTick()
  expect(openText()).toEqual([])
  expect(warn).not.toHaveBeenCalled()
})

it('accordion: several open, and one that stays open', async () => {
  const props = shallowRef<Record<string, unknown>>({
    items: faq,
    multiple: true,
    defaultValue: [1],
  })
  await render(() => h(Accordion as never, props.value))
  await press(triggers()[1])
  expect(openText()).toEqual(['Answer one', 'Answer two'])
  app?.unmount()
  await render(() => h(Accordion, { items: faq, collapsible: false, defaultValue: [1] }))
  expect(triggers()[0]?.getAttribute('aria-disabled')).toBe('true')
  await press(triggers()[0])
  expect(openText()).toEqual(['Answer one'])
  expect(triggers()[1]?.getAttribute('aria-disabled')).toBeNull()
  // Without `collapsible`, the open one closes again.
  app?.unmount()
  await render(() => h(Accordion, { items: faq, defaultValue: [1] }))
  await press(triggers()[0])
  expect(openText()).toEqual([])
})

it('tabs: late items, and values of any kind', async () => {
  const change = vi.fn()
  const props = shallowRef<Record<string, unknown>>({ items: [] })
  await render(() => h(Tabs as never, { ...props.value, 'onUpdate:modelValue': change }))
  expect(find('[role=tabpanel]')).toBeNull()
  props.value = { items: tabs, keepMounted: true }
  await nextTick()
  expect(find('[role=tabpanel]:not([hidden])').textContent).toBe('Panel one')
  find('[role=tab]:nth-child(2)').click()
  await nextTick()
  await nextTick()
  expect(change.mock.calls).toEqual([[2]])
  expect(find('[role=tabpanel]:not([hidden])').innerHTML).toBe('<b>Panel two</b>')
  // The app has the last word.
  props.value = { items: tabs, modelValue: 1 }
  await nextTick()
  await nextTick()
  find('[role=tab]:nth-child(2)').click()
  await nextTick()
  expect(change.mock.lastCall).toEqual([2])
  expect(find('[role=tabpanel]').textContent).toBe('Panel one')
})

it('avatar: initials when the picture fails, and a new picture starts again', async () => {
  const onError = vi.fn()
  const src = ref('/a.png')
  await render(() => h(Avatar, { src: src.value, name: 'Ali Valiyev', imageProps: { onError } }))
  find('img').dispatchEvent(new Event('error'))
  await nextTick()
  expect(onError).toHaveBeenCalledOnce()
  expect(find('[role=img]').textContent).toBe('AV')
  src.value = '/b.png'
  await nextTick()
  expect(find('[role=img]')).toBeNull()
  find('img').dispatchEvent(new Event('load'))
  await nextTick()
  expect(find('img').dataset.state).toBe('loaded')
})

it('pagination: a name that the app gives wins over the default', async () => {
  const name = shallowRef<string | undefined>('Search results')
  await render(() => h(Pagination, { pageCount: 3, 'aria-label': name.value }))
  expect(find('nav').getAttribute('aria-label')).toBe('Search results')
  name.value = undefined
  await nextTick()
  expect(find('nav').getAttribute('aria-label')).toBe('Pagination')
})

it('pagination: follows the app, and keeps its page when there are fewer', async () => {
  const change = vi.fn()
  const props = shallowRef<{ pageCount: number; page?: number }>({ pageCount: 9 })
  await render(() => h(Pagination, { defaultPage: 9, ...props.value, 'onUpdate:page': change }))
  const current = () => find('[aria-current]').textContent
  expect(current()).toBe('9')
  props.value = { pageCount: 4 }
  await nextTick()
  expect(current()).toBe('4')
  find('[aria-label="Previous page"]').click()
  await nextTick()
  expect(current()).toBe('3')
  props.value = { pageCount: 4, page: 1 }
  await nextTick()
  find('[aria-label="Next page"]').click()
  await nextTick()
  expect(current()).toBe('1')
  expect(change.mock.calls).toEqual([[3], [2]])
})

it('progress: a name of its own wins, and the value is said', async () => {
  await render(() => [
    h(Progress, { label: 'Upload', value: 3, max: 4, valueText: '{value} of {max}' }),
    h(Progress, { 'aria-label': 'Loading', label: 'Shown' }),
  ])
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

// Before the tests of server rendering: a setup that throws there leaves Vue unable to mount
// a portal in this process.
it('select: a virtual list draws part of its items, each with its place among all', async () => {
  stubResizeObserver()
  const items = Array.from({ length: 1000 }, (_, at) => ({
    value: at + 1,
    label: `Item ${at + 1}`,
  }))
  await render(() => h(Select, { label: 'Many', items, virtual: true }))
  find('[role="combobox"]').click()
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

it('breadcrumbs: an address that runs code is no link, also with a router', async () => {
  await render(() =>
    h(Breadcrumbs, {
      items: [{ label: 'Bad', href: 'javascript:alert(1)' }, { label: 'Now' }],
      linkAs: Link,
    }),
  )
  expect(document.querySelector('a')).toBeNull()
  expect(find('span[data-shapeon~="breadcrumbs-link"]').textContent).toBe('Bad')
})

it('breadcrumbs: the last step is the page, and a step without an address is text', async () => {
  await render(() =>
    h(
      Breadcrumbs,
      {
        items: [{ label: 'Home', href: '/' }, { label: 'Shop' }, { label: 'Phone', href: '/p' }],
        linkAs: Link,
      },
      { separator: () => '›' },
    ),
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
})

it('breadcrumbs: a name of its own, no address, and no steps', async () => {
  await render(() => [
    h(Breadcrumbs, {
      'aria-label': 'Path',
      items: [
        { label: 'Home', href: '' },
        { label: 'Data', href: null },
      ],
      separator: null,
      // Data from a server does not follow the types.
    } as never),
    h(Breadcrumbs, { items: [] }),
  ])
  expect(find('nav').getAttribute('aria-label')).toBe('Path')
  expect(document.querySelectorAll('nav')).toHaveLength(1)
  expect(find('nav').innerHTML).not.toContain('<a')
  expect(find('[data-shapeon~="breadcrumbs-separator"]').textContent).toBe('')
})

it('checkbox group: a field names the group, and each box keeps its own id', async () => {
  const change = vi.fn()
  await render(() =>
    h('form', [
      h(Field, { label: 'Days', description: 'Any' }, () =>
        h(CheckboxGroup, { items, name: 'days', defaultValue: [2], 'onUpdate:modelValue': change }),
      ),
      h(CheckboxGroup, { items, 'aria-label': 'Off', disabled: true }),
    ]),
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
  boxes[0]?.click()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith([1, 2], { items })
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
  const change = vi.fn()
  await render(() =>
    h('form', [
      h(CheckboxGroup, {
        items,
        name: 'days',
        modelValue: [1],
        defaultValue: [2],
        'onUpdate:modelValue': change,
      }),
    ]),
  )
  const boxes = [...document.querySelectorAll('input')]
  boxes[1]?.click()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith([1, 2], expect.anything())
  // The app kept [1].
  boxes[0]?.click()
  await nextTick()
  expect(change).toHaveBeenLastCalledWith([], expect.anything())
  change.mockClear()
  ;(find('form') as HTMLFormElement).reset()
  await new Promise((done) => setTimeout(done))
  expect(change.mock.calls).toEqual([[[2], { items: [items[1]] }]])
  // The app kept [1], and so does the form.
  expect(new FormData(find('form') as HTMLFormElement).getAll('days')).toEqual(['1'])
})

const thumbs = () => [...document.querySelectorAll<HTMLElement>('[role=slider]')]
const key = async (element: HTMLElement | undefined, name: string) => {
  element?.focus()
  element?.dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }))
  await nextTick()
  await nextTick()
}

it('slider: on the server, named by its field, each thumb of a range with its own name', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(Field, { label: 'Price' }, () => h(Slider, { defaultValue: [100, 400], max: 500 })),
    }),
  )
  expect(html.match(/role="slider"/g)).toHaveLength(2)
  expect(html).toContain('aria-valuenow="400"')
  expect(html).toContain('aria-label="Maximum"')
  expect(warn).not.toHaveBeenCalled()
})

it('slider: v-model, keys, a number stays a number and a list a list', async () => {
  const one = vi.fn()
  const two = vi.fn()
  const end = vi.fn()
  await render(() => [
    h(Slider, { 'aria-label': 'Volume', modelValue: 5, max: 10, 'onUpdate:modelValue': one }),
    h(Slider, {
      'aria-label': 'Price',
      defaultValue: [2, 8],
      max: 10,
      'onUpdate:modelValue': two,
      onValueChangeEnd: end,
    }),
  ])
  const [volume, from, to] = thumbs()
  await key(volume, 'ArrowRight')
  expect(one.mock.lastCall).toEqual([6])
  // The app has the last word.
  expect(volume?.getAttribute('aria-valuenow')).toBe('5')
  await key(to, 'ArrowLeft')
  expect(two.mock.lastCall).toEqual([[2, 7]])
  expect(from?.getAttribute('aria-label')).toBe('Price, Minimum')
  expect(warn).not.toHaveBeenCalled()
})

it('slider: numbers in the language of the texts, and the form gets each thumb', async () => {
  await render(() =>
    h(ShapeonProvider, { texts: uz }, () =>
      h('form', { 'aria-label': 'Filter' }, [
        h(Slider, {
          'aria-label': 'Narx',
          name: 'price',
          defaultValue: [1000, 250000],
          max: 500000,
          step: 1000,
          formatOptions: { style: 'currency', currency: 'UZS', maximumFractionDigits: 0 },
          showValue: true,
          marks: [0, 500000],
        }),
      ]),
    ),
  )
  const [from] = thumbs()
  expect(from?.getAttribute('aria-valuetext')).toBe('1\u00a0000\u00a0so‘m')
  expect(from?.getAttribute('aria-label')).toBe('Narx, Eng kami')
  expect(find('[data-shapeon~="slider-value-text"]').textContent).toBe(
    '1\u00a0000\u00a0so‘m – 250\u00a0000\u00a0so‘m',
  )
  expect(new FormData(find('form') as HTMLFormElement).getAll('price')).toEqual(['1000', '250000'])
})

it('number input: the form gets the plain number, and a refused change is undone', async () => {
  const change = vi.fn()
  const usd = { style: 'currency', currency: 'USD' } as const
  const tree = () =>
    h('form', [
      h(Field, { label: 'Price', description: 'Any' }, () =>
        h(NumberInput, { name: 'price', defaultValue: 1234.5, formatOptions: usd }),
      ),
      h(NumberInput, {
        'aria-label': 'Zero',
        name: 'zero',
        modelValue: 0,
        'onUpdate:modelValue': change,
      }),
      // Data from a server does not follow the types.
      h(NumberInput, { 'aria-label': 'Text', name: 'text', modelValue: '5' as never }),
    ])
  expect(await renderToString(createSSRApp(tree))).toContain('value="$1,234.50"')
  await render(tree)
  const [price, zero, text] = document.querySelectorAll<HTMLInputElement>('[role="spinbutton"]')
  expect(price?.value).toBe('$1,234.50')
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(price?.id)
  expect(price?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  expect([zero?.value, text?.value, zero?.getAttribute('aria-label')]).toEqual(['0', '5', 'Zero'])
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([
    ['price', '1234.5'],
    ['zero', '0'],
    ['text', '5'],
  ])
  zero?.focus()
  if (zero) zero.value = '7'
  zero?.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith(7))
  // The app kept 0.
  await vi.waitFor(() => expect(zero?.value).toBe('0'))
})

it('number input: after a refusal, the number from the app is written anew', async () => {
  const change = vi.fn()
  const given = ref(3)
  await render(() =>
    h(NumberInput, { 'aria-label': 'N', modelValue: given.value, 'onUpdate:modelValue': change }),
  )
  const input = find('input[role="spinbutton"]') as HTMLInputElement
  input.focus()
  input.value = '7.'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith(7))
  await vi.waitFor(() => expect(input.value).toBe('3'))
  given.value = 7
  await vi.waitFor(() => expect(input.value).toBe('7'))
})

it('number input: a reset goes back to the first value, also to null', async () => {
  const given = ref<number | null>(null)
  await render(() =>
    h('form', [
      h(NumberInput, {
        'aria-label': 'K',
        name: 'k',
        modelValue: given.value,
        'onUpdate:modelValue': (value: number | null) => {
          given.value = value
        },
      }),
    ]),
  )
  const input = find('input[role="spinbutton"]') as HTMLInputElement
  const sent = () => new FormData(find('form') as HTMLFormElement).get('k')
  input.focus()
  input.value = '5'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(sent()).toBe('5'))
  ;(find('form') as HTMLFormElement).reset()
  await vi.waitFor(() => expect([input.value, sent()]).toEqual(['', '']))
})

it('mask input: the form gets what was typed, and a refused change is undone', async () => {
  const change = vi.fn()
  const tree = () =>
    h('form', [
      h(Field, { label: 'Phone', description: 'Any' }, () =>
        h(MaskInput, { mask: '+998 (##) ###-##-##', name: 'phone', defaultValue: '+998901234567' }),
      ),
      h(MaskInput, {
        'aria-label': 'Kept',
        mask: '##-##',
        name: 'kept',
        modelValue: '12',
        'onUpdate:modelValue': change,
      }),
    ])
  expect(await renderToString(createSSRApp(tree))).toContain('value="+998 (90) 123-45-67"')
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
  kept?.focus()
  if (kept) kept.value = '12-3'
  kept?.dispatchEvent(new Event('input', { bubbles: true }))
  expect(change).toHaveBeenCalledWith('123', { text: '12-3', complete: false })
  // The app kept 12.
  await vi.waitFor(() => expect(kept?.value).toBe('12'))
})

it('pin input: boxes on the server, the code in the form, and a refused change is undone', async () => {
  const change = vi.fn()
  const tree = () =>
    h('form', [
      h(Field, { label: 'Code', description: 'Any' }, () =>
        h(PinInput, { name: 'code', defaultValue: '12' }),
      ),
      h(PinInput, {
        label: 'Kept',
        name: 'kept',
        count: 2,
        modelValue: '1',
        'onUpdate:modelValue': change,
      }),
    ])
  const html = await renderToString(createSSRApp(tree))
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
  second.focus()
  second.value = '2'
  second.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith('12', { complete: true }))
  // The app kept 1.
  await vi.waitFor(() => expect(second.value).toBe(''))
})

it('pin input: autoSubmit sends a typed code, not one that a reset puts back; a new count counts', async () => {
  const submit = vi.fn((event: Event) => event.preventDefault())
  const count = ref(2)
  await render(() =>
    h('form', { onSubmit: submit }, [
      h(PinInput, {
        label: 'A',
        name: 'a',
        count: count.value,
        autoSubmit: true,
        defaultValue: '12',
      }),
    ]),
  )
  const box = document.querySelectorAll<HTMLInputElement>(
    '[data-part="input"]',
  )[1] as HTMLInputElement
  box.focus()
  box.value = '3'
  box.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect(submit).toHaveBeenCalledTimes(1))
  ;(find('form') as HTMLFormElement).reset()
  await new Promise((done) => setTimeout(done, 20))
  expect(box.value).toBe('2')
  expect(submit).toHaveBeenCalledTimes(1)
  count.value = 3
  await vi.waitFor(() =>
    expect(
      [...document.querySelectorAll('[data-part="input"]')].map((one) =>
        one.getAttribute('aria-label'),
      ),
    ).toEqual(['1 of 3', '2 of 3', '3 of 3']),
  )
})

// The last one: after an error on the server Vue runs no `onMounted` in the same process.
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

/** Opens the list of a combobox and clicks one of its options. */
async function pick(input: HTMLInputElement | undefined, label: string) {
  input?.focus()
  input?.click()
  const option = await vi.waitFor(() => {
    const list = document.getElementById(input?.getAttribute('aria-controls') ?? '')
    const found = [...(list?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])].find(
      (el) => el.textContent === label,
    )
    if (!found) throw new Error(`no option ${label}`)
    return found
  })
  option.click()
  // The engine gives focus back to the input a frame later.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
}

it('combobox: the label on the server, the value in the form, and a field names it', async () => {
  stubResizeObserver()
  const tree = () =>
    h('form', [
      h(Field, { label: 'Town', description: 'Any' }, () =>
        h(Combobox, { name: 'town', items, defaultValue: 2 }),
      ),
      h(Combobox, { label: 'Plain', items }),
    ])
  const html = await renderToString(createSSRApp(tree))
  expect(html).toContain('value="Two"')
  expect(html).toMatch(/type="hidden" name="town" value="2"/)
  await render(tree)
  const [town, plain] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  expect(find('[data-shapeon~="field-label"]').getAttribute('for')).toBe(town?.id)
  expect(town?.getAttribute('aria-describedby')).toBe(
    find('[data-shapeon~="field-description"]').id,
  )
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([['town', '2']])
  plain?.focus()
  if (plain) plain.value = 'on'
  plain?.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() =>
    expect([...document.querySelectorAll('[role="option"]')].map((el) => el.textContent)).toEqual([
      'One',
    ]),
  )
  town?.focus()
  if (town) town.value = ''
  town?.dispatchEvent(new Event('input', { bubbles: true }))
  await vi.waitFor(() => expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([]))
  expect(warn).not.toHaveBeenCalled()
})

it('combobox: a refused change keeps the label, and a reset goes back to the first value', async () => {
  stubResizeObserver()
  const change = vi.fn()
  await render(() =>
    h('form', [
      h(Combobox, {
        label: 'Kept',
        name: 'kept',
        items,
        modelValue: 1,
        'onUpdate:modelValue': change,
      }),
      h(Combobox, { label: 'Own', name: 'own', items }),
    ]),
  )
  const [kept, own] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  await pick(kept, 'Two')
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith(2, { item: items[1] }))
  await vi.waitFor(() => expect(kept?.value).toBe('One'))
  await pick(own, 'Two')
  await vi.waitFor(() => expect(own?.value).toBe('Two'))
  const sent = () => [...new FormData(find('form') as HTMLFormElement)]
  expect(sent()).toEqual([
    ['kept', '1'],
    ['own', '2'],
  ])
  ;(find('form') as HTMLFormElement).reset()
  await vi.waitFor(() => expect([own?.value, sent()]).toEqual(['', [['kept', '1']]]))
  expect(warn).not.toHaveBeenCalled()
})

it('combobox: no clear button for a value whose item is not known yet, nor where it cannot change', async () => {
  stubResizeObserver()
  await render(() =>
    h('div', [
      h(Combobox, { label: 'Known', items, modelValue: 1, clearable: true }),
      h(Combobox, { label: 'Unknown', items, modelValue: 9, clearable: true }),
      h(Combobox, { label: 'Read only', items, modelValue: 1, readonly: true, clearable: true }),
      h(Combobox, { label: 'Disabled', items, modelValue: 1, disabled: true, clearable: true }),
    ]),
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
  await render(() =>
    h('div', [
      h(Combobox, {
        label: 'Kept',
        items,
        modelValue: 1,
        'onUpdate:modelValue': one,
        clearable: true,
      }),
      h(Combobox, {
        label: 'Many',
        items,
        multiple: true,
        modelValue: [1, 2],
        'onUpdate:modelValue': many,
        clearable: true,
      }),
    ]),
  )
  const [kept] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  const [clearOne, clearMany] = document.querySelectorAll<HTMLButtonElement>(
    '[data-shapeon~="combobox-clear-trigger"]',
  )
  clearOne?.click()
  await vi.waitFor(() => expect(one).toHaveBeenCalledWith(null, { item: null }))
  // Two frames: the engine writes the text of the input a frame after a change.
  await new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))
  await nextTick()
  expect(kept?.value).toBe('One')
  expect(clearOne?.hidden).toBe(false)
  clearMany?.click()
  await vi.waitFor(() => expect(many).toHaveBeenCalledWith([], { items: [] }))
})

it('multi-select: every value in the form, in the order of the items; refused, reset, required', async () => {
  stubResizeObserver()
  // jsdom cannot scroll; the engine scrolls the highlighted option into view.
  Element.prototype.scrollTo ??= () => {}
  const three = [...items, { value: 3, label: 'Three' }]
  const change = vi.fn()
  const tree = () =>
    h('form', [
      h(MultiSelect, { label: 'Own', name: 'own', items: three, defaultValue: [3, 1] }),
      h(MultiSelect, {
        label: 'Kept',
        name: 'kept',
        items: three,
        modelValue: [2],
        'onUpdate:modelValue': change,
      }),
      h(MultiSelect, { label: 'Needed', items: three, required: true }),
    ])
  // On the server: the labels in the order of the items.
  expect(await renderToString(createSSRApp(tree))).toContain('One, Three')
  await render(tree)
  const form = find('form') as HTMLFormElement
  const sent = () => [...new FormData(form)]
  expect(sent()).toEqual([
    ['own', '1'],
    ['own', '3'],
    ['kept', '2'],
  ])
  const [own, kept, needed] = document.querySelectorAll<HTMLInputElement>('[role="combobox"]')
  // The list stays open after a pick: closed by its trigger, as a second click does.
  const choose = async (trigger: HTMLInputElement | undefined, label: string) => {
    await pick(trigger, label)
    expect(trigger?.getAttribute('aria-expanded')).toBe('true')
    trigger?.click()
    await vi.waitFor(() => expect(trigger?.getAttribute('aria-expanded')).toBe('false'))
  }
  // Numbers stay numbers, in the order of the items.
  await choose(own, 'Two')
  await vi.waitFor(() => expect(own?.textContent).toBe('One, Two, Three'))
  // The app refuses: the values stay.
  await choose(kept, 'One')
  await vi.waitFor(() =>
    expect(change).toHaveBeenCalledWith([1, 2], { items: [three[0], three[1]] }),
  )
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
  await choose(needed, 'Three')
  await vi.waitFor(() => expect(native.checkValidity()).toBe(true))
  form.reset()
  await vi.waitFor(() => expect(own?.textContent).toBe('One, Three'))
  expect(warn).not.toHaveBeenCalled()
})

it('date picker: in the format of the app', async () => {
  await render(() =>
    h('form', [
      h(DatePicker, {
        label: 'Day',
        name: 'day',
        format: 'dd | mm | yyyy',
        defaultValue: '2026-12-18',
      }),
    ]),
  )
  const input = find('[data-shapeon~="date-picker-input"]') as HTMLInputElement
  expect([input.value, input.placeholder]).toEqual(['18 | 12 | 2026', 'dd | mm | yyyy'])
  expect([...new FormData(find('form') as HTMLFormElement)]).toEqual([['day', '2026-12-18']])
})

it('date picker: text on the server, ISO in the form, a refused day goes back', async () => {
  stubResizeObserver()
  const change = vi.fn()
  const tree = () =>
    h('form', [
      h(Field, { label: 'Delivery', description: 'Any' }, () =>
        h(DatePicker, { name: 'delivery', defaultValue: '2026-12-18' }),
      ),
      h(DatePicker, {
        label: 'Kept',
        name: 'kept',
        modelValue: '2026-12-15',
        'onUpdate:modelValue': change,
      }),
      h(DateRangePicker, {
        label: 'Stay',
        startName: 'from',
        endName: 'to',
        defaultValue: { start: '2026-12-10', end: '2026-12-03' },
      }),
    ])
  const html = await renderToString(createSSRApp(tree))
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
  kept?.focus()
  if (kept) {
    kept.value = '12/20/2026'
    kept.dispatchEvent(new Event('input', { bubbles: true }))
  }
  kept?.blur()
  await vi.waitFor(() => expect(change).toHaveBeenCalledWith('2026-12-20'))
  await vi.waitFor(() => expect(kept?.value).toBe('12/15/2026'))
  expect(warn).not.toHaveBeenCalled()
})

it('file upload: on the server, and in a field', async () => {
  const tree = () =>
    h('form', [
      h(Field, { label: 'Photo', description: 'Any' }, () =>
        h(FileUpload, { name: 'photo', accept: 'image/*' }),
      ),
      h(FileUpload, {
        label: 'Docs',
        name: 'docs',
        maxFiles: 2,
        accept: ['.pdf', '.txt'],
        form: 'other',
      }),
    ])
  const html = await renderToString(createSSRApp(tree))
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
  expect([docs?.accept, docs?.multiple, docs?.getAttribute('form')]).toEqual([
    '.pdf,.txt',
    true,
    'other',
  ])
  expect(warn).not.toHaveBeenCalled()
})

it('texts: a provider gives its words and language; an inner one and a prop win', async () => {
  stubResizeObserver()
  const tree = () =>
    h(ShapeonProvider, { texts: uz }, () => [
      h(DatePicker, { label: 'Sana', name: 'day', defaultValue: '2026-12-18' }),
      h(FileUpload, { label: 'Hujjat', name: 'doc' }),
      h(ShapeonProvider, { texts: { pagination: { next: 'Oldinga' } } }, () =>
        h(Pagination, { pageCount: 3, previousLabel: 'Ortga' }),
      ),
    ])
  // The same words on the server.
  const html = await renderToString(createSSRApp(tree))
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
  expect(warn).not.toHaveBeenCalled()
})

it('combobox: the label stays when results leave its item out, and Escape gives up typing', async () => {
  stubResizeObserver()
  const change = vi.fn()
  const shown = shallowRef(items)
  await render(() =>
    h(Combobox, {
      label: 'Kept',
      items: shown.value,
      filter: false,
      modelValue: 1,
      'onUpdate:modelValue': change,
      open: false,
    }),
  )
  const input = find('[role="combobox"]') as HTMLInputElement
  expect(input.value).toBe('One')
  // Results from a server without the selected item.
  shown.value = items.slice(1)
  await nextTick()
  expect(input.value).toBe('One')
  input.focus()
  input.value = 'Tw'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(input.value).toBe('Tw')
  // The list is closed: the engine says nothing about Escape there.
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }))
  await vi.waitFor(() => expect(input.value).toBe('One'))
  expect(change).not.toHaveBeenCalled()
  expect(warn).not.toHaveBeenCalled()
})

it('combobox: Enter right after results from a server came picks the first, before the engine highlights it', async () => {
  stubResizeObserver()
  const settle = () => new Promise((done) => setTimeout(done, 50))
  const highlighted = () => find('[role=option][data-highlighted]')?.textContent
  /** Types, then results come and Enter goes in the same moment: before the engine's highlight. */
  const enterAsResultsCome = async (results: typeof items, loading: boolean) => {
    const change = vi.fn()
    const shown = shallowRef(items)
    const busy = ref(false)
    // One combobox on the page at a time.
    app?.unmount()
    document.body.innerHTML = ''
    await render(() =>
      h(Combobox, {
        label: 'Found',
        items: shown.value,
        filter: false,
        loading: busy.value,
        'onUpdate:modelValue': change,
      }),
    )
    const input = find('[role="combobox"]') as HTMLInputElement
    input.focus()
    input.value = 'Tw'
    input.dispatchEvent(new Event('input', { bubbles: true }))
    await settle()
    // The engine highlighted the first of the items before the results.
    expect(highlighted()).toBe('One')
    // After the render of the results; the engine highlights a moment later.
    const stop = watch(
      shown,
      () => input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true })),
      { flush: 'post' },
    )
    busy.value = loading
    shown.value = results
    await settle()
    stop()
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

it('combobox with several values: a pick empties the input at once, before the next render', async () => {
  stubResizeObserver()
  const change = vi.fn()
  await render(() =>
    h(Combobox, { label: 'Stops', items, multiple: true, 'onUpdate:modelValue': change }),
  )
  const input = find('[role="combobox"]') as HTMLInputElement
  input.focus()
  input.value = 'Tw'
  input.dispatchEvent(new Event('input', { bubbles: true }))
  await new Promise((done) => setTimeout(done, 50))
  expect(find('[role=option][data-highlighted]')?.textContent).toBe('Two')
  // A key typed right after the pick goes into an empty input, not after the old text.
  input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
  expect(input.value).toBe('')
  await new Promise((done) => setTimeout(done, 50))
  expect(change).toHaveBeenCalledWith([2], expect.anything())
  expect(input.value).toBe('')
})

it('works on the state of its hook, from outside', async () => {
  let api: ReturnType<typeof useNumberInput> | undefined
  const Outside = defineComponent(() => {
    const count = useNumberInput({ name: 'count', defaultValue: 1 })
    api = count
    return () => [
      h(NumberInput, { api: count, label: 'Count' }),
      h('output', String(count.value.value)),
    ]
  })
  await render(() => h(Outside))
  api?.value.setValue(5)
  await nextTick()
  expect(find('output').textContent).toBe('5')
  expect((find('input[name="count"]') as HTMLInputElement).value).toBe('5')
  expect(warn).not.toHaveBeenCalled()
})

it('says that options next to an api go to its hook, and a hook out of the Field', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const Options = defineComponent(() => {
    const count = useNumberInput({})
    return () => h(NumberInputRoot, { api: count, min: 2 })
  })
  await render(() => h(Options))
  expect(error).toHaveBeenCalledWith(expect.stringContaining('min go to its hook'))
  error.mockClear()
  const Outer = defineComponent(() => {
    const count = useNumberInput({})
    return () => h(Field, { label: 'Count' }, () => h(NumberInput, { api: count }))
  })
  await render(() => h(Outer))
  expect(error).toHaveBeenCalledWith(expect.stringContaining('another Field than its hook'))
  error.mockClear()
  const Inner = defineComponent(() => {
    const count = useNumberInput({})
    return () => h(NumberInput, { api: count })
  })
  await render(() => h(Field, { label: 'Count' }, () => h(Inner)))
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
})

it('takes the api of its hook in every component with state, saying nothing', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  const All = defineComponent(() => {
    const apis = {
      checkbox: useCheckbox({}),
      group: useCheckboxGroup({ items }),
      combobox: useCombobox({ items }),
      day: useDatePicker({ name: 'day' }),
      stay: useDateRangePicker({ startName: 'from' }),
      dialog: useDialog({}),
      popover: usePopover({}),
      drawer: useDrawer({}),
      password: usePasswordInput({}),
      steps: useSteps({ count: 2 }),
      files: useFileUpload({ name: 'files', maxFiles: 3 }),
      mask: useMaskInput({ mask: '##-##' }),
      menu: useMenu({}),
      many: useMultiSelect({ items }),
      number: useNumberInput({}),
      pages: usePagination({ pageCount: 5 }),
      pin: usePinInput({ count: 6 }),
      radio: useRadioGroup({ items }),
      one: useSelect({ items }),
      toggle: useSwitch({}),
      tabs: useTabs({ defaultValue: 1 }),
      tip: useTooltip({}),
    }
    return () => [
      h(Checkbox, { api: apis.checkbox }, () => 'Box'),
      h(CheckboxGroup, { api: apis.group, label: 'Group' }),
      h(Combobox, { api: apis.combobox, label: 'Search' }),
      h(DatePicker, { api: apis.day, label: 'Day' }),
      h(DateRangePicker, { api: apis.stay, label: 'Stay' }),
      h(Dialog, { api: apis.dialog, title: 'Dialog' }),
      h(Popover, { api: apis.popover, title: 'Popover' }),
      h(Drawer, { api: apis.drawer, title: 'Drawer' }),
      h(PasswordInput, { api: apis.password, 'aria-label': 'Password' }),
      h(Steps, { api: apis.steps, items: [{ label: 'One' }, { label: 'Two' }] }),
      h(FileUpload, { api: apis.files, label: 'Files' }),
      h(MaskInput, { api: apis.mask, 'aria-label': 'Code' }),
      h(Menu, { api: apis.menu, items }, () => 'Menu'),
      h(MultiSelect, { api: apis.many, label: 'Many' }),
      h(NumberInput, { api: apis.number, label: 'Number' }),
      h(Pagination, { api: apis.pages }),
      h(PinInput, { api: apis.pin, label: 'Pin' }),
      h(RadioGroup, { api: apis.radio, label: 'Radio' }),
      h(Select, { api: apis.one, label: 'One' }),
      h(Switch, { api: apis.toggle }, () => 'Switch'),
      h(Tabs, { api: apis.tabs, items: tabs }),
      h(Tooltip, { api: apis.tip, content: 'Hint' }, () => 'Hover'),
    ]
  })
  await render(() => h(All))
  expect(error).not.toHaveBeenCalled()
  expect(warn).not.toHaveBeenCalled()
  // The lists come from the hooks.
  expect(document.querySelectorAll('[data-shapeon~="radio-group-item"]')).toHaveLength(2)
  expect(document.querySelectorAll('[data-shapeon~="checkbox-group-root"] input')).toHaveLength(2)
  // So do the options that the simple forms draw from.
  expect(document.querySelectorAll('[data-shapeon~="pin-input-input"]')).toHaveLength(6)
  expect(find('[data-shapeon~="file-upload-trigger"]').textContent).toBe('Choose files')
  error.mockRestore()
})

it('works a date picker through the same names', async () => {
  const error = vi.spyOn(console, 'error').mockImplementation(() => {})
  let day: ReturnType<typeof useDatePicker> | undefined
  let multi: ReturnType<typeof useMultiSelect> | undefined
  const Named = defineComponent(() => {
    const picked = useDatePicker({ name: 'day', defaultValue: '2026-12-18', max: '2026-12-31' })
    const chosen = useMultiSelect({ items })
    day = picked
    multi = chosen
    return () => [h(DatePicker, { api: picked, label: 'Day' }), h(MultiSelect, { api: chosen })]
  })
  await render(() => h(Named))
  const picker = () => (day as NonNullable<typeof day>).value
  expect(picker().value).toBe('2026-12-18')
  expect([picker().canGoPrev, picker().canGoNext]).toEqual([true, false])
  picker().goToPrev()
  await vi.waitFor(() => expect(picker().calendar().title).toBe('November 2026'))
  picker().setValue('2026-12-20')
  await nextTick()
  expect(picker().value).toBe('2026-12-20')
  picker().clear()
  await nextTick()
  expect(picker().value).toBe(null)
  expect(error).not.toHaveBeenCalled()
  const list = () => (multi as NonNullable<typeof multi>).value
  list().setValue([1, 2])
  await nextTick()
  list().remove(1)
  await nextTick()
  expect(list().value).toEqual([2])
  expect(error).not.toHaveBeenCalled()
  error.mockRestore()
})

it('takes the signs of the simple forms, and lets your style win over its own', async () => {
  const shop = createToaster()
  await render(() => [
    h(NumberInput, { label: 'Count' }, { increment: () => 'Add', decrement: () => 'Less' }),
    h(
      Pagination,
      { pageCount: 20, defaultPage: 10 },
      { previous: () => 'Back', next: () => 'On', ellipsis: () => 'gap' },
    ),
    h(DateRangePicker, { label: 'Stay' }, { separator: () => 'to' }),
    h(Toaster, { toaster: shop }, { close: () => 'Shut' }),
    h(Checkbox, { style: 'position: absolute; color: red' }, () => 'Box'),
  ])
  shop.show({ title: 'Saved' })
  await nextTick()
  await nextTick()
  const text = (selector: string) => find(selector).textContent
  expect(text('[data-shapeon~="number-input-increment-trigger"]')).toBe('Add')
  expect(text('[data-shapeon~="number-input-decrement-trigger"]')).toBe('Less')
  expect(text('[data-shapeon~="pagination-previous"]')).toBe('Back')
  expect(text('[data-shapeon~="pagination-next"]')).toBe('On')
  expect(text('[data-shapeon~="pagination-ellipsis"]')).toBe('gap')
  expect(text('[data-shapeon~="date-picker-separator"]')).toBe('to')
  await vi.waitFor(() => expect(text('[data-shapeon~="toast-close"]')).toBe('Shut'))
  const box = find('[data-shapeon~="checkbox-root"]')
  expect([box.style.position, box.style.color]).toEqual(['absolute', 'red'])
  expect(warn).not.toHaveBeenCalled()
})

it('keeps the close button for an empty sign', async () => {
  const shop = createToaster()
  await render(() => h(Toaster, { toaster: shop }, { close: () => null }))
  shop.show({ title: 'Saved' })
  await vi.waitFor(() => expect(find('[data-shapeon~="toast-close"]')).not.toBeNull())
  expect(find('[data-shapeon~="toast-close"]').getAttribute('aria-label')).toBe('Close')
})

it('says where a part belongs', async () => {
  await expect(renderToString(createSSRApp({ render: () => h(DialogTrigger) }))).rejects.toThrow(
    '[shapeon] <DialogTrigger> must be inside <DialogRoot>.',
  )
})

const stars = (root: ParentNode = document) => [
  ...root.querySelectorAll<HTMLElement>('[data-shapeon~="rating-group-item"]'),
]
const frame = () => new Promise<void>((done) => requestAnimationFrame(() => done()))
/** A key as the browser sends it: one that can be prevented. */
const pressKey = async (element: HTMLElement | undefined, name: string) => {
  element?.focus()
  element?.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
  )
  await nextTick()
  await frame()
  await nextTick()
}

it('rating: on the server, named by its field, the input checked', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(Field, { label: 'Service' }, () => h(RatingGroup, { name: 'service', defaultValue: 3 })),
    }),
  )
  expect(html.match(/role="radio"/g)).toHaveLength(5)
  const input = html.match(/<input[^>]*>/)?.[0]
  expect(input).toContain('type="radio"')
  expect(input).toContain('value="3"')
  expect(input).toContain('checked')
  expect(warn).not.toHaveBeenCalled()
})

it('rating: v-model and keys, below the first star there is none', async () => {
  const value = ref<number | null>(2)
  await render(() =>
    h(RatingGroup, {
      label: 'Service',
      modelValue: value.value,
      'onUpdate:modelValue': (next: number | null) => {
        value.value = next
      },
    }),
  )
  const [one, two] = stars()
  await pressKey(two, 'ArrowRight')
  expect(value.value).toBe(3)
  expect(document.activeElement?.getAttribute('aria-posinset')).toBe('3')
  await pressKey(document.activeElement as HTMLElement, 'Home')
  await pressKey(document.activeElement as HTMLElement, 'ArrowLeft')
  expect(value.value).toBeNull()
  expect(document.activeElement).toBe(one)
  expect(one?.tabIndex).toBe(0)
  expect(find('[role=radiogroup]').getAttribute('aria-labelledby')).toBe(
    find('[data-shapeon~="rating-group-label"]').id,
  )
  expect(warn).not.toHaveBeenCalled()
})

it('rating: the form gets the rating, nothing for none, asks when required; texts and count', async () => {
  const count = ref(5)
  await render(() =>
    h(ShapeonProvider, { texts: uz }, () =>
      h('form', { 'aria-label': 'Review' }, [
        h(RatingGroup, { 'aria-label': 'Food', name: 'food', defaultValue: 3.5, allowHalf: true }),
        h(RatingGroup, { 'aria-label': 'Service', name: 'service', required: true }),
        h(RatingGroup, {
          'aria-label': 'Average',
          name: 'average',
          required: true,
          readonly: true,
        }),
        h(RatingGroup, { 'aria-label': 'Off', name: 'off', defaultValue: 2, disabled: true }),
        h(RatingGroup, { 'aria-label': 'Less', name: 'less', count: count.value, defaultValue: 5 }),
      ]),
    ),
  )
  const form = find('form') as HTMLFormElement
  expect([...new FormData(form)]).toEqual([
    ['food', '3.5'],
    ['less', '5'],
  ])
  expect(form.checkValidity()).toBe(false)
  expect(find('[name=average]').hasAttribute('required')).toBe(false)
  expect(stars(find('[aria-label="Food"]'))[3]?.getAttribute('aria-label')).toBe('3,5 yulduz')
  count.value = 3
  await nextTick()
  await nextTick()
  expect(stars(find('[aria-label="Less"]'))).toHaveLength(3)
  expect(new FormData(form).get('less')).toBe('3')
  expect(warn).not.toHaveBeenCalled()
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
  buttonsOf(label).find((button) => button.textContent?.trim() === text) as HTMLButtonElement

it('toggle group: on the server, one Tab stop on the pressed button, none on the group', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => [
        h(ToggleGroup, { 'aria-label': 'Alignment', items: alignments, defaultValue: 'center' }),
        h(ToggleGroup, { 'aria-label': 'Format', items, multiple: true, defaultValue: [2] }),
      ],
    }),
  )
  expect(html).toContain('role="radiogroup"')
  expect(html.match(/tabindex="0"/g)).toHaveLength(2)
  expect(html).toContain('aria-pressed="true"')
  expect(html).not.toMatch(/data-shapeon="toggle-group-root"[^>]*tabindex/)
  expect(warn).not.toHaveBeenCalled()
})

it('toggle group: v-model, the arrows move the focus at once, a slot for the content', async () => {
  const value = ref<string | null>('center')
  const many = ref<string[]>(['right'])
  await render(() => [
    h(ToggleGroup as never, {
      'aria-label': 'Alignment',
      items: alignments,
      modelValue: value.value,
      'onUpdate:modelValue': (next: string | null) => {
        value.value = next
      },
    }),
    h(
      ToggleGroup as never,
      {
        'aria-label': 'Format',
        items: alignments,
        multiple: true,
        modelValue: many.value,
        'onUpdate:modelValue': (next: string[]) => {
          many.value = next
        },
      },
      {
        item: ({ item, state }: { item: { label: string }; state: { pressed: boolean } }) =>
          `${item.label}${state.pressed ? ' on' : ''}`,
      },
    ),
  ])
  const center = named('Alignment', 'Center')
  center.focus()
  center.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }),
  )
  expect(document.activeElement).toBe(named('Alignment', 'Right'))
  named('Alignment', 'Right').click()
  await nextTick()
  await nextTick()
  expect(value.value).toBe('right')
  expect(named('Alignment', 'Right').tabIndex).toBe(0)
  named('Format', 'Left').click()
  await nextTick()
  await nextTick()
  expect(many.value).toEqual(['left', 'right'])
  expect(named('Format', 'Left on').getAttribute('aria-pressed')).toBe('true')
  expect(warn).not.toHaveBeenCalled()
})

it('timer: on the server the time from the start, named for screen readers', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => [
        h(Timer, { countdown: true, startMs: 125_000, controls: true }),
        h(ShapeonProvider, { texts: uz }, () => h(Timer, { startMs: 3_661_000 })),
      ],
    }),
  )
  expect(html).toContain('role="timer"')
  expect(html).toContain('aria-label="2 minutes 5 seconds"')
  expect(html).toContain('aria-label="1 soat 1 daqiqa 1 soniya"')
  expect(withoutComments(html)).toMatch(
    />02<\/span><span[^>]*aria-hidden="true"[^>]*>:<\/span><span[^>]*>05</,
  )
  expect(warn).not.toHaveBeenCalled()
})

const fruits = [
  { value: 'apple', label: 'Apple' },
  { value: 'banana', label: 'Banana' },
  { value: 'cherry', label: 'Cherry' },
]
const handleOf = (text: string) => find(`button[aria-label="Move ${text}"]`) as HTMLButtonElement
const orderOf = (selector = '[data-shapeon~="sortable-list-content"]') =>
  [...find(selector).querySelectorAll('li')].map((item) => item.textContent?.trim())
/** A key on a handle, and the list drawn again. */
const keyOn = async (element: HTMLElement, name: string) => {
  element.focus()
  element.dispatchEvent(
    new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
  )
  await nextTick()
  await nextTick()
}

it('sortable list: on the server, a list of items with handles that say how to move them', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => h(SortableList, { label: 'Fruits', items: fruits, name: 'fruits' }),
    }),
  )
  expect(html).toContain('<ul')
  expect(html.match(/<li/g)).toHaveLength(3)
  expect(html).toContain('aria-label="Move Apple"')
  expect(html).toMatch(/aria-describedby="[^"]+-instructions"/)
  expect(html).toContain('role="status"')
  expect(html.match(/type="hidden"/g)).toHaveLength(3)
  expect(warn).not.toHaveBeenCalled()
})

it('sortable list: v-model, moved with the keys, said aloud, sent in order, put back by a reset', async () => {
  const order = ref<string[]>(['cherry'])
  const change = vi.fn()
  await render(() =>
    h('form', { 'data-testid': 'form' }, [
      h(SortableList as never, {
        label: 'Fruits',
        items: fruits,
        name: 'fruits',
        modelValue: order.value,
        'onUpdate:modelValue': (next: string[], details: unknown) => {
          change(next, details)
          order.value = next
        },
      }),
    ]),
  )
  await nextTick()
  expect(orderOf()).toEqual(['Cherry', 'Apple', 'Banana'])
  const label = find('[data-shapeon~="sortable-list-label"]')
  expect(find('ul').getAttribute('aria-labelledby')).toBe(label.id)
  const status = () => find('[role="status"]').textContent
  await keyOn(handleOf('Cherry'), ' ')
  expect(status()).toBe('Picked up Cherry. Position 1 of 3.')
  await keyOn(handleOf('Cherry'), 'ArrowDown')
  expect(orderOf()).toEqual(['Apple', 'Cherry', 'Banana'])
  expect(document.activeElement).toBe(handleOf('Cherry'))
  expect(change).not.toHaveBeenCalled()
  await keyOn(handleOf('Cherry'), 'Enter')
  expect(change.mock.lastCall?.[0]).toEqual(['apple', 'cherry', 'banana'])
  expect(change.mock.lastCall?.[1].move).toMatchObject({ value: 'cherry', from: 0, to: 1 })
  expect(status()).toBe('Dropped Cherry at position 2 of 3.')
  const form = find('[data-testid="form"]') as HTMLFormElement
  expect(new FormData(form).getAll('fruits')).toEqual(['apple', 'cherry', 'banana'])
  form.reset()
  await new Promise((done) => setTimeout(done))
  await nextTick()
  expect(orderOf()).toEqual(['Cherry', 'Apple', 'Banana'])
  expect(change.mock.lastCall?.[1].move).toBeNull()
  expect(warn).not.toHaveBeenCalled()
})

it('sortable list: Escape puts it back, a disabled item, and a slot for the content', async () => {
  await render(() =>
    h(
      SortableList as never,
      {
        label: 'Fruits',
        items: fruits.map((item) => ({ ...item, disabled: item.value === 'banana' })),
      },
      { item: ({ item }: { item: { label: string } }) => `${item.label}!` },
    ),
  )
  expect(orderOf()).toEqual(['Apple!', 'Banana!', 'Cherry!'])
  await keyOn(handleOf('Apple'), ' ')
  await keyOn(handleOf('Apple'), 'End')
  expect(orderOf()).toEqual(['Banana!', 'Cherry!', 'Apple!'])
  await keyOn(handleOf('Apple'), 'Escape')
  expect(orderOf()).toEqual(['Apple!', 'Banana!', 'Cherry!'])
  expect(handleOf('Banana').disabled).toBe(true)
})

it('sortable list: the hook, given to the root, and its own order', async () => {
  let own: ReturnType<typeof useSortableList<(typeof fruits)[number]>> | undefined
  const Own = defineComponent({
    setup() {
      own = useSortableList({ items: fruits, defaultValue: ['banana'] })
      return () =>
        h(
          SortableListRoot as never,
          { api: own, 'data-testid': 'own' },
          { default: () => [h(SortableListLabel, null, () => 'Mine'), h(SortableListContent)] },
        )
    },
  })
  await render(() => h(Own))
  await nextTick()
  expect(orderOf('[data-testid="own"] ul')).toEqual(['Banana', 'Apple', 'Cherry'])
  expect(find('[data-testid="own"] ul').getAttribute('aria-labelledby')).toBeTruthy()
  own?.value.setValue(['cherry', 'nowhere', 'cherry'])
  await nextTick()
  expect(own?.value.value).toEqual(['cherry', 'apple', 'banana'])
  expect(orderOf('[data-testid="own"] ul')).toEqual(['Cherry', 'Apple', 'Banana'])
  expect(warn).not.toHaveBeenCalled()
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
    [...column.querySelectorAll('li')].map((card) => card.textContent?.trim()),
  ])

it('kanban: on the server, columns with titles, counts and cards with handles', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => h(Kanban, { label: 'Sprint', columns: stages, cards: tasks }),
    }),
  )
  expect(html.match(/<section/g)).toHaveLength(3)
  expect(html.match(/<li/g)).toHaveLength(3)
  expect(html).toContain('aria-label="Move card Alpha"')
  expect(html).toContain('aria-label="Move column Doing"')
  expect(html).toContain('>1 / 2</span>')
  expect(html).toMatch(/aria-describedby="[^"]+-instructions"/)
  expect(html).toContain('role="status"')
  expect(warn).not.toHaveBeenCalled()
})

it('kanban: v-model, a card moved with the keys to the next column, said aloud and kept', async () => {
  const board = ref([{ column: 'todo', cards: ['b', 'a'] }])
  const change = vi.fn()
  await render(() =>
    h(
      Kanban as never,
      {
        label: 'Sprint',
        columns: stages,
        cards: tasks,
        modelValue: board.value,
        'onUpdate:modelValue': (next: typeof board.value, details: unknown) => {
          change(next, details)
          board.value = next
        },
      },
      { card: ({ card }: { card: { label: string } }) => `${card.label}!` },
    ),
  )
  await nextTick()
  expect(boardOf()).toEqual([
    ['To do', ['Bravo!', 'Alpha!']],
    ['Doing', ['Charlie!']],
    ['Done', []],
  ])
  const status = () => find('[role="status"]').textContent
  await keyOn(cardHandle('Alpha'), ' ')
  expect(status()).toBe('Picked up Alpha. To do, position 2 of 2.')
  await keyOn(cardHandle('Alpha'), 'ArrowRight')
  expect(boardOf()[1]).toEqual(['Doing', ['Charlie!', 'Alpha!']])
  expect(document.activeElement).toBe(cardHandle('Alpha'))
  expect(change).not.toHaveBeenCalled()
  await keyOn(cardHandle('Alpha'), 'Enter')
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
  expect(warn).not.toHaveBeenCalled()
})

it('kanban: @add, a card added under a column, and a full column takes none', async () => {
  const cards = ref([...tasks])
  const add = vi.fn((card: { text: string; column: string }) => {
    cards.value = [
      ...cards.value,
      { value: `new-${cards.value.length}`, label: card.text, column: card.column },
    ]
  })
  await render(() =>
    h(Kanban as never, { label: 'Sprint', columns: stages, cards: cards.value, onAdd: add }),
  )
  await nextTick()
  const trigger = (column: string) =>
    find(`button[aria-label^="Add a card to ${column}"]`) as HTMLButtonElement
  const field = () => find('[data-shapeon~="kanban-add-input"]') as HTMLInputElement
  const status = () => find('[role="status"]').textContent
  const send = async (text: string) => {
    field().value = text
    ;(field().form as HTMLFormElement).requestSubmit()
    await nextTick()
    await nextTick()
  }
  const click = async (button: HTMLButtonElement) => {
    button.click()
    await nextTick()
    await nextTick()
  }
  expect(trigger('To do').textContent).toBe('Add a card')
  await click(trigger('To do'))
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
  await keyOn(field(), 'Escape')
  expect(find('[data-shapeon~="kanban-add-form"]')).toBeNull()
  expect(document.activeElement).toBe(trigger('To do'))
  // Doing has room for one more card: then it is full, and says so.
  await click(trigger('Doing'))
  await send('Foxtrot')
  expect(boardOf()[1]).toEqual(['Doing', ['Charlie', 'Foxtrot']])
  await keyOn(field(), 'Escape')
  expect(trigger('Doing').getAttribute('aria-label')).toBe(
    'Add a card to Doing: the column is full',
  )
  expect(trigger('Doing').getAttribute('aria-disabled')).toBe('true')
  await click(trigger('Doing'))
  expect(find('[data-shapeon~="kanban-add-form"]')).toBeNull()
  expect(status()).toBe('Doing is full: it takes no more cards.')
})

it('kanban: multiple, v-model:selected, cards picked with Shift and Space move together', async () => {
  const selected = ref<string[]>([])
  const change = vi.fn()
  await render(() =>
    h(Kanban as never, {
      label: 'Sprint',
      columns: stages,
      cards: tasks,
      multiple: true,
      selected: selected.value,
      'onUpdate:selected': (next: string[]) => {
        selected.value = next
      },
      'onUpdate:modelValue': change,
    }),
  )
  await nextTick()
  const handle = (text: string) =>
    find(`button[aria-label^="Move card ${text}"]`) as HTMLButtonElement
  const status = () => find('[role="status"]').textContent
  const shiftSpace = async (element: HTMLElement) => {
    element.focus()
    element.dispatchEvent(
      new KeyboardEvent('keydown', { key: ' ', shiftKey: true, bubbles: true, cancelable: true }),
    )
    await nextTick()
    await nextTick()
  }
  await shiftSpace(handle('Alpha'))
  await shiftSpace(handle('Bravo'))
  expect(selected.value).toEqual(['a', 'b'])
  expect(handle('Alpha').getAttribute('aria-label')).toBe('Move card Alpha, selected')
  expect(find('[data-value="b"]').hasAttribute('data-selected')).toBe(true)
  expect(status()).toBe('Bravo selected. 2 cards selected.')
  await keyOn(handle('Bravo'), ' ')
  expect(status()).toBe('Picked up 2 cards. To do, positions 1 to 2 of 2.')
  // Doing has room for one more card only: the two go on to Done.
  await keyOn(handle('Bravo'), 'ArrowRight')
  expect(boardOf()).toEqual([
    ['To do', []],
    ['Doing', ['Charlie']],
    ['Done', ['Alpha', 'Bravo']],
  ])
  expect(document.activeElement).toBe(handle('Bravo'))
  await keyOn(handle('Bravo'), 'Enter')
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
  await keyOn(handle('Alpha'), 'Escape')
  expect(selected.value).toEqual([])
  expect(status()).toBe('No card selected.')
  expect(warn).not.toHaveBeenCalled()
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
      [...cell.querySelectorAll('li')].map((card) => card.textContent?.trim()),
    ),
  ])

it('kanban: lanes on the server, and a card moved on to the next lane with the keys', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => h(Kanban, { label: 'Team', columns: stages, cards: laneTasks, lanes: teams }),
    }),
  )
  expect(html.match(/data-shapeon="kanban-lane"/g)).toHaveLength(2)
  expect(html.match(/data-shapeon="kanban-cell"/g)).toHaveLength(6)
  expect(html.match(/<section/g)).toHaveLength(3)
  expect(html).toContain('aria-label="Cards in lane API"')
  // An empty list of lanes is a board without lanes: every card is in its column.
  const plain = await renderToString(
    createSSRApp({
      render: () => h(Kanban, { label: 'Team', columns: stages, cards: laneTasks, lanes: [] }),
    }),
  )
  expect(plain.match(/<li/g)).toHaveLength(3)
  expect(plain).not.toContain('data-shapeon="kanban-lane"')
  const change = vi.fn()
  const folded = ref<string[]>([])
  await render(() =>
    h(Kanban as never, {
      label: 'Team',
      columns: stages,
      cards: laneTasks,
      lanes: teams,
      collapsedLanes: folded.value,
      'onUpdate:modelValue': change,
      'onUpdate:collapsedLanes': (next: string[]) => {
        folded.value = next
      },
    }),
  )
  expect(lanesShown()).toEqual([
    ['UX', [['Alpha'], ['Charlie'], []]],
    ['API', [['Bravo'], [], []]],
  ])
  await keyOn(cardHandle('Alpha'), ' ')
  await keyOn(cardHandle('Alpha'), 'ArrowDown')
  expect(find('[role="status"]').textContent).toBe('Alpha: To do, lane API, position 1 of 2.')
  expect(document.activeElement).toBe(cardHandle('Alpha'))
  await keyOn(cardHandle('Alpha'), 'Enter')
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
  await nextTick()
  expect(lanesShown()).toEqual([
    ['UX', [[], ['Charlie'], []]],
    ['API', [['Alpha', 'Bravo'], [], []]],
  ])
  const toggle = find('button[aria-label="Cards in lane UX"]')
  toggle.click()
  await nextTick()
  expect(folded.value).toEqual(['ux'])
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  expect((find(`#${toggle.getAttribute('aria-controls')}`) as HTMLElement).hidden).toBe(true)
  expect(warn).not.toHaveBeenCalled()
})

it('kanban: virtual draws the cards in view and space for the rest, on the server too', async () => {
  const many = Array.from({ length: 200 }, (_, at) => ({
    value: `m${at}`,
    label: `Card ${at}`,
    column: 'todo',
  }))
  const long = () =>
    h(
      Kanban as never,
      { label: 'Long', columns: stages, cards: many, virtual: true },
      { card: ({ card }: { card: { label: string } }) => h('b', card.label) },
    )
  const html = await renderToString(createSSRApp({ render: long }))
  const drawn = html.match(/data-shapeon="kanban-card"/g)?.length ?? 0
  expect(drawn).toBeGreaterThan(5)
  expect(drawn).toBeLessThan(60)
  expect(html).toContain('aria-setsize="200"')
  expect(html).toMatch(/aria-hidden="true" data-shapeon="kanban-space" style="height:\d+px/)
  expect(html).toContain('<b>Card 0</b>')
  await render(long)
  await nextTick()
  const list = find('[data-shapeon~="kanban-column-content"]')
  expect(list.hasAttribute('data-virtual')).toBe(true)
  expect(list.querySelectorAll('[data-shapeon~="kanban-card"]').length).toBe(drawn)
  expect(list.lastElementChild?.getAttribute('data-shapeon')).toBe('kanban-space')
  expect(warn).not.toHaveBeenCalled()
})

it('kanban: a column moves, v-model:collapsed, and the hook given to the root', async () => {
  let own: ReturnType<typeof useKanban<(typeof stages)[number], (typeof tasks)[number]>> | undefined
  const collapsed = ref<string[]>([])
  const Own = defineComponent({
    setup() {
      own = useKanban(() => ({
        columns: stages,
        cards: tasks,
        collapsed: collapsed.value,
        onCollapsedChange: (next) => {
          collapsed.value = next
        },
      }))
      return () =>
        h(
          KanbanRoot as never,
          { api: own, 'data-testid': 'own-board' },
          { default: () => [h(KanbanLabel, null, () => 'Mine'), h(KanbanContent)] },
        )
    },
  })
  await render(() => h(Own))
  await nextTick()
  const content = find('[data-testid="own-board"] [data-shapeon~="kanban-content"]')
  expect(content.getAttribute('aria-labelledby')).toBeTruthy()
  await keyOn(columnHandle('Done'), ' ')
  await keyOn(columnHandle('Done'), 'Home')
  await keyOn(columnHandle('Done'), ' ')
  expect(boardOf().map(([title]) => title)).toEqual(['Done', 'To do', 'Doing'])
  expect(document.activeElement).toBe(columnHandle('Done'))
  const toggle = find('button[aria-label="Cards in Doing"]')
  toggle.click()
  await nextTick()
  expect(collapsed.value).toEqual(['doing'])
  expect(toggle.getAttribute('aria-expanded')).toBe('false')
  own?.value.setValue([{ column: 'done', cards: ['c'] }])
  await nextTick()
  expect(boardOf()).toEqual([
    ['Done', ['Charlie']],
    ['To do', ['Alpha', 'Bravo']],
    ['Doing', []],
  ])
  expect(warn).not.toHaveBeenCalled()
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

it('calendar: on the server, a grid of the month with its days and events', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () =>
        h(Calendar, {
          events: meetings,
          date: '2027-01-05',
          timeZone: 'Asia/Tashkent',
          hourCycle: 24,
        }),
    }),
  )
  expect(html).toContain('role="grid"')
  expect(html.match(/role="columnheader"/g)).toHaveLength(7)
  expect(html.match(/role="gridcell"/g)).toHaveLength(42)
  expect(html).toContain('January 2027')
  expect(html).toContain('aria-label="Previous month"')
  expect(html).toContain('aria-label="Planning, 09:00 to 10:00"')
  expect(html).toContain('aria-label="Demo, 16:00"')
  expect(html).not.toContain('calendar-more')
  expect(warn).not.toHaveBeenCalled()
})

it('calendar: v-model:date, the keys between days and months, and into the events of a day', async () => {
  const date = ref('2027-01-05')
  await render(() =>
    h(
      Calendar,
      {
        events: meetings,
        date: date.value,
        'onUpdate:date': (next: string) => {
          date.value = next
        },
        timeZone: 'Asia/Tashkent',
        maxEvents: 2,
      },
      {
        event: ({ event }: { event: { event: { label: string } } }) =>
          h('span', { 'data-own': '' }, event.event.label),
      },
    ),
  )
  expect(dayButton('2027-01-05').tabIndex).toBe(0)
  await pressKey(dayButton('2027-01-05'), 'ArrowRight')
  expect(document.activeElement).toBe(dayButton('2027-01-06'))
  await pressKey(dayButton('2027-01-06'), 'ArrowLeft')
  await pressKey(dayButton('2027-01-05'), 'Enter')
  expect(document.activeElement).toBe(eventButton('Planning'))
  expect(eventButton('Planning').textContent).toBe('Planning')
  await pressKey(eventButton('Planning'), 'ArrowDown')
  expect(document.activeElement?.textContent).toBe('+2 more')
  await pressKey(document.activeElement as HTMLElement, 'Escape')
  expect(document.activeElement).toBe(dayButton('2027-01-05'))
  await pressKey(dayButton('2027-01-05'), 'PageDown')
  expect(date.value).toBe('2027-02-05')
  expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('February 2027')
  expect(document.activeElement).toBe(dayButton('2027-02-05'))
  expect(warn).not.toHaveBeenCalled()
})

it('calendar: "+2 more" opens the week, a click on an event is told, the buttons change the month', async () => {
  const clicked = vi.fn()
  const changed = vi.fn()
  await render(() =>
    h(Calendar, {
      events: meetings,
      defaultDate: '2027-01-05',
      'onUpdate:date': changed,
      onEventClick: clicked,
      timeZone: 'Asia/Tashkent',
      maxEvents: 2,
    }),
  )
  const more = find('[data-shapeon~="calendar-more"]')
  more.click()
  await nextTick()
  expect(more.textContent).toBe('Show less')
  expect(more.getAttribute('aria-expanded')).toBe('true')
  eventButton('Demo').click()
  expect(clicked).toHaveBeenCalledWith(meetings[2])
  find('[data-shapeon~="calendar-next-trigger"]').click()
  await nextTick()
  expect(changed).toHaveBeenLastCalledWith('2027-02-05')
  expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('February 2027')
  expect(warn).not.toHaveBeenCalled()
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
  await render(() =>
    h(Calendar, {
      events: [standup],
      defaultDate: '2027-01-05',
      timeZone: 'Asia/Tashkent',
      startOfWeek: 1,
      hourCycle: 24,
      onEventClick: click,
    }),
  )
  const events = [...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-event"]')]
  expect(events.map((one) => one.getAttribute('aria-label'))).toEqual([
    'Standup, 10:00 to 10:15, repeats',
    'Standup, 10:00 to 10:15, repeats',
    'Standup, 10:00 to 10:15, repeats',
  ])
  expect(events.every((one) => one.hasAttribute('data-repeat'))).toBe(true)
  expect(new Set(events.map((one) => one.id)).size).toBe(3)
  events[1]?.click()
  await nextTick()
  expect(click).toHaveBeenCalledWith(standup, {
    start: '2027-01-11T10:00',
    end: '2027-01-11T10:15',
    allDay: false,
  })
})

it('calendar: `repeatScope` as a prop changes the times it names, with no question', async () => {
  const told = vi.fn()
  await render(() =>
    h(Calendar, {
      events: [
        {
          value: 'standup',
          label: 'Standup',
          start: '2027-01-04T10:00',
          end: '2027-01-04T10:15',
          repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
        },
      ],
      date: '2027-01-05',
      view: 'week',
      timeZone: 'Asia/Tashkent',
      hourCycle: 24,
      startOfWeek: 1,
      repeatScope: 'all',
      onEventChange: told,
    }),
  )
  const root = document.querySelector('[data-shapeon~="calendar-root"]')
  expect(root?.hasAttribute('repeatscope')).toBe(false)
  expect(root?.hasAttribute('repeat-scope')).toBe(false)
  const standup = document.querySelector<HTMLElement>(
    '[data-shapeon~="calendar-column"][data-date="2027-01-06"] [data-shapeon~="calendar-event"]',
  )
  standup?.focus()
  for (const [key, shiftKey] of [
    ['ArrowDown', true],
    ['Enter', false],
  ] as const) {
    standup?.dispatchEvent(
      new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true }),
    )
    await nextTick()
  }
  await nextTick()
  expect(document.querySelector('[role="dialog"]')).toBe(null)
  expect(told.mock.calls[0]?.[0].recurrence.scope).toBe('all')
})

it('calendar: other time zones at the side of the times, and an event in its own zone', async () => {
  const call = {
    value: 'call',
    label: 'Call',
    start: '2027-01-05T09:00',
    end: '2027-01-05T10:00',
    timeZone: 'America/New_York',
  }
  await render(() =>
    h(Calendar, {
      events: [call],
      date: '2027-01-05',
      view: 'week',
      timeZone: 'Asia/Tashkent',
      startOfWeek: 1,
      hourCycle: 24,
      secondaryTimeZones: ['America/New_York', 'UTC'],
    }),
  )
  const root = document.querySelector<HTMLElement>('[data-shapeon~="calendar-root"]')
  expect(root?.style.getPropertyValue('--shapeon-calendar-zones')).toBe('2')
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
  await render(() =>
    h(Calendar, {
      events: [{ value: 'run', label: 'Run', start: '2027-03-28T01:00', end: '2027-03-28T04:00' }],
      date: '2027-03-28',
      view: 'week',
      timeZone: 'Europe/Berlin',
      startOfWeek: 1,
      hourCycle: 24,
    }),
  )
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
  await render(() =>
    h(Calendar, {
      events: meetings,
      defaultDate: '2027-01-05',
      defaultView: 'year',
      'onUpdate:view': view,
      timeZone: 'Asia/Tashkent',
      startOfWeek: 1,
    }),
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
  await pressKey(dayButton('2027-01-05'), 'PageDown')
  expect(document.activeElement).toBe(dayButton('2027-02-05'))
  dayButton('2027-02-05').click()
  await nextTick()
  await nextTick()
  expect(view).toHaveBeenLastCalledWith('day')
  expect(find('[data-shapeon~="calendar-root"]').getAttribute('data-view')).toBe('day')
  expect(document.activeElement).toBe(
    find('[data-shapeon~="calendar-day-number"][data-date="2027-02-05"]'),
  )
  expect(warn).not.toHaveBeenCalled()
})

it('calendar: the hook, given to a root with parts of its own', async () => {
  let own: ReturnType<typeof useCalendar> | undefined
  const Own = defineComponent({
    setup() {
      own = useCalendar(() => ({
        events: meetings,
        defaultDate: '2027-01-05',
        timeZone: 'Asia/Tashkent',
      }))
      return () =>
        h(
          CalendarRoot as never,
          { api: own, 'data-testid': 'own-calendar' },
          { default: () => [h(CalendarTitle, { as: 'h2' }), h(CalendarGrid)] },
        )
    },
  })
  await render(() => h(Own))
  expect(find('[data-testid="own-calendar"] h2').textContent).toBe('January 2027')
  expect(find('[role="grid"]').getAttribute('aria-labelledby')).toBe(find('h2').id)
  own?.value.goToNext()
  await nextTick()
  expect(find('h2').textContent).toBe('February 2027')
  expect(warn).not.toHaveBeenCalled()
})

it('calendar: moves an event with the keys and the pointer, says so, and stops with the page', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const told = vi.fn()
    const events = shallowRef(meetings)
    await render(() =>
      h(Calendar, {
        events: events.value,
        defaultDate: '2027-01-05',
        defaultView: 'week',
        timeZone: 'Asia/Tashkent',
        hourCycle: 24,
        startOfWeek: 1,
        onEventChange: (change: CalendarEventChange) => {
          told(change)
          events.value = events.value.map((one) =>
            one.value === change.event.value
              ? { ...one, start: change.start, end: change.end }
              : one,
          )
        },
      }),
    )
    const key = async (name: string, shiftKey = false) => {
      const button = eventButton('Planning')
      button.focus()
      button.dispatchEvent(
        new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
      )
      await nextTick()
      await frame()
      await nextTick()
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
    eventButton('Planning').dispatchEvent(pointer('pointerdown', 570))
    dispatchEvent(pointer('pointermove', 640))
    await nextTick()
    expect(eventButton('Planning').hasAttribute('data-dragging')).toBe(true)
    app?.unmount()
    app = undefined
    dispatchEvent(pointer('pointerup', 640))
    expect(told).toHaveBeenCalledTimes(1)
    expect(warn).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('calendar: a drag over empty times asks the name of the new event, then the app adds it', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    let answer: unknown
    const made = vi.fn((_event: CalendarNewEventData) => answer)
    const events = shallowRef<CalendarEventData[]>(meetings)
    await render(() =>
      h(Calendar, {
        events: events.value,
        defaultDate: '2027-01-05',
        defaultView: 'week',
        timeZone: 'Asia/Tashkent',
        hourCycle: 24,
        startOfWeek: 1,
        onEventCreate: (event: CalendarNewEventData) => {
          const given = made(event)
          const add = () => {
            events.value = [...events.value, { value: `new-${events.value.length}`, ...event }]
          }
          if (given instanceof Promise) return given.then(add)
          add()
        },
      }),
    )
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
      columns()[2]?.dispatchEvent(pointer('pointerdown', 600))
      dispatchEvent(pointer('pointermove', 700))
      dispatchEvent(pointer('pointerup', 700))
      await nextTick()
      await nextTick()
    }
    const field = () => find('[data-shapeon~="calendar-new-event-input"]') as HTMLInputElement
    const status = () => find('[data-shapeon~="calendar-status"]').textContent
    const send = async (text: string) => {
      field().value = text
      ;(field().form as HTMLFormElement).requestSubmit()
      await nextTick()
      await nextTick()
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
    await pressKey(field(), 'Escape')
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
    settle()
    await answer
    await nextTick()
    await nextTick()
    expect(document.querySelector('[role="dialog"]')).toBeNull()
    expect(eventButton('Call')).not.toBeNull()
    expect(warn).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('calendar: the button on an event and Delete on it delete it; a time that repeats asks first', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const events = shallowRef<CalendarEventData[]>([
      ...meetings,
      {
        value: 'standup',
        label: 'Standup',
        start: '2027-01-04T11:00',
        end: '2027-01-04T11:15',
        repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
      },
    ])
    await render(() =>
      h(Calendar, {
        events: events.value,
        defaultDate: '2027-01-05',
        defaultView: 'week',
        timeZone: 'Asia/Tashkent',
        hourCycle: 24,
        startOfWeek: 1,
        onEventDelete: ({ event, recurrence }: CalendarEventDeletion) => {
          events.value = recurrence?.update
            ? events.value.map((one) =>
                one.value === event.value ? { ...one, ...recurrence.update } : one,
              )
            : events.value.filter((one) => one.value !== event.value)
        },
      }),
    )
    const status = () => find('[data-shapeon~="calendar-status"]').textContent
    const cross = (one: HTMLElement) =>
      one.querySelector<HTMLElement>('[data-shapeon~="calendar-event-delete"]')
    const planning = eventButton('Planning')
    expect(planning.hasAttribute('data-deletable')).toBe(true)
    // After its words and its edge, seen only: the keys delete with Delete.
    expect(planning.lastElementChild).toBe(cross(planning))
    expect(cross(planning)?.getAttribute('aria-hidden')).toBe('true')
    cross(planning)?.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true }))
    await nextTick()
    await frame()
    expect(eventButton('Planning')).toBeUndefined()
    expect(status()).toBe('Deleted Planning: Tuesday, January 5, 2027, 09:00 to 10:00.')
    await pressKey(eventButton('Lunch'), 'Delete')
    expect(eventButton('Lunch')).toBeUndefined()
    expect(document.activeElement?.id).toMatch(/-day-2027-01-05$/)
    const standup = (date: string) =>
      find(
        `[data-shapeon~="calendar-column"][data-date="${date}"] [data-shapeon~="calendar-event"]`,
      )
    await pressKey(standup('2027-01-06'), 'Delete')
    const dialog = find('[role="dialog"]')
    expect(document.getElementById(dialog.getAttribute('aria-labelledby') ?? '')?.textContent).toBe(
      'Standup repeats: which times to delete?',
    )
    expect(standup('2027-01-06').hasAttribute('data-pending')).toBe(true)
    ;(find('[data-shapeon~="calendar-question-choice"]') as HTMLButtonElement).click()
    await nextTick()
    await frame()
    expect(standup('2027-01-06')).toBeNull()
    expect(standup('2027-01-08')).not.toBeNull()
    expect(status()).toBe('Deleted Standup: Wednesday, January 6, 2027, 11:00 to 11:15.')
    expect(warn).not.toHaveBeenCalled()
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

it('calendar: a click on an event opens its editor, which renames or deletes it', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const events = shallowRef<CalendarEventData[]>([
      ...meetings,
      {
        value: 'standup',
        label: 'Standup',
        start: '2027-01-04T11:00',
        end: '2027-01-04T11:15',
        repeat: 'RRULE:FREQ=WEEKLY;BYDAY=MO,WE,FR',
      },
    ])
    await render(() =>
      h(Calendar, {
        events: events.value,
        defaultDate: '2027-01-05',
        defaultView: 'week',
        timeZone: 'Asia/Tashkent',
        hourCycle: 24,
        startOfWeek: 1,
        onEventUpdate: (update: CalendarEventUpdate) => {
          events.value = applyEdit(events.value, update)
        },
        onEventDelete: ({ event }: CalendarEventDeletion) => {
          events.value = events.value.filter((one) => one.value !== event.value)
        },
      }),
    )
    const click = async (element: HTMLElement | null | undefined) => {
      element?.click()
      await nextTick()
      await frame()
      await nextTick()
    }
    const send = async (text: string) => {
      field().value = text
      ;(field().form as HTMLFormElement).requestSubmit()
      await nextTick()
      await frame()
      await nextTick()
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
    await pressKey(field(), 'Escape')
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
    expect(warn).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('calendar: v-model:view, a week and a day with their times and the line of now', async () => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const view = ref<CalendarViewName>('month')
    await render(() =>
      h(Calendar, {
        events: meetings,
        defaultDate: '2027-01-05',
        timeZone: 'Asia/Tashkent',
        hourCycle: 24,
        startOfWeek: 1,
        view: view.value,
        'onUpdate:view': (next: CalendarViewName) => {
          view.value = next
        },
      }),
    )
    const trigger = (name: string) =>
      [...document.querySelectorAll<HTMLElement>('[data-shapeon~="calendar-view-trigger"]')].find(
        (one) => one.textContent === name,
      ) as HTMLElement
    expect(trigger('Month').getAttribute('aria-pressed')).toBe('true')
    trigger('Week').click()
    await nextTick()
    expect(view.value).toBe('week')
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
    vi.advanceTimersByTime(60_000)
    await nextTick()
    expect(now()).toBe('721')
    const head = (date: string) =>
      find(`[role="columnheader"] [data-shapeon~="calendar-day-number"][data-date="${date}"]`)
    expect(head('2027-01-05').tabIndex).toBe(0)
    await pressKey(head('2027-01-05'), 'PageDown')
    expect(document.activeElement).toBe(head('2027-01-12'))
    trigger('Day').click()
    await nextTick()
    expect(view.value).toBe('day')
    expect(document.querySelectorAll('[role="columnheader"]')).toHaveLength(1)
    expect(find('[data-shapeon~="calendar-title"]').textContent).toBe('Tuesday, January 12, 2027')
    expect(warn).not.toHaveBeenCalled()
  } finally {
    vi.useRealTimers()
  }
})

it('calendar: an id goes on the root, as any attribute', async () => {
  await render(() => h(Calendar, { events: meetings, defaultDate: '2027-01-05', id: 'month' }))
  expect(find('[data-shapeon~="calendar-root"]').id).toBe('month')
  expect(warn).not.toHaveBeenCalled()
})

it('calendar: hydrates over the HTML of a server on another day, then marks today', async () => {
  const error = vi.spyOn(console, 'error')
  vi.useFakeTimers({ toFake: ['Date'] })
  try {
    vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
    const page = () =>
      h(Calendar, { events: meetings, date: '2027-01-05', timeZone: 'Asia/Tashkent' })
    const html = await renderToString(createSSRApp({ render: page }))
    // The server marks no today: its day may not be the reader's.
    expect(html).not.toContain('aria-current="date"')
    vi.setSystemTime(new Date('2027-01-06T07:00:00Z'))
    const box = document.body.appendChild(document.createElement('div'))
    box.innerHTML = html
    app = createSSRApp({ render: page })
    app.mount(box)
    await nextTick()
    // Vue says a mismatch as a warning, and once more as an error when the page is in.
    expect(warn).not.toHaveBeenCalled()
    expect(error).not.toHaveBeenCalled()
    expect(find('[aria-current="date"]').getAttribute('data-date')).toBe('2027-01-06')
  } finally {
    vi.useRealTimers()
    error.mockRestore()
  }
})

it('calendar: a moved time of an event that repeats asks which times change, then all move', async () => {
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2027-01-05T07:00:00Z'))
  try {
    const told = vi.fn()
    const events = shallowRef<CalendarEventData[]>([
      {
        value: 'standup',
        label: 'Standup',
        start: '2027-01-04T10:00',
        end: '2027-01-04T10:15',
        repeat: 'FREQ=WEEKLY;BYDAY=MO,WE,FR',
      },
    ])
    await render(() =>
      h(Calendar, {
        events: events.value,
        defaultDate: '2027-01-05',
        defaultView: 'week',
        timeZone: 'Asia/Tashkent',
        hourCycle: 24,
        startOfWeek: 1,
        onEventChange: (change: CalendarEventChange) => {
          told(change)
          const { recurrence } = change
          if (!recurrence) return
          events.value = [
            ...events.value.map((one) =>
              one.value === change.event.value ? { ...one, ...recurrence.update } : one,
            ),
            ...(recurrence.add ? [{ ...change.event, ...recurrence.add, value: 'new' }] : []),
          ]
        },
      }),
    )
    const standupOn = (date: string) =>
      find(
        `[data-shapeon~="calendar-column"][data-date="${date}"] [data-shapeon~="calendar-event"]`,
      )
    const key = async (element: HTMLElement, name: string, shiftKey = false) => {
      element.focus()
      element.dispatchEvent(
        new KeyboardEvent('keydown', { key: name, shiftKey, bubbles: true, cancelable: true }),
      )
      await nextTick()
      await frame()
      await nextTick()
    }
    const settle = async () => {
      await nextTick()
      await frame()
      await nextTick()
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
    buttons[2]?.click()
    await settle()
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
    find('[data-scope="this"]').click()
    await settle()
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

it('calendar: the time zone picker shows the zone, finds another by what is typed, and Enter shows the events there', async () => {
  const chosen = vi.fn()
  const props = {
    events: [{ value: 'call', label: 'Call', start: '2027-01-05T10:00:00+05:00' }],
    date: '2027-01-05',
    view: 'day' as const,
    defaultTimeZone: 'Asia/Tashkent',
    timeZonePicker: true,
    hourCycle: 24 as const,
    'onUpdate:timeZone': chosen,
  }
  expect(await renderToString(createSSRApp({ render: () => h(Calendar, props) }))).toContain(
    'Tashkent (UTC+5)',
  )
  await render(() => h(Calendar, props))
  const trigger = find('[data-shapeon~="calendar-zone-trigger"]') as HTMLButtonElement
  expect(trigger.textContent).toBe('Tashkent (UTC+5)')
  expect(trigger.getAttribute('aria-label')).toBe('Time zone: Tashkent (UTC+5)')
  // After the title, before the views.
  expect(trigger.previousElementSibling?.getAttribute('data-shapeon')).toContain('calendar-title')
  const time = () => find('[data-shapeon~="calendar-event"]').getAttribute('aria-label')
  expect(time()).toContain('10:00')
  trigger.click()
  await nextTick()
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
  field.value = 'new york'
  field.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  await frame()
  const options = [...list.querySelectorAll('[data-shapeon~="calendar-zone-option"]')]
  expect(options.map((one) => one.textContent)).toEqual(['New York UTC-5'])
  expect([...(options[0]?.children ?? [])].map((one) => one.getAttribute('data-shapeon'))).toEqual([
    'calendar-zone-option-name',
    'calendar-zone-option-offset',
  ])
  expect(active()).toBe(options[0])
  expect(active()?.getAttribute('aria-selected')).toBe('true')
  await pressKey(field, 'Enter')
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
  find('[data-shapeon~="calendar-zone-trigger"]').click()
  await nextTick()
  await frame()
  const again = find('[data-shapeon~="calendar-zone-picker-input"]') as HTMLInputElement
  again.value = 'atlantis'
  again.dispatchEvent(new Event('input', { bubbles: true }))
  await nextTick()
  expect(find('[data-shapeon~="calendar-zone-picker-empty"]').textContent).toBe(
    'No time zone found',
  )
  await pressKey(again, 'Escape')
  expect(document.querySelector('[data-shapeon~="calendar-zone-picker"]')).toBeNull()
  expect(chosen).toHaveBeenCalledTimes(1)
  expect(document.activeElement).toBe(find('[data-shapeon~="calendar-zone-trigger"]'))
})
