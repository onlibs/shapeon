import { NumberInput } from '@shapeon/react/number-input'
import { useState } from 'react'

const usd = { style: 'currency', currency: 'USD' } as const

export function Order() {
  const [guests, setGuests] = useState<number | null>(2)
  const [price, setPrice] = useState<number | null>(1234.5)
  return (
    <div className="stack">
      <NumberInput
        label="Guests"
        name="guests"
        min={1}
        max={10}
        value={guests}
        onValueChange={setGuests}
      />
      <NumberInput
        label="Price"
        name="price"
        formatOptions={usd}
        step={0.5}
        value={price}
        onValueChange={setPrice}
      />
      <output>
        guests: {String(guests)}, price: {String(price)}
      </output>
    </div>
  )
}
