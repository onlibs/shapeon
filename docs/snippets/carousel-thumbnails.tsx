import {
  CarouselControl,
  CarouselIndicator,
  CarouselIndicatorGroup,
  CarouselItem,
  CarouselItemGroup,
  CarouselNextTrigger,
  CarouselPrevTrigger,
  CarouselRoot,
} from '@shapeon/react/carousel'

const slides = [
  { title: 'New collection', color: 'linear-gradient(135deg, #f97316, #db2777)' },
  { title: 'Free delivery', color: 'linear-gradient(135deg, #0ea5e9, #6366f1)' },
  { title: '20% off', color: 'linear-gradient(135deg, #22c55e, #0d9488)' },
  { title: 'Gift cards', color: 'linear-gradient(135deg, #a855f7, #ec4899)' },
  { title: 'Product of the week', color: 'linear-gradient(135deg, #eab308, #f97316)' },
]

export function Gallery() {
  return (
    <CarouselRoot aria-label="Photos of the product" count={slides.length}>
      <CarouselItemGroup>
        {slides.map((slide, index) => (
          <CarouselItem key={slide.title} index={index}>
            <div className="slide" style={{ background: slide.color }}>
              {slide.title}
            </div>
          </CarouselItem>
        ))}
      </CarouselItemGroup>
      <CarouselControl>
        <CarouselPrevTrigger />
        <CarouselIndicatorGroup>
          {slides.map((slide, index) => (
            <CarouselIndicator key={slide.title} page={index}>
              <span className="thumb" style={{ background: slide.color }} />
            </CarouselIndicator>
          ))}
        </CarouselIndicatorGroup>
        <CarouselNextTrigger />
      </CarouselControl>
    </CarouselRoot>
  )
}
