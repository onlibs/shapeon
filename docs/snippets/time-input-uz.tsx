import { Field } from '@shapeon/react/field'
import { ShapeonProvider, uz } from '@shapeon/react/texts'
import { TimeInput } from '@shapeon/react/time-input'

export function DeliveryTimeInUzbek() {
  return (
    <ShapeonProvider texts={uz}>
      <Field label="Yetkazish vaqti">
        <TimeInput name="time" defaultValue="14:30" step={30} list />
      </Field>
    </ShapeonProvider>
  )
}
