import { Carousel } from '@shapeon/react/carousel'
import type { CSSProperties } from 'react'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]

// In a page, leave the gutter out: the row goes on to the screen's edges. Here it stops at the
// edges of the example's box.
const box = { '--shapeon-carousel-gutter': '24px' } as CSSProperties

export function Offers() {
  return (
    <Carousel
      aria-label="Offers of the week"
      items={slides}
      slidesPerPage={2}
      spacing={16}
      loop="infinite"
      data-bleed
      data-fade
      style={box}
      renderItem={(item) => (
        <div className="slide" style={{ background: item.color }}>
          {item.title}
        </div>
      )}
    />
  )
}
