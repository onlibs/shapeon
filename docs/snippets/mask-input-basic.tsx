import { Field } from '@shapeon/react/field'
import { MaskInput } from '@shapeon/react/mask-input'
import { useState } from 'react'

export function Phone() {
  const [phone, setPhone] = useState<string | null>('')
  return (
    <div>
      <Field label="Phone" description="A number in Uzbekistan.">
        <MaskInput
          mask="+998 (##) ###-##-##"
          name="phone"
          placeholder="+998 (__) ___-__-__"
          value={phone}
          onValueChange={setPhone}
        />
      </Field>
      <output>value: {JSON.stringify(phone)}</output>
    </div>
  )
}
