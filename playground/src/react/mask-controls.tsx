import { Button } from '@shapeon/react/button'
import { Field } from '@shapeon/react/field'
import { MaskInput } from '@shapeon/react/mask-input'
import { useState } from 'react'

export function Masks() {
  const [sent, setSent] = useState('')
  const [code, setCode] = useState('')
  const [complete, setComplete] = useState(false)
  return (
    <section aria-label="Masks">
      <h2>MaskInput</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Phone" description="A number in Uzbekistan.">
          <MaskInput
            mask="+998 (##) ###-##-##"
            name="phone"
            placeholder="+998 (__) ___-__-__"
            required
          />
        </Field>
        <MaskInput
          aria-label="Card"
          mask="#### #### #### ####"
          name="card"
          defaultValue="4242424242424242"
        />
        {/* The app writes the letters in capitals. */}
        <MaskInput
          aria-label="Code"
          mask="AA-####"
          name="code"
          value={code}
          onValueChange={(value, details) => {
            setCode(value.toUpperCase())
            setComplete(details.complete)
          }}
        />
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <output data-testid="masks">{sent}</output>
      <output data-testid="masks-state">{JSON.stringify({ code, complete })}</output>
    </section>
  )
}
