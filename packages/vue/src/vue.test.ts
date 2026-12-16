import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import {
  type App,
  createApp,
  createSSRApp,
  createTextVNode,
  h,
  nextTick,
  ref,
  type VNodeChild,
} from 'vue'
import { renderToString } from 'vue/server-renderer'
import { Button } from './button'
import { Dialog, DialogTrigger } from './dialog'
import { Field } from './field'
import { Input } from './input'
import { Select } from './select'

const items = [
  { value: 1, label: 'One' },
  { value: 2, label: 'Two' },
]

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

it('renders on the server without warnings, popups closed', async () => {
  const html = await renderToString(
    createSSRApp({
      render: () => [
        h(Button, { loading: true }, () => 'Save'),
        h(Field, { label: 'City', error: 'Wrong' }, () =>
          h(Select, { items, name: 'city', defaultValue: 2 }),
        ),
        h(Dialog, { trigger: 'Open', title: 'Title', defaultOpen: true }),
      ],
    }),
  )
  expect(html).toContain('>Two</span>')
  expect(html).toContain('Wrong')
  expect(html).not.toContain('role="dialog"')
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

it('says where a part belongs', async () => {
  await expect(renderToString(createSSRApp({ render: () => h(DialogTrigger) }))).rejects.toThrow(
    '[shapeon] <DialogTrigger> must be inside <DialogRoot>.',
  )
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
