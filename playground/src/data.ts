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

/** Numeric values and an extra field, as they come from a database. */
export const cities: City[] = [
  { value: 1, label: 'Toshkent', region: 'Markaz' },
  { value: 2, label: 'Samarqand', region: 'Zarafshon' },
  { value: 3, label: 'Buxoro', region: 'Zarafshon' },
  { value: 4, label: 'Xiva', region: 'Xorazm', disabled: true },
  { value: 5, label: 'Nukus', region: 'Qoraqalpogʻiston' },
]

/** Uzbek names, written with the different apostrophes that people type. */
export const regions = [
  { value: 'an', label: 'Andijon' },
  { value: 'fg', label: 'Fargʻona' },
  { value: 'nm', label: 'Namangan' },
  { value: 'qq', label: "Qoraqalpog'iston" },
  { value: 'sx', label: 'Surxondaryo' },
]

export const langs = [
  { value: 'uz', label: 'Oʻzbekcha' },
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
]

export const years: { value: number; label: string }[] = Array.from({ length: 100 }, (_, i) => ({
  value: 2026 - i,
  label: String(2026 - i),
}))

/** A long list, drawn in part with `virtual`. */
export const manyItems: { value: number; label: string }[] = Array.from(
  { length: 5000 },
  (_, i) => ({
    value: i + 1,
    label: `Item ${i + 1}`,
  }),
)

export const plans = [
  { value: 1, label: 'Free', price: 0 },
  { value: 2, label: 'Team', price: 20 },
  { value: 3, label: 'Custom plan', price: 99, disabled: true },
  { value: 4, label: 'Big Team', price: 50 },
]

export const tasks = ['Read', 'Write', 'Test']

/** Numbers for values, and one that cannot be ticked. */
export const days = [
  { value: 1, label: 'Mon' },
  { value: 2, label: 'Tue' },
  { value: 3, label: 'Wed', disabled: true },
  { value: 4, label: 'Thu' },
]

export const chores = ['Cook', 'Clean', 'Shop']

export const actions = [
  { value: 'new', label: 'New file' },
  { value: 'rename', label: 'Rename' },
  { value: 'archive', label: 'Archive', disabled: true },
  { value: 'remove', label: 'Remove', danger: true },
]

/** Answers after a moment: no at first, yes after that. */
export function slowAnswers(): () => Promise<boolean> {
  let calls = 0
  return () =>
    new Promise((resolve) => {
      const done = () => resolve(++calls > 1)
      // A test that holds the answers lets each one go itself, with a `playground:answer` event:
      // a busy computer then cannot end the work before the test is done with what happens while
      // it works.
      if ((window as { holdAnswers?: boolean }).holdAnswers)
        window.addEventListener('playground:answer', done, { once: true })
      else setTimeout(done, 400)
    })
}

/** Work that succeeds at first and fails after that. */
export function slowWork(): () => Promise<number> {
  let calls = 0
  return () =>
    new Promise((resolve, reject) => {
      const call = ++calls
      const done = () => (call === 1 ? resolve(call) : reject(new Error('No connection')))
      // Held as `slowAnswers` are: the test lets the work end with a `playground:answer` event.
      if ((window as { holdAnswers?: boolean }).holdAnswers)
        window.addEventListener('playground:answer', done, { once: true })
      else setTimeout(done, 400)
    })
}

/** Tabs with numbers for values and an extra field. */
export const steps = [
  { value: 1, label: 'First', content: 'First panel', count: 3 },
  { value: 2, label: 'Second', content: 'Second panel', count: 0 },
  { value: 3, label: 'Third', content: 'Third panel', count: 5, disabled: true },
  { value: 4, label: 'Fourth', content: 'Fourth panel', count: 1 },
]

export const questions = [
  { value: 1, label: 'Delivery', content: 'Two days' },
  { value: 2, label: 'Payment', content: 'By card' },
  { value: 'gone', label: 'Gone', content: 'Never', disabled: true },
  { value: 3, label: 'Return', content: 'Fourteen days' },
]

export const photo =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='
/** A drawing without a size of its own. */
export const drawing =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 1 1'%3E%3Cpath d='M0 0h1v1H0z'/%3E%3C/svg%3E"
/** Loads, but is no picture. */
export const brokenPhoto = 'data:image/png;base64,AAAA'

