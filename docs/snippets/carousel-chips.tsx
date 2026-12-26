import { Carousel } from '@shapeon/react/carousel'

const categories = [
  'Phones',
  'Laptops',
  'Tablets',
  'Watches',
  'Headphones',
  'Cameras',
  'Speakers',
  'Consoles',
  'Monitors',
  'Keyboards',
  'Printers',
  'Chargers',
]

export function Categories() {
  return (
    <Carousel
      aria-label="Categories"
      items={categories}
      spacing={8}
      autoSize
      indicators={false}
      data-fade
      renderItem={(item) => (
        <button type="button" className="chip">
          {item}
        </button>
      )}
    />
  )
}
