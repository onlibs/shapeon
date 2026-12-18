import { Switch } from '@shapeon/react/switch'
import { useState } from 'react'

export function Alerts() {
  const [on, setOn] = useState(true)
  return (
    <div>
      <Switch name="alerts" checked={on} onCheckedChange={setOn}>
        Email me about new orders
      </Switch>
      <output>{on ? 'on' : 'off'}</output>
    </div>
  )
}
