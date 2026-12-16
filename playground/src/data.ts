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

export const langs = [
  { value: 'uz', label: 'Oʻzbekcha' },
  { value: 'en', label: 'English' },
  { value: 'ru', label: 'Русский' },
]

export const years: { value: number; label: string }[] = Array.from({ length: 100 }, (_, i) => ({
  value: 2026 - i,
  label: String(2026 - i),
}))

export const plans = [
  { value: 1, label: 'Free', price: 0 },
  { value: 2, label: 'Team', price: 20 },
  { value: 3, label: 'Custom plan', price: 99, disabled: true },
  { value: 4, label: 'Big Team', price: 50 },
]

export const tasks = ['Read', 'Write', 'Test']
