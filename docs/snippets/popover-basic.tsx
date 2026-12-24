import { Checkbox } from '@shapeon/react/checkbox'
import { Popover, PopoverClose } from '@shapeon/react/popover'

export function Filters() {
  return (
    <Popover trigger="Filters" title="Filters" description="Show only these orders.">
      <Checkbox defaultChecked>Paid</Checkbox>
      <Checkbox>Shipped</Checkbox>
      <PopoverClose>Apply</PopoverClose>
    </Popover>
  )
}
