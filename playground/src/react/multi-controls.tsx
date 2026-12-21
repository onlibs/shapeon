import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import { MultiSelect } from '@shapeon/react/multi-select'
import { useState } from 'react'
import { cities, days, manyItems } from '../data'

export function Picks() {
  const [sent, setSent] = useState('')
  const [towns, setTowns] = useState<number[]>([])
  const [kept, setKept] = useState<number[]>([1])
  return (
    <section aria-label="Picks">
      <h2>MultiSelect</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Visited" description="Pick any.">
          <MultiSelect
            name="towns"
            items={cities}
            required
            placeholder="Choose"
            value={towns}
            onValueChange={setTowns}
          />
        </Field>
        <MultiSelect label="Work days" name="days" items={days} defaultValue={[4, 1]} />
        <MultiSelect label="Many picks" items={manyItems} virtual />
        {/* The app keeps Toshkent in. */}
        <MultiSelect
          label="Kept"
          name="kept"
          items={cities}
          value={kept}
          onValueChange={(value) => {
            if (value.includes(1)) setKept(value)
          }}
        />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="picks">{sent}</output>
      <output data-testid="picks-state">{JSON.stringify({ towns, kept })}</output>
    </section>
  )
}
