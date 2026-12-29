import {
  type DataTableColumn,
  type DataTableQuery,
  dataTableQuery,
  dataTableRows,
} from '@shapeon/core'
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

export interface Order {
  id: number
  customer: string
  city: string
  total: number
}

/** Orders for the data table: twelve, so that five on a page make three pages. */
export const orders: Order[] = [
  { id: 1, customer: 'Ali Valiyev', city: 'Tashkent', total: 120 },
  { id: 2, customer: 'Oʻrol Karimov', city: 'Bukhara', total: 45 },
  { id: 3, customer: 'Dilnoza Rahimova', city: 'Samarkand', total: 310 },
  { id: 4, customer: 'Jasur Tursunov', city: 'Tashkent', total: 80 },
  { id: 5, customer: 'Nigora Aliyeva', city: 'Khiva', total: 15 },
  { id: 6, customer: 'Bekzod Qodirov', city: 'Nukus', total: 260 },
  { id: 7, customer: 'Malika Usmonova', city: 'Tashkent', total: 95 },
  { id: 8, customer: 'Sardor Ergashev', city: 'Bukhara', total: 175 },
  { id: 9, customer: 'Zarina Nazarova', city: 'Samarkand', total: 60 },
  { id: 10, customer: 'Otabek Yusupov', city: 'Andijan', total: 420 },
  { id: 11, customer: 'Feruza Mirzayeva', city: 'Tashkent', total: 35 },
  { id: 12, customer: 'Ulugʻbek Hasanov', city: 'Fergana', total: 150 },
]

const orderColumns: DataTableColumn<Order>[] = [
  { key: 'customer', sortable: true },
  { key: 'city', sortable: true },
  { key: 'total', sortable: true },
]

/**
 * A page of the orders that match a query, from a pretend server, after a moment; ends early when
 * `signal` does. The server runs the same `dataTableRows` as the browser, as Node can.
 */
export function ordersFrom(
  query: Partial<DataTableQuery>,
  signal: AbortSignal,
): Promise<{ rows: Order[]; total: number }> {
  return new Promise((done, fail) => {
    const timer = setTimeout(() => {
      const { rows, total } = dataTableRows(orders, orderColumns, dataTableQuery(query))
      done({ rows, total })
    }, 400)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      fail(signal.reason)
    })
  })
}

let many: Order[] | undefined
/** Ten thousand orders, for a virtual table: made once, when first asked for. */
export function manyOrders(): Order[] {
  many ??= Array.from({ length: 10_000 }, (_, at) => {
    const like = orders[at % orders.length] as Order
    return {
      id: at + 1,
      customer: `${like.customer} ${at + 1}`,
      city: like.city,
      total: (at * 37) % 1000,
    }
  })
  return many
}

/** A region, a district or a mahalla. */
export interface Address {
  value: string
  label: string
  disabled?: boolean
  children?: Address[]
  /** Its districts come from the server when it opens. */
  branch?: boolean
}

/** Regions, their districts and mahallas, as a tree the app has whole. */
export const addresses: Address[] = [
  {
    value: 'tashkent',
    label: 'Toshkent',
    children: [
      {
        value: 'chilanzar',
        label: 'Chilonzor',
        children: [
          { value: 'ch-1', label: '1-mavze' },
          { value: 'ch-oz', label: 'Oʻzbekiston' },
        ],
      },
      { value: 'yunusabad', label: 'Yunusobod' },
    ],
  },
  {
    value: 'samarkand',
    label: 'Samarqand',
    children: [
      { value: 'urgut', label: 'Urgut' },
      { value: 'pastdargom', label: 'Pastdargʻom' },
    ],
  },
  { value: 'khorezm', label: 'Xorazm', disabled: true, children: [] },
]

/** Regions whose districts come from a server. */
export const lazyRegions: Address[] = [
  { value: 'fergana', label: 'Fargʻona', branch: true },
  { value: 'namangan', label: 'Namangan', branch: true },
]

const districts: Record<string, Address[]> = {
  fergana: [
    { value: 'kokand', label: 'Qoʻqon' },
    { value: 'margilan', label: 'Margʻilon' },
  ],
  namangan: [
    { value: 'chust', label: 'Chust' },
    { value: 'pop', label: 'Pop' },
  ],
}

/** The districts of a region, from a pretend server after a moment; ends early when `signal` does. */
export function loadDistricts(
  item: Address,
  { signal }: { signal: AbortSignal },
): Promise<Address[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => resolve(districts[item.value] ?? []), 400)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}
