import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { addressTree, listTemplate } from './items'

/** The configurator of the CascadeSelect page: a search, any level, the separator, the state. */
export const cascadeSelect = {
  component: 'CascadeSelect',
  from: 'cascade-select',
  className: 'address',
  controls: [
    {
      kind: 'switch',
      name: 'searchable',
      label: 'A search over the levels',
      default: false,
      target: { prop: 'searchable' },
    },
    {
      kind: 'switch',
      name: 'anyLevel',
      label: 'Any level can be chosen',
      default: false,
      target: { prop: 'anyLevel' },
    },
    {
      kind: 'switch',
      name: 'clearable',
      label: 'A button that empties it',
      default: false,
      target: { prop: 'clearable' },
    },
    {
      kind: 'select',
      name: 'separator',
      label: 'Between the labels',
      options: [
        { value: ' / ', label: 'Toshkent / Chilonzor' },
        { value: ' › ', label: 'Toshkent › Chilonzor' },
        { value: ', ', label: 'Toshkent, Chilonzor' },
      ],
      default: ' / ',
      target: { prop: 'separator' },
    },
    {
      kind: 'select',
      name: 'placement',
      label: 'The levels open',
      options: ['bottom-start', 'bottom-end', 'top-start', 'top-end'],
      default: 'bottom-start',
      target: { prop: 'placement' },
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
  template: listTemplate(
    'CascadeSelect',
    'cascade-select',
    ['addresses', addressTree],
    ['label="Address"'],
  ),
} satisfies ConfiguratorSchema