/** Orders for the data table: twelve, so that five on a page make three pages. */
export const orders = [
  { id: 1, customer: 'Ali Valiyev', city: 'Toshkent', total: 120 },
  { id: 2, customer: 'Oʻrol Karimov', city: 'Buxoro', total: 45 },
  { id: 3, customer: 'Dilnoza Rahimova', city: 'Samarqand', total: 310 },
  { id: 4, customer: 'Jasur Tursunov', city: 'Toshkent', total: 80 },
  { id: 5, customer: 'Nigora Aliyeva', city: 'Xiva', total: 15 },
  { id: 6, customer: 'Bekzod Qodirov', city: 'Nukus', total: 260 },
  { id: 7, customer: 'Malika Usmonova', city: 'Toshkent', total: 95 },
  { id: 8, customer: 'Sardor Ergashev', city: 'Buxoro', total: 175 },
  { id: 9, customer: 'Zarina Nazarova', city: 'Samarqand', total: 60 },
  { id: 10, customer: 'Otabek Yusupov', city: 'Andijon', total: 420 },
  { id: 11, customer: 'Feruza Mirzayeva', city: 'Toshkent', total: 35 },
  { id: 12, customer: 'Ulugʻbek Hasanov', city: 'Fargʻona', total: 150 },
]

type Order = (typeof orders)[number]
const orderColumns: DataTableColumn<Order>[] = [
  { key: 'customer', sortable: true },
  { key: 'city', sortable: true },
  { key: 'total', sortable: true },
]

/** A page of the orders that match a query, from a pretend server, after a moment. */
export function ordersFrom(
  query: Partial<DataTableQuery>,
  signal: AbortSignal,
): Promise<{ rows: Order[]; total: number }> {
  return new Promise((done, fail) => {
    const timer = setTimeout(() => {
      const { rows, total } = dataTableRows(orders, orderColumns, dataTableQuery(query))
      done({ rows, total })
    }, 150)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      fail(signal.reason)
    })
  })
}

let many: Order[] | undefined
/** A hundred thousand orders, for a virtual table: made once, when first asked for. */
export function manyOrders(): Order[] {
  many ??= Array.from({ length: 100_000 }, (_, at) => {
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

/** An item of an address: a region, a district or a mahalla. */
export interface Place {
  value: string
  label: string
  disabled?: boolean
  children?: Place[]
  branch?: boolean
}

/** Regions, their districts and mahallas, as a tree the app has whole. */
export const addresses: Place[] = [
  {
    value: 'tashkent',
    label: 'Toshkent',
    children: [
      {
        value: 'chilanzar',
        label: 'Chilonzor',
        children: [
          { value: 'ch-1', label: '1-mavze' },
          { value: 'ch-2', label: '2-mavze', disabled: true },
          { value: 'ch-oz', label: 'Oʻzbekiston' },
        ],
      },
      { value: 'yunusabad', label: 'Yunusobod', children: [{ value: 'yu-4', label: '4-mavze' }] },
      { value: 'mirzo', label: 'Mirzo Ulugʻbek' },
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
  {
    value: 'khorezm',
    label: 'Xorazm',
    disabled: true,
    children: [{ value: 'khiva', label: 'Xiva' }],
  },
  { value: 'navoi', label: 'Navoiy', children: [] },
]

/** Regions whose districts come from a pretend server. */
export const lazyRegions: Place[] = [
  { value: 'fergana', label: 'Fargʻona', branch: true },
  { value: 'namangan', label: 'Namangan', branch: true },
  { value: 'syrdarya', label: 'Sirdaryo', branch: true },
]

const districts: Record<string, Place[]> = {
  fergana: [
    { value: 'kokand', label: 'Qoʻqon' },
    { value: 'margilan', label: 'Margʻilon' },
  ],
  namangan: [
    { value: 'chust', label: 'Chust' },
    { value: 'pop', label: 'Pop' },
  ],
  syrdarya: [{ value: 'gulistan', label: 'Guliston' }],
}

let syrdaryaAsked = 0

/**
 * The districts of a region, from a pretend server after a moment; ends early when `signal` does.
 * Sirdaryo fails the first time it is asked, and loads the next.
 */
export function loadPlaces(item: Place, { signal }: { signal: AbortSignal }): Promise<Place[]> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      if (item.value === 'syrdarya' && syrdaryaAsked++ === 0) reject(new Error('down'))
      else resolve(districts[item.value] ?? [])
    }, 300)
    signal.addEventListener('abort', () => {
      clearTimeout(timer)
      reject(new DOMException('Aborted', 'AbortError'))
    })
  })
}
