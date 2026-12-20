import { DatePicker } from '@shapeon/react/date-picker'
import { ShapeonProvider, uz } from '@shapeon/react/texts'

export function DeliveryInUzbek() {
  return (
    <ShapeonProvider texts={uz}>
      <DatePicker label="Yetkazish sanasi" name="delivery" defaultValue="2026-12-18" />
    </ShapeonProvider>
  )
}
