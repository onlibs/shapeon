import { Button } from '@shapeon/react/button'
import { Timer, TimerArea, TimerItem, TimerRoot } from '@shapeon/react/timer'
import { useState } from 'react'

export function Timers() {
  const [done, setDone] = useState(0)
  const [ticks, setTicks] = useState<number[]>([])
  const [start, setStart] = useState(3000)
  return (
    <section aria-label="Timers">
      <h2>Timer</h2>
      <div data-testid="countdown">
        <Timer
          countdown
          startMs={start}
          controls
          onTick={(value) => setTicks((list) => [...list, value])}
          onComplete={() => setDone((count) => count + 1)}
        />
      </div>
      <div data-testid="stopwatch">
        <Timer controls />
      </div>
      <div data-testid="long">
        <Timer countdown startMs={93_784_000} />
      </div>
      <div data-testid="broken">
        <Timer countdown startMs={-5} interval={0} />
      </div>
      <TimerRoot startMs={65_000} data-testid="parts">
        <TimerArea>
          <TimerItem unit="minutes" /> min <TimerItem unit="seconds" /> s
        </TimerArea>
      </TimerRoot>
      <div className="row">
        <Button onClick={() => setStart(10_000)}>Ten seconds</Button>
      </div>
      <output data-testid="timers-state">{JSON.stringify({ done, ticks, start })}</output>
    </section>
  )
}
