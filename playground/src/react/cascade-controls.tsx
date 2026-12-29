import { Button } from '@shapeon/react/button'
import { CascadeSelect } from '@shapeon/react/cascade-select'
import { Field } from '@shapeon/react/field'
import { useState } from 'react'
import { addresses, lazyRegions, loadPlaces } from '../data'

export function Cascades() {
  const [sent, setSent] = useState('')
  const [address, setAddress] = useState<string[] | null>(null)
  const [delivery, setDelivery] = useState<string[] | null>(null)
  return (
    <section aria-label="Cascades">
      <h2>CascadeSelect</h2>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          setSent(JSON.stringify([...new FormData(event.currentTarget)]))
        }}
      >
        <Field label="Address" description="A region, a district, then a mahalla.">
          <CascadeSelect
            name="address"
            required
            searchable
            clearable
            items={addresses}
            value={address}
            onValueChange={setAddress}
          />
        </Field>
        <Field label="Area">
          <CascadeSelect name="area" anyLevel items={addresses} defaultValue={['samarkand']} />
        </Field>
        <Field label="Delivery">
          <CascadeSelect
            name="delivery"
            items={lazyRegions}
            loadChildren={loadPlaces}
            value={delivery}
            onValueChange={setDelivery}
          />
        </Field>
        <Field label="Saved place">
          <CascadeSelect
            name="saved"
            items={lazyRegions}
            loadChildren={loadPlaces}
            defaultValue={['namangan', 'chust']}
          />
        </Field>
        <div className="row">
          <Button type="submit">Send</Button>
          <Button type="reset">Reset</Button>
        </div>
      </form>
      <Field label="Fixed place">
        <CascadeSelect items={addresses} defaultValue={['tashkent', 'mirzo']} readOnly />
      </Field>
      <Field label="Closed place">
        <CascadeSelect items={addresses} defaultValue={['tashkent', 'mirzo']} disabled />
      </Field>
      <output data-testid="cascades">{sent}</output>
      <output data-testid="cascades-state">{JSON.stringify({ address, delivery })}</output>
    </section>
  )
}
