import { Dialog, DialogClose } from '@shapeon/react/dialog'
import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'

export function EditProfile() {
  return (
    <Dialog trigger="Edit profile" title="Profile" description="Your name as others see it.">
      <Field label="Name">
        <Input name="name" defaultValue="Ali" />
      </Field>
      <DialogClose>Save</DialogClose>
    </Dialog>
  )
}
