import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import { useState } from 'react'

export function EmailField() {
  const [email, setEmail] = useState('')
  const [touched, setTouched] = useState(false)
  const error = touched && !email.includes('@') ? 'Enter an email with @' : undefined
  return (
    <Field label="Email" description="We never share it." error={error} required>
      <Input
        type="email"
        name="email"
        value={email}
        onValueChange={setEmail}
        onBlur={() => setTouched(true)}
      />
    </Field>
  )
}
