import { CascadeSelect } from '@shapeon/react/cascade-select'
import { Field } from '@shapeon/react/field'
import { useState } from 'react'
import { lazyRegions, loadDistricts } from './data'

export function Delivery() {
  const [place, setPlace] = useState<string[] | null>(null)
  return (
    <div>
      <Field label="Delivery">
        <CascadeSelect
          name="delivery"
          items={lazyRegions}
          loadChildren={loadDistricts}
          value={place}
          onValueChange={setPlace}
        />
      </Field>
      <output>value: {JSON.stringify(place)}</output>
    </div>
  )
}
