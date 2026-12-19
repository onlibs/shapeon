import { Combobox } from '@shapeon/react/combobox'
import { useState } from 'react'
import { type Place, places, placesAfter } from './data'

export function Pages() {
  const [shown, setShown] = useState<Place[]>(() => places.slice(0, 20))
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [hasMore, setHasMore] = useState(true)
  // One page of the places with the text, after those already shown.
  const load = async (after: Place[], typed: string, signal: AbortSignal) => {
    setLoading(true)
    try {
      const page = await placesAfter(after.length, typed, signal)
      setShown([...after, ...page.items])
      setHasMore(page.hasMore)
    } catch {
      // Ended by a newer search: its answer is not needed.
    } finally {
      if (!signal.aborted) setLoading(false)
    }
  }
  return (
    <Combobox
      label="Place"
      name="place"
      items={shown}
      filter={false}
      loading={loading}
      hasMore={hasMore}
      onSearchChange={(typed, { signal }) => {
        setText(typed)
        load([], typed, signal)
      }}
      onLoadMore={({ signal }) => load(shown, text, signal)}
      renderLoading={() => (
        <>
          <span className="spinner" aria-hidden="true" /> Loading more…
        </>
      )}
    />
  )
}
