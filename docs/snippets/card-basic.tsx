import { Button } from '@shapeon/react/button'
import { Card } from '@shapeon/react/card'

export function OrderCard() {
  return (
    <Card
      title="Order 1024"
      description="Placed on 18.12.2026, three items."
      footer={<Button>Open</Button>}
    >
      Delivery to Tashkent by courier.
    </Card>
  )
}
