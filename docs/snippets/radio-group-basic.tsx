import { RadioGroup } from '@shapeon/react/radio-group'
import { useState } from 'react'
import { deliveries } from './data'

export function Delivery() {
  const [price, setPrice] = useState(0)
  return (
    <div>
      <RadioGroup
        label="Delivery"
        name="delivery"
        items={deliveries}
        defaultValue="pickup"
        onValueChange={(_, { item }) => setPrice(item?.price ?? 0)}
        renderItem={(item) => `${item.label}, $${item.price}`}
      />
      <output>delivery: ${price}</output>
    </div>
  )
}
