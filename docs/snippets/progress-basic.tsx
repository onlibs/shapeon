import { Button } from '@shapeon/react/button'
import { Progress } from '@shapeon/react/progress'
import { useState } from 'react'

export function Upload() {
  const [sent, setSent] = useState(1)
  return (
    <div className="stack">
      <Progress label="Upload" value={sent} max={4} valueText="{value} of {max} files" />
      <Progress aria-label="Loading" />
      <div className="row">
        <Button onClick={() => setSent((n) => Math.min(n + 1, 4))}>Send a file</Button>
        <Button onClick={() => setSent(0)}>Start again</Button>
      </div>
    </div>
  )
}
