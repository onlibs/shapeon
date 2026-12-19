export interface City {
  value: number
  label: string
  region: string
  disabled?: boolean
}

export const cities: City[] = [
  { value: 1, label: 'Toshkent', region: 'Toshkent' },
  { value: 2, label: 'Samarqand', region: 'Samarqand' },
  { value: 3, label: 'Buxoro', region: 'Buxoro' },
  { value: 4, label: 'Xiva', region: 'Xorazm', disabled: true },
  { value: 5, label: 'Nukus', region: 'Qoraqalpogʻiston' },
]

export const days = [
  { value: 1, label: 'Monday' },
  { value: 2, label: 'Tuesday' },
  { value: 3, label: 'Wednesday' },
  { value: 4, label: 'Thursday' },
  { value: 5, label: 'Friday' },
]

export const deliveries = [
  { value: 'pickup', label: 'Pick up', price: 0 },
  { value: 'courier', label: 'Courier', price: 5 },
  { value: 'express', label: 'Express', price: 12, disabled: true },
]

/** A pretend server: the cities that start with the text, after a moment. */
export function findCities(text: string): Promise<City[]> {
  const wanted = text.trim().toLowerCase()
  return new Promise((done) =>
    setTimeout(
      () => done(cities.filter((city) => city.label.toLowerCase().startsWith(wanted))),
      400,
    ),
  )
}

export interface Place {
  value: number
  label: string
}

/** A hundred places on a pretend server. */
export const places: Place[] = Array.from({ length: 100 }, (_, index) => ({
  value: index + 1,
  label: `Place ${index + 1}`,
}))

/**
 * The twenty places after the first `count` of those that have `text` in their name, after a
 * moment. Ends early when `signal` does.
 */
export function placesAfter(
  count: number,
  text: string,
  signal: AbortSignal,
): Promise<{ items: Place[]; hasMore: boolean }> {
  const found = places.filter((place) => place.label.toLowerCase().includes(text.toLowerCase()))
  return new Promise((done, fail) => {
    const timer = setTimeout(
      () => done({ items: found.slice(count, count + 20), hasMore: count + 20 < found.length }),
      600,
    )
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      fail(signal.reason)
    })
  })
}
