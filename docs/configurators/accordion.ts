import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { listTemplate, questions } from './items'

/** The configurator of the Accordion page: one item open or several, and the item at first. */
export const accordion = {
  component: 'Accordion',
  from: 'accordion',
  className: 'questions',
  controls: [
    {
      kind: 'select',
      name: 'value',
      label: 'Open at first',
      options: [
        { value: 'none', label: 'None' },
        { value: 'delivery', label: 'How long is the delivery?' },
      ],
      default: 'none',
      target: { prop: 'defaultValue', as: { delivery: ['delivery'] } },
    },
    {
      kind: 'switch',
      name: 'multiple',
      label: 'Several open at once',
      default: false,
      target: { prop: 'multiple' },
    },
    {
      kind: 'switch',
      name: 'collapsible',
      label: 'An open item closes again',
      default: true,
      target: { prop: 'collapsible' },
    },
    {
      kind: 'switch',
      name: 'disabled',
      label: 'Disabled',
      default: false,
      target: { prop: 'disabled' },
    },
  ],
  template: listTemplate('Accordion', 'accordion', ['questions', questions], []),
} satisfies ConfiguratorSchema
