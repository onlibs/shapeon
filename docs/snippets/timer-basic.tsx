import { Button } from '@shapeon/react/button'
import { Timer } from '@shapeon/react/timer'
import { useState } from 'react'

export function SendAgain() {
  const [waiting, setWaiting] = useState(true)
  return waiting ? (
    <p>
      Send the code again in{' '}
      <Timer countdown startMs={30_000} autoStart onComplete={() => setWaiting(false)} />
    </p>
  ) : (
    <Button onClick={() => setWaiting(true)}>Send the code again</Button>
  )
}
