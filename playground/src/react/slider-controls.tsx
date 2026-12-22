import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import {
  Slider,
  SliderControl,
  SliderLabel,
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
  SliderValueText,
} from '@shapeon/react/slider'
import { useState } from 'react'

const uzs = { style: 'currency', currency: 'UZS', maximumFractionDigits: 0 } as const

export function Sliders() {
  const [sent, setSent] = useState('')
  const [volume, setVolume] = useState(30)
  const [ended, setEnded] = useState<number | number[] | null>(null)
  return (
    <section aria-label="Sliders">
      <h2>Slider</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Volume" description="From 0 to 100.">
          <Slider name="volume" value={volume} onValueChange={setVolume} showValue />
        </Field>
        <Field label="Price">
          <Slider
            name="price"
            defaultValue={[100000, 400000]}
            max={500000}
            step={10000}
            largeStep={100000}
            formatOptions={uzs}
            marks={[0, 250000, 500000]}
            showValue
            onValueChangeEnd={setEnded}
          />
        </Field>
        <Slider aria-label="Locked" name="locked" defaultValue={7} max={10} readOnly />
        <Slider aria-label="Off" name="off" defaultValue={2} max={10} disabled />
        <SliderRoot name="parts" defaultValue={0.4} max={1} step={0.1} orientation="vertical">
          <SliderLabel>Parts</SliderLabel>
          <SliderControl>
            <SliderTrack>
              <SliderRange />
            </SliderTrack>
            <SliderThumb index={0} />
          </SliderControl>
          <SliderValueText />
        </SliderRoot>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button onClick={() => setVolume(80)}>Loud</Button>
        </div>
      </form>
      <output data-testid="sliders">{sent}</output>
      <output data-testid="sliders-state">{JSON.stringify({ volume, ended })}</output>
    </section>
  )
}
