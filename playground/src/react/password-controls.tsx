import { Field } from '@shapeon/react/field'
import {
  PasswordInput,
  PasswordInputInput,
  PasswordInputRoot,
  PasswordInputToggle,
} from '@shapeon/react/password-input'
import { ShapeonProvider, uz } from '@shapeon/react/texts'
import { type FormEvent, useState } from 'react'

export function Passwords() {
  const [sent, setSent] = useState('')
  const [code, setCode] = useState('')
  const [shown, setShown] = useState(false)
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setSent(String(new FormData(event.currentTarget).get('password') ?? ''))
  }
  return (
    <section aria-label="Passwords">
      <h2>PasswordInput</h2>
      <form aria-label="Sign in" onSubmit={send}>
        <Field label="Password" description="At least 8 characters.">
          <PasswordInput name="password" defaultValue="secret-1" />
        </Field>
        <PasswordInput
          aria-label="Code"
          autoComplete="new-password"
          value={code}
          onValueChange={setCode}
          visible={shown}
          onVisibleChange={setShown}
        />
        <button type="submit">Sign in</button>
        <button type="reset">Reset sign in</button>
      </form>
      <PasswordInputRoot disabled>
        <PasswordInputInput aria-label="Locked" />
        <PasswordInputToggle />
      </PasswordInputRoot>
      <ShapeonProvider texts={uz}>
        <PasswordInput aria-label="Parol" />
      </ShapeonProvider>
      <output data-testid="password-sent">{sent}</output>
      <output data-testid="code">{`${code}|${shown}`}</output>
    </section>
  )
}
