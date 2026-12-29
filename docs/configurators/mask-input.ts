import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the MaskInput page: the shape of the text and the state of the input. */
export const maskInput = {
  component: 'MaskInput',
  from: 'mask-input',
  className: 'number',
  fixed: { 'aria-label': 'Number' },
  controls: [
    {
      kind: 'select',
      name: 'mask',
      label: 'Mask',
      options: [
        { value: '+998 (##) ###-##-##', label: 'A phone: +998 (##) ###-##-##' },
        { value: '#### #### #### ####', label: 'A card: #### #### #### ####' },
        { value: '## A ### AA', label: 'A car: ## A ### AA' },
      ],
      default: '+998 (##) ###-##-##',
      target: { prop: 'mask', always: true },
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
