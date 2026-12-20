import { Button } from '@shapeon/react/button'
import { EmptyState } from '@shapeon/react/empty-state'

export function NoOrders() {
  return (
    <EmptyState description="Orders show here once a customer buys.">
      <Button>Add an order</Button>
    </EmptyState>
  )
}
