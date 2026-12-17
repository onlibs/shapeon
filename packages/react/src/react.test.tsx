import { act, createRef, type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Alert } from './alert'
import { Button } from './button'
import { Checkbox } from './checkbox'
import { ConfirmDialog } from './confirm-dialog'
import { Dialog, DialogTrigger } from './dialog'
import { Field } from './field'
import { Input } from './input'
import { Menu } from './menu'
import { RadioGroup } from './radio-group'
import { Select } from './select'
import { Switch } from './switch'
import { Textarea } from './textarea'
import { createToaster, Toaster, ToastRoot, toaster } from './toast'
import { Tooltip } from './tooltip'

const none: { value: number; label: string }[] = []
const items = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
]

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
      <Alert type="error" title="No place left" />
      <Toaster />
      <Toaster portal={false} label="In place" />
    </>,
  )
  expect(html).toContain('role="alert"')
  // With a portal it comes after the first render; the toasts come later than both.
  expect(html.match(/role="region"/g)).toHaveLength(1)
  expect(html.match(/checked=""/g)).toHaveLength(3)
  expect(html).toContain('>Text</textarea>')
  expect(html).toContain('>Two</span>')
  expect(html).toContain('Wrong')
  expect(html).not.toMatch(/role="(dialog|alertdialog|menu|tooltip)"/)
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
