import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'

const parts = ['trigger="Filters"', 'title="Filters"', 'description="Show only these orders."']

/** The configurator of the Popover page: where it opens, and what closes it. */
export const popover = {
  component: 'Popover',
  from: 'popover',
  className: 'filters',
  controls: [
    {
      kind: 'select',
      name: 'placement',
      label: 'Where it opens',
      options: ['bottom', 'bottom-start', 'bottom-end', 'top', 'left', 'right'],
      default: 'bottom',
      target: { prop: 'placement' },
    },
    {
      kind: 'range',
      name: 'offset',
      label: 'Space from the trigger (px)',
      min: 0,
      max: 24,
      step: 2,
      default: 8,
      target: { prop: 'offset' },
    },
    {
      kind: 'switch',
      name: 'modal',
      label: 'Block the page behind',
      default: false,
      target: { prop: 'modal' },
    },
    {
      kind: 'switch',
      name: 'closeOnEscape',
      label: 'Close on Escape',
      default: true,
      target: { prop: 'closeOnEscape' },
    },
    {
      kind: 'switch',
      name: 'closeOnInteractOutside',
      label: 'Close on a click outside',
      default: true,
      target: { prop: 'closeOnInteractOutside' },
    },
  ],
  // The button inside closes it, also when nothing else does.
  template: {
    react: ({ attrs }) =>
      [
        "import { Checkbox } from '@shapeon/react/checkbox'",
        "import { Popover, PopoverClose } from '@shapeon/react/popover'",
        '',
        'export function PopoverExample() {',
        '  return (',
        openTag('Popover', [...parts, ...attrs], '    ', '>'),
        '      <Checkbox defaultChecked>Paid</Checkbox>',
        '      <Checkbox>Shipped</Checkbox>',
        '      <PopoverClose>Apply</PopoverClose>',
        '    </Popover>',
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Checkbox } from '@shapeon/vue/checkbox'",
        "import { Popover, PopoverClose } from '@shapeon/vue/popover'",
        '</script>',
        '',
        '<template>',
        openTag('Popover', [...parts, ...attrs], '  ', '>'),
        '    <Checkbox default-checked>Paid</Checkbox>',
        '    <Checkbox>Shipped</Checkbox>',
        '    <PopoverClose>Apply</PopoverClose>',
        '  </Popover>',
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
