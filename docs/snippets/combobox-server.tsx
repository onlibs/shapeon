import { Combobox } from '@shapeon/react/combobox'
import { useRef, useState } from 'react'
import { type City, cities, findCities } from './data'

export function ServerSearch() {
  const [found, setFound] = useState<City[]>(cities)
  const [loading, setLoading] = useState(false)
  const last = useRef(0)
  const search = async (text: string) => {
    const call = ++last.current
    setLoading(true)
    const result = await findCities(text)
    // An older answer that comes late is dropped.
    if (call !== last.current) return
    setFound(result)
    setLoading(false)
  }
  return (
    <Combobox
      label="City"
      name="city"
      items={found}
      filter={false}
      loading={loading}
      onSearchChange={search}
      renderItem={(city) => `${city.label} (${city.region})`}
    />
  )
}
