import { MultiSelect } from '@shapeon/react/multi-select'
import { Select } from '@shapeon/react/select'
import { useState } from 'react'

const spots = Array.from({ length: 60 }, (_, index) => ({
  value: index + 1,
  label: `Spot ${index + 1}`,
}))

/** Spots from a "server", twenty at a time, after a moment. */
function usePages() {
  const [shown, setShown] = useState(spots.slice(0, 20))
  const [loading, setLoading] = useState(false)
  const [asked, setAsked] = useState(0)
  const more = ({ signal }: { signal: AbortSignal }) => {
    setLoading(true)
    setAsked((count) => count + 1)
    const timer = setTimeout(() => {
      setShown((now) => spots.slice(0, now.length + 20))
      setLoading(false)
    }, 200)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      setLoading(false)
    })
  }
  return { shown, loading, asked, more, hasMore: shown.length < spots.length }
}

export function Pages() {
  const one = usePages()
  const many = usePages()
  return (
    <section aria-label="Pages">
      <h2>Long lists</h2>
      <Select
        label="One spot"
        name="spot"
        items={one.shown}
        loading={one.loading}
        hasMore={one.hasMore}
        onLoadMore={one.more}
        renderLoading={() => <span data-testid="spot-spinner">Loading more…</span>}
      />
      <MultiSelect
        label="Many spots"
        name="spots"
        items={many.shown}
        loading={many.loading}
        hasMore={many.hasMore}
        onLoadMore={many.more}
      />
      <output data-testid="pages-state">
        {JSON.stringify({
          one: [one.shown.length, one.asked],
          many: [many.shown.length, many.asked],
        })}
      </output>
    </section>
  )
}
