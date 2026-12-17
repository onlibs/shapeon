import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import {
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  NumberInputInput,
  NumberInputLabel,
  NumberInputRoot,
} from '@shapeon/react/number-input'
import { useState } from 'react'

const usd = { style: 'currency', currency: 'USD' } as const

export function Numbers() {
  const [sent, setSent] = useState('')
  const [guests, setGuests] = useState<number | null>()
  const [capped, setCapped] = useState<number | null>(3)
  return (
    <section aria-label="Numbers">
      <h2>NumberInput</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Guests" description="From 1 to 10.">
          <NumberInput name="guests" min={1} max={10} defaultValue={2} onValueChange={setGuests} />
        </Field>
        <NumberInput
          label="Price"
          name="price"
          formatOptions={usd}
          step={0.5}
          defaultValue={1234.5}
        />
        <Field label="Quantity" required>
          <NumberInput name="qty" placeholder="How many" />
        </Field>
        {/* The app takes nothing above 5. */}
        <NumberInput
          label="Capped"
          name="capped"
          value={capped}
          onValueChange={(value) => {
            if (value === null || value <= 5) setCapped(value)
          }}
        />
        {/* Buttons with words are named by the same words. */}
        <NumberInputRoot
          name="parts"
          min={0}
          step={0.1}
          defaultValue={0.2}
          incrementLabel="Up"
          decrementLabel="Down"
          className="row"
        >
          <NumberInputLabel>Parts</NumberInputLabel>
          <NumberInputControl>
            <NumberInputInput />
            <NumberInputIncrement>Up</NumberInputIncrement>
            <NumberInputDecrement>Down</NumberInputDecrement>
          </NumberInputControl>
        </NumberInputRoot>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="numbers">{sent}</output>
      <output data-testid="numbers-state">
        {JSON.stringify({ guests: guests ?? null, capped })}
      </output>
    </section>
  )
}
