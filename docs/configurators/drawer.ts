import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'

const parts = ['trigger="Order 1024"', 'title="Order 1024"', 'description="Paid, not shipped yet."']

/** The configurator of the Drawer page: the edge it comes from, and what closes it. */
export const drawer = {
  component: 'Drawer',
  from: 'drawer',
  className: 'order',
  controls: [
    {
      kind: 'select',
      name: 'side',
      label: 'The edge it comes from',
      options: [
        { value: 'end', label: 'The end (the right in left-to-right text)' },
        { value: 'start', label: 'The start' },
        { value: 'top', label: 'The top' },
        { value: 'bottom', label: 'The bottom' },
      ],
      default: 'end',
      target: { prop: 'side' },
    },
    {
      kind: 'switch',
      name: 'modal',
      label: 'Block the page behind',
      default: true,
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
        "import { Drawer, DrawerClose } from '@shapeon/react/drawer'",
        '',
        'export function DrawerExample() {',
        '  return (',
        openTag('Drawer', [...parts, ...attrs], '    ', '>'),
        '      <p>Two items, to be delivered in Tashkent.</p>',
        '      <DrawerClose>Close</DrawerClose>',
        '    </Drawer>',
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Drawer, DrawerClose } from '@shapeon/vue/drawer'",
        '</script>',
        '',
        '<template>',
        openTag('Drawer', [...parts, ...attrs], '  ', '>'),
        '    <p>Two items, to be delivered in Tashkent.</p>',
        '    <DrawerClose>Close</DrawerClose>',
        '  </Drawer>',
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
