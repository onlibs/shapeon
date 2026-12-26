import { Carousel } from '@shapeon/react/carousel'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]

export function News() {
  return (
    <Carousel
      aria-label="News"
      items={slides}
      orientation="vertical"
      slidesPerPage={2}
      spacing={12}
      renderItem={(item) => (
        <div className="slide tall" style={{ background: item.color }}>
          {item.title}
        </div>
      )}
    />
  )
}
