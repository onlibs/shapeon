import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import { Select } from '@shapeon/react/select'
import { useState } from 'react'
import { cities } from './data'

export function FirstForm() {
  const [city, setCity] = useState<number | null>(null)
  const [sent, setSent] = useState('')
  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        setSent(new URLSearchParams(new FormData(event.currentTarget) as never).toString())
      }}
    >
      <Field label="Name" description="As on your passport.">
        <Input name="name" required />
      </Field>
      <Select
        label="City"
        name="city"
        placeholder="Choose a city"
        items={cities}
        value={city}
        onValueChange={setCity}
      />
      <Button type="submit">Send</Button>
      <output>{sent}</output>
    </form>
  )
}
