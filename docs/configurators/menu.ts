import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'
import { actions, listCode } from './items'

/** The configurator of the Menu page: where the list opens. */
export const menu = {
  component: 'Menu',
  from: 'menu',
  className: 'actions',
  controls: [
    {
      kind: 'select',
      name: 'placement',
      label: 'Where it opens',
      options: ['bottom-start', 'bottom-end', 'top-start', 'top-end', 'right-start'],
      default: 'bottom-start',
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
  ],
  template: {
    react: ({ attrs }) =>
      [
        "import { Button } from '@shapeon/react/button'",
        "import { Menu } from '@shapeon/react/menu'",
        '',
        ...listCode('actions', actions),
        '',
        'export function MenuExample() {',
        '  return (',
        openTag('Menu', ['as={Button}', 'items={actions}', ...attrs], '    ', '>'),
        '      Actions',
        '    </Menu>',
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Button } from '@shapeon/vue/button'",
        "import { Menu } from '@shapeon/vue/menu'",
        '',
        ...listCode('actions', actions),
        '</script>',
        '',
        '<template>',
        openTag('Menu', [':as="Button"', ':items="actions"', ...attrs], '  ', '>'),
        '    Actions',
        '  </Menu>',
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
