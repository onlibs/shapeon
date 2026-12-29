import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the NumberInput page: how the number is written, its step and state. */
export const numberInput = {
  component: 'NumberInput',
  from: 'number-input',
  className: 'amount',
  fixed: { label: 'Amount' },
  controls: [
    {
      kind: 'select',
      name: 'value',
      label: 'Number at first',
      options: [
        { value: 'empty', label: 'None' },
        { value: '1250000', label: '1 250 000' },
      ],
      default: 'empty',
      target: { prop: 'defaultValue', as: { '1250000': 1250000 } },
    },
    {
      kind: 'select',
      name: 'format',
      label: 'Written as',
      options: [
        { value: 'plain', label: 'A plain number' },
        { value: 'sum', label: 'Sums (UZS)' },
        { value: 'digits', label: 'Two digits after the point' },
      ],
      default: 'plain',
      target: {
        prop: 'formatOptions',
        as: {
          sum: { style: 'currency', currency: 'UZS' },
          digits: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
        },
      },
    },
    {
      kind: 'range',
      name: 'step',
      label: 'Step of the buttons',
      min: 1,
      max: 1000,
      step: 1,
      default: 1,
      target: { prop: 'step' },
    },
    {
      kind: 'switch',
      name: 'readOnly',
      label: 'Read only',
      default: false,
      target: { prop: 'readOnly' },
    },
    {
      kind: 'switch',
      name: 'disabled',
      label: 'Disabled',
      default: false,
      target: { prop: 'disabled' },
    },
    {
      kind: 'switch',
      name: 'invalid',
      label: 'Invalid',
      default: false,
      target: { prop: 'invalid' },
    },
  ],
} satisfies ConfiguratorSchema
