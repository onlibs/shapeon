import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import {
  RatingGroup,
  RatingGroupControl,
  RatingGroupItem,
  RatingGroupLabel,
  RatingGroupRoot,
} from '@shapeon/react/rating-group'
import { useState } from 'react'

export function Ratings() {
  const [sent, setSent] = useState('')
  const [service, setService] = useState<number | null>(null)
  return (
    <section aria-label="Ratings">
      <h2>RatingGroup</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Service" description="From 1 to 5." required>
          <RatingGroup name="service" value={service} onValueChange={setService} />
        </Field>
        <RatingGroup label="Food" name="food" defaultValue={3.5} allowHalf />
        <RatingGroup aria-label="Average" name="average" defaultValue={4} readOnly />
        <RatingGroup aria-label="Off" name="off" defaultValue={2} disabled />
        <RatingGroupRoot name="parts" count={3} defaultValue={1}>
          <RatingGroupLabel>Parts</RatingGroupLabel>
          <RatingGroupControl>
            {[1, 2, 3].map((index) => (
              <RatingGroupItem key={index} index={index} />
            ))}
          </RatingGroupControl>
        </RatingGroupRoot>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button onClick={() => setService(5)}>Five</Button>
          <Button onClick={() => setService(null)}>Clear</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="ratings">{sent}</output>
      <output data-testid="ratings-state">{JSON.stringify({ service })}</output>
    </section>
  )
}
