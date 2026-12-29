import { CascadeSelect } from '@shapeon/react/cascade-select'
import { Field } from '@shapeon/react/field'
import { useState } from 'react'
import { addresses } from './data'

export function Address() {
  const [address, setAddress] = useState<string[] | null>(['tashkent', 'chilanzar', 'ch-1'])
  return (
    <div>
      <Field label="Address">
        <CascadeSelect
          name="address"
          items={addresses}
          value={address}
          onValueChange={setAddress}
          searchable
          clearable
        />
      </Field>
      <output>value: {JSON.stringify(address)}</output>
    </div>
  )
}
