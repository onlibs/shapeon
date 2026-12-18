import { Button } from '@shapeon/react/button'
import { Combobox } from '@shapeon/react/combobox'
import { Field } from '@shapeon/react/field'
import { useRef, useState } from 'react'
import { type City, cities, regions } from '../data'

/** Items from a "server": the cities that start with the text, after a moment. */
function useRemoteCities() {
  const [found, setFound] = useState<City[]>(cities)
  const [loading, setLoading] = useState(false)
  const last = useRef(0)
  const search = (text: string) => {
    const call = ++last.current
    setLoading(true)
    setTimeout(() => {
      if (call !== last.current) return
      setFound(cities.filter((city) => city.label.toLowerCase().startsWith(text.toLowerCase())))
      setLoading(false)
    }, 300)
  }
  return { found, loading, search }
}

export function Searches() {
  const [sent, setSent] = useState('')
  const [town, setTown] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [picky, setPicky] = useState<number | null>(1)
  const remote = useRemoteCities()
  return (
    <section aria-label="Search">
      <h2>Combobox</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Town" description="Type a part of the name.">
          <Combobox
            name="town"
            items={cities}
            required
            placeholder="Search"
            value={town}
            onValueChange={setTown}
            onSearchChange={setSearch}
          />
        </Field>
        <Combobox
          label="Region"
          name="region"
          items={regions}
          defaultValue="fg"
          emptyLabel="Nothing found"
        />
        {/* The app takes no Samarqand. */}
        <Combobox
          label="Picky"
          name="picky"
          items={cities}
          value={picky}
          onValueChange={(value) => {
            if (value !== 2) setPicky(value)
          }}
        />
        <Combobox
          label="Remote"
          name="remote"
          items={remote.found}
          filter={false}
          loading={remote.loading}
          onSearchChange={remote.search}
          renderItem={(city) => `${city.label} (${city.region})`}
        />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="search">{sent}</output>
      <output data-testid="search-state">{JSON.stringify({ town, search, picky })}</output>
    </section>
  )
}
