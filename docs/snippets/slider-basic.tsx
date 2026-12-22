import { Field } from '@shapeon/react/field'
import { Slider } from '@shapeon/react/slider'
import { useState } from 'react'

export function PriceFilter() {
  const [price, setPrice] = useState([100, 400])
  return (
    <Field label="Price">
      <Slider
        value={price}
        onValueChange={setPrice}
        max={500}
        step={10}
        formatOptions={{ style: 'currency', currency: 'USD', maximumFractionDigits: 0 }}
        showValue
      />
    </Field>
  )
}
