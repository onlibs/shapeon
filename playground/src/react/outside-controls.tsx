import { DatePicker, useDatePicker } from '@shapeon/react/date-picker'
import { Dialog, useDialog } from '@shapeon/react/dialog'
import { Field } from '@shapeon/react/field'
import { Select, useSelect } from '@shapeon/react/select'
import { Tabs, useTabs } from '@shapeon/react/tabs'

const cities = [
  { value: 'tashkent', label: 'Tashkent' },
  { value: 'samarkand', label: 'Samarkand' },
]
const panels = [
  { value: 'one', label: 'One', content: 'Panel one' },
  { value: 'two', label: 'Two', content: 'Panel two' },
]

/** The hook inside the Field, so that the field names the input. */
function Delivery() {
  const day = useDatePicker({ name: 'outside-day', defaultValue: '2026-12-18' })
  return (
    <>
      <DatePicker api={day} />
      <button type="button" onClick={() => day.setOpen(true)}>
        Show the calendar
      </button>
    </>
  )
}

export function Outside() {
  const dialog = useDialog()
  const city = useSelect({ items: cities, name: 'outside-city' })
  const tabs = useTabs({ defaultValue: 'one' })
  return (
    <section aria-label="Outside">
      <h2>From outside</h2>
      <button type="button" onClick={() => dialog.setOpen(true)}>
        Open the dialog
      </button>
      <Dialog api={dialog} title="Opened from outside">
        The page opened it.
      </Dialog>
      <Select api={city} label="City" />
      <button type="button" onClick={() => city.setValue('samarkand')}>
        Samarkand
      </button>
      <Tabs api={tabs} items={panels} />
      <button type="button" onClick={() => tabs.setValue('two')}>
        Second tab
      </button>
      <Field label="Delivery day">
        <Delivery />
      </Field>
      <output data-testid="outside-state">
        {JSON.stringify({ dialog: dialog.open, city: city.value, tab: tabs.value })}
      </output>
    </section>
  )
}
