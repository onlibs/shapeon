import { Field } from '@shapeon/react/field'
import { Input } from '@shapeon/react/input'
import {
  Steps,
  StepsIndicator,
  StepsItem,
  StepsLabel,
  StepsList,
  StepsRoot,
  StepsTrigger,
} from '@shapeon/react/steps'
import { useState } from 'react'

const stages = ['Plan', 'Team', 'Launch']

export function StepsSection() {
  const [step, setStep] = useState(0)
  return (
    <section aria-label="Steps">
      <h2>Steps</h2>
      <Steps
        aria-label="Checkout"
        step={step}
        onStepChange={setStep}
        completed="Order placed."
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
          { label: 'Shipping', content: 'Courier, tomorrow.' },
          { label: 'Billing', content: 'Pay on delivery.' },
        ]}
      />
      <output data-testid="checkout-step">{step}</output>
      <StepsRoot count={stages.length} linear={false} orientation="vertical" defaultStep={1}>
        <StepsList aria-label="Stages">
          {stages.map((label, index) => (
            <StepsItem key={label} index={index}>
              <StepsTrigger>
                <StepsIndicator />
                <StepsLabel>{label}</StepsLabel>
              </StepsTrigger>
            </StepsItem>
          ))}
        </StepsList>
      </StepsRoot>
    </section>
  )
}
