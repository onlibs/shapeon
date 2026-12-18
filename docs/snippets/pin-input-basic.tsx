import { Field } from '@shapeon/react/field'
import { PinInput } from '@shapeon/react/pin-input'
import { useState } from 'react'

export function SmsCode() {
  const [code, setCode] = useState('')
  const [complete, setComplete] = useState(false)
  return (
    <div>
      <Field label="Code" description="The 6 digits from the SMS.">
        <PinInput
          name="code"
          count={6}
          otp
          value={code}
          onValueChange={(value, details) => {
            setCode(value)
            setComplete(details.complete)
          }}
        />
      </Field>
      <output>
        value: {JSON.stringify(code)}, complete: {String(complete)}
      </output>
    </div>
  )
}
