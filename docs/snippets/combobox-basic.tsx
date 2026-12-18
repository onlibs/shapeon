import { Combobox } from '@shapeon/react/combobox'
import { useState } from 'react'
import { cities } from './data'

export function CitySearch() {
  const [city, setCity] = useState<number | null>(null)
  return (
    <div>
      <Combobox
        label="City"
        name="city"
        placeholder="Type a city"
        items={cities}
        value={city}
        onValueChange={setCity}
      />
      <output>value: {String(city)}</output>
    </div>
  )
}
