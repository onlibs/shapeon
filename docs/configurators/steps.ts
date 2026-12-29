import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { checkout, listTemplate } from './items'

/** The configurator of the Steps page: the step at first, the order, the buttons, the direction. */
export const steps = {
  component: 'Steps',
  from: 'steps',
  className: 'checkout',
  controls: [
    {
      kind: 'range',
      name: 'step',
      label: 'The step at first (3: all done)',
      min: 0,
      max: 3,
      step: 1,
      default: 0,
      target: { prop: 'defaultStep' },
    },
    {
      kind: 'switch',
      name: 'linear',
      label: 'In order: ahead only with Next',
      default: true,
      target: { prop: 'linear' },
    },
    {
      kind: 'switch',
      name: 'actions',
      label: 'The Back and Next buttons',
      default: true,
      target: { prop: 'actions' },
    },
    {
      kind: 'select',
      name: 'orientation',
      label: 'Direction',
      options: ['horizontal', 'vertical'],
      default: 'horizontal',
      target: { prop: 'orientation' },
    },
  ],
  template: listTemplate(
    'Steps',
    'steps',
    ['checkout', checkout],
    ['aria-label="Checkout"', 'completed="Thank you: the order is placed."'],
  ),
} satisfies ConfiguratorSchema
