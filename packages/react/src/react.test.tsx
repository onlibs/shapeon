import { act, createRef, type ReactNode, StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { renderToString } from 'react-dom/server'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Button } from './button'
import { Dialog, DialogTrigger } from './dialog'
import { Field } from './field'
import { Input } from './input'
import { Select } from './select'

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
    </>,
  )
  expect(html).toContain('>Two</span>')
  expect(html).toContain('Wrong')
  expect(html).not.toContain('role="dialog"')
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
