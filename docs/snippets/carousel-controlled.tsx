import { Button } from '@shapeon/react/button'
import {
  CarouselItem,
  CarouselItemGroup,
  CarouselProgressText,
  CarouselRoot,
} from '@shapeon/react/carousel'
import { useState } from 'react'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]

export function Offers() {
  const [page, setPage] = useState(0)
  return (
    <CarouselRoot aria-label="Offers" count={slides.length} page={page} onPageChange={setPage}>
      <CarouselItemGroup>
        {slides.map((slide, index) => (
          <CarouselItem key={slide.title} index={index}>
            <div className="slide" style={{ background: slide.color }}>
              {slide.title}
            </div>
          </CarouselItem>
        ))}
      </CarouselItemGroup>
      <p>
        <CarouselProgressText /> ·{' '}
        <Button data-size="sm" onClick={() => setPage(0)}>
          First
        </Button>
        <Button data-size="sm" onClick={() => setPage(slides.length - 1)}>
          Last
        </Button>
      </p>
    </CarouselRoot>
  )
}
