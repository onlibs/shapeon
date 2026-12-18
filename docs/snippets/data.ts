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
