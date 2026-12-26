import { Button } from '@shapeon/react/button'
import { Carousel } from '@shapeon/react/carousel'
import { useState } from 'react'

const slides = ['Slide 1', 'Slide 2', 'Slide 3', 'Slide 4', 'Slide 5']
const slide = (item: string) => <div className="slide">{item}</div>

export function Carousels() {
  const [page, setPage] = useState(0)
  const [late, setLate] = useState<string[]>([])
  return (
    <section aria-label="Carousels">
      <h2>Carousel</h2>
      <Carousel
        aria-label="Infinite"
        items={slides}
        renderItem={slide}
        slidesPerPage={2}
        spacing={12}
        loop="infinite"
      />
      <Carousel
        aria-label="Rewind"
        items={slides}
        renderItem={slide}
        slidesPerPage={2}
        spacing={12}
        loop="rewind"
      />
      <Carousel aria-label="Bounded" items={slides} renderItem={slide} slidesPerPage={2} />
      <Carousel
        aria-label="Autoplay"
        items={slides}
        renderItem={slide}
        autoplay={{ delay: 60_000 }}
      />
      <Carousel
        aria-label="Right to left"
        items={slides}
        renderItem={slide}
        slidesPerPage={2}
        loop="infinite"
        dir="rtl"
      />
      <Carousel
        aria-label="Column"
        items={slides}
        renderItem={slide}
        orientation="vertical"
        loop="infinite"
      />
      <Carousel
        aria-label="Broken"
        items={slides}
        renderItem={slide}
        slidesPerPage={-3}
        slidesPerMove={Number.NaN}
        spacing="red; color: blue"
        padding="url(x)"
      />
      <Carousel
        aria-label="Controlled"
        items={slides}
        renderItem={slide}
        page={page}
        onPageChange={setPage}
      />
      <Carousel aria-label="Late" items={late} renderItem={slide} slidesPerPage={2} />
      <div className="row">
        <Button onClick={() => setPage(4)}>Last slide</Button>
        <Button onClick={() => setLate(slides)}>Load slides</Button>
      </div>
      <output data-testid="carousels-state">{JSON.stringify({ page })}</output>
    </section>
  )
}
