import { Button } from '@shapeon/react/button'
import { Combobox } from '@shapeon/react/combobox'
import { Field } from '@shapeon/react/field'
import { useRef, useState } from 'react'
import { type City, cities, manyItems, regions } from '../data'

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

/** Places from a "server", twenty at a time, after a moment. */
const places = Array.from({ length: 60 }, (_, index) => ({
  value: index + 1,
  label: `Place ${index + 1}`,
}))

function usePagedPlaces() {
  const [shown, setShown] = useState(places.slice(0, 20))
  const [loading, setLoading] = useState(false)
  const [asked, setAsked] = useState(0)
  const more = ({ signal }: { signal: AbortSignal }) => {
    setLoading(true)
    setAsked((count) => count + 1)
    const timer = setTimeout(() => {
      setShown((now) => places.slice(0, now.length + 20))
      setLoading(false)
    }, 200)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      setLoading(false)
    })
  }
  return { shown, loading, asked, more, hasMore: shown.length < places.length }
}

export function Searches() {
  const [sent, setSent] = useState('')
  const [town, setTown] = useState<number | null>(null)
  const [search, setSearch] = useState('')
  const [picky, setPicky] = useState<number | null>(1)
  const [towns, setTowns] = useState<number[]>([1])
  const remote = useRemoteCities()
  // The same "server" for several towns: a picked town stays a tag when the results leave it out.
  const remoteMany = useRemoteCities()
  const paged = usePagedPlaces()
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
        <Combobox
          label="Paged"
          name="paged"
          items={paged.shown}
          loading={paged.loading}
          hasMore={paged.hasMore}
          onLoadMore={paged.more}
          renderLoading={() => <span data-testid="spinner">Loading more…</span>}
        />
        <Combobox label="Many" items={manyItems} virtual />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <form aria-label="Stops">
        <Combobox
          label="Stops"
          name="towns"
          multiple
          items={cities}
          placeholder="Add a town"
          value={towns}
          onValueChange={setTowns}
        />
        <Combobox
          label="Found stops"
          name="remote-towns"
          multiple
          items={remoteMany.found}
          filter={false}
          loading={remoteMany.loading}
          onSearchChange={remoteMany.search}
        />
        <Combobox label="Fixed stops" multiple readOnly items={cities} defaultValue={[1, 2]} />
        <Button type="reset">Start the stops again</Button>
      </form>
      {/* A button that empties the value; none where the value cannot change. */}
      <Combobox label="Depot" name="depot" items={cities} defaultValue={2} clearable />
      <Combobox label="Fixed depot" items={cities} defaultValue={2} readOnly clearable />
      <Combobox label="Closed depot" items={cities} defaultValue={2} disabled clearable />
      <output data-testid="stops-state">{JSON.stringify(towns)}</output>
      <output data-testid="search">{sent}</output>
      <output data-testid="search-state">{JSON.stringify({ town, search, picky })}</output>
      <output data-testid="paged-state">
        {JSON.stringify({ count: paged.shown.length, asked: paged.asked })}
      </output>
    </section>
  )
}
