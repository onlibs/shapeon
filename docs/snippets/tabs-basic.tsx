import { Tabs } from '@shapeon/react/tabs'

const sections = [
  { value: 'details', label: 'Details', content: 'Size, colour and weight.' },
  { value: 'reviews', label: 'Reviews', content: 'What buyers say.' },
  { value: 'delivery', label: 'Delivery', content: 'Two days in Tashkent.' },
]

export function Product() {
  return <Tabs aria-label="Product" items={sections} />
}
