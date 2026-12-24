import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import { Steps } from '@shapeon/react/steps'

export function Checkout() {
  return (
    <Steps
      aria-label="Checkout"
      completed="Thank you: the order is placed."
      items={[
        {
          label: 'Address',
          description: 'Where to send it',
          content: (
            <Field label="Street">
              <Input name="street" />
            </Field>
          ),
        },
        { label: 'Delivery', content: 'A courier brings it tomorrow.' },
        { label: 'Payment', content: 'Pay on delivery, in cash or by card.' },
      ]}
    />
  )
}
