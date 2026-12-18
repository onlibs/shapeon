import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectLabel,
  SelectRoot,
  SelectTrigger,
  SelectValue,
} from '@shapeon/react/select'
import { useState } from 'react'
import { cities } from './data'

export function CityWithRegion() {
  const [city, setCity] = useState<number | null>(null)
  return (
    <SelectRoot items={cities} value={city} onValueChange={setCity} name="city">
      <SelectLabel>City</SelectLabel>
      <SelectTrigger>
        <SelectValue placeholder="Choose a city" />
      </SelectTrigger>
      <SelectContent>
        {cities.map((item) => (
          <SelectItem key={item.value} item={item}>
            {item.label} <small>({item.region})</small>
            <SelectItemIndicator> ✓</SelectItemIndicator>
          </SelectItem>
        ))}
      </SelectContent>
    </SelectRoot>
  )
}
