import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import { PinInput } from '@shapeon/react/pin-input'
import { useState } from 'react'

export function Codes() {
  const [sent, setSent] = useState('')
  const [code, setCode] = useState('')
  const [complete, setComplete] = useState(false)
  const [plain, setPlain] = useState('')
  return (
    <section aria-label="Codes">
      <h2>PinInput</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Code" description="From the SMS.">
          <PinInput
            name="code"
            otp
            required
            onValueChange={(value, details) => {
              setCode(value)
              setComplete(details.complete)
            }}
          />
        </Field>
        <PinInput label="Key" name="key" count={3} type="alphanumeric" mask defaultValue="ab1" />
        {/* The app takes no zero. */}
        <PinInput
          label="No zeros"
          name="plain"
          count={3}
          value={plain}
          onValueChange={(value) => {
            if (!value.includes('0')) setPlain(value)
          }}
        />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="codes">{sent}</output>
      <output data-testid="codes-state">{JSON.stringify({ code, complete, plain })}</output>
    </section>
  )
}
