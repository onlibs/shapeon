import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'
import { cities, listCode } from './items'

const parts = ['label="City"', 'placeholder="Type a city"']

/** The configurator of the Combobox page: one city or several, how the list opens, its state. */
export const combobox = {
  component: 'Combobox',
  from: 'combobox',
  className: 'city',
  controls: [
    {
      kind: 'switch',
      name: 'multiple',
      label: 'Several cities',
      default: false,
      target: { prop: 'multiple' },
    },
    {
      kind: 'switch',
      name: 'openOnClick',
      label: 'Open on a click in the input',
      default: true,
      target: { prop: 'openOnClick' },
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
        "import { Combobox } from '@shapeon/react/combobox'",
        '',
        ...listCode('cities', cities),
        '',
        'export function ComboboxExample() {',
        '  return (',
        openTag('Combobox', [...parts, 'items={cities}', ...attrs], '    ', ' />'),
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Combobox } from '@shapeon/vue/combobox'",
        '',
        ...listCode('cities', cities),
        '</script>',
        '',
        '<template>',
        openTag('Combobox', [...parts, ':items="cities"', ...attrs], '  ', ' />'),
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
