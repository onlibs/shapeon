import { Select } from '@shapeon/react/select'
import { useState } from 'react'
import { cities } from './data'

export function CitySelect() {
  const [city, setCity] = useState<number | null>(2)
  return (
    <div>
      <Select
        label="City"
        name="city"
        placeholder="Choose a city"
        items={cities}
        value={city}
        onValueChange={setCity}
      />
      <output>value: {String(city)}</output>
    </div>
  )
}
