import { Drawer, DrawerClose } from '@shapeon/react/drawer'

export function OrderDetails() {
  return (
    <Drawer trigger="Order 1024" title="Order 1024" description="Paid, not shipped yet.">
      <p>Two items, to be delivered in Tashkent.</p>
      <DrawerClose>Close</DrawerClose>
    </Drawer>
  )
}
