import { Field } from '@shapeon/react/field'
import { PasswordInput } from '@shapeon/react/password-input'

export function NewPassword() {
  return (
    <Field label="New password" description="At least 8 characters.">
      <PasswordInput name="password" autoComplete="new-password" minLength={8} required />
    </Field>
  )
}
