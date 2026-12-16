import { Button } from '@shapeon/react/button'
import { Dialog, DialogClose } from '@shapeon/react/dialog'
import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import { SelectContent, SelectLabel, SelectRoot, SelectTrigger } from '@shapeon/react/select'

const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
]

// A server component: no 'use client' here, and the parts work as they are.
export default function Page() {
  return (
    <main>
      <h1>Next.js</h1>
      <Field label="Email" description="We never share it." error="Enter a valid email">
        <Input name="email" />
      </Field>
      <SelectRoot items={cities} defaultValue={2} name="city">
        <SelectLabel>City</SelectLabel>
        <SelectTrigger />
        <SelectContent />
      </SelectRoot>
      <Dialog trigger="Open" title="Server title" description="From the server.">
        <DialogClose>Close</DialogClose>
      </Dialog>
      <Dialog defaultOpen modal={false} title="Open at first" />
      <Button loading>Saving</Button>
    </main>
  )
}
