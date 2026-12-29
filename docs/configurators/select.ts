import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'
import { cities, listCode } from './items'

const parts = ['label="City"', 'placeholder="Choose a city"']

/** The configurator of the Select page: a city chosen at first, a button that empties it, its state. */
export const select = {
  component: 'Select',
  from: 'select',
  className: 'city',
  controls: [
    {
      kind: 'select',
      name: 'value',
      label: 'Chosen at first',
      options: [
        { value: 'none', label: 'Nothing' },
        { value: 'samarqand', label: 'Samarqand' },
      ],
      default: 'none',
      target: { prop: 'defaultValue', as: { samarqand: 2 } },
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
      name: 'placement',
      label: 'The list opens',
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
  template: {
    react: ({ attrs }) =>
      [
        "import { Select } from '@shapeon/react/select'",
        '',
        ...listCode('cities', cities),
        '',
        'export function SelectExample() {',
        '  return (',
        openTag('Select', [...parts, 'items={cities}', ...attrs], '    ', ' />'),
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Select } from '@shapeon/vue/select'",
        '',
        ...listCode('cities', cities),
        '</script>',
        '',
        '<template>',
        openTag('Select', [...parts, ':items="cities"', ...attrs], '  ', ' />'),
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
