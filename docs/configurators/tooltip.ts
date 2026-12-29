import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'

const hint = 'content="Copies the address of this page"'

/** The configurator of the Tooltip page: where the hint stands and how soon it comes and goes. */
export const tooltip = {
  component: 'Tooltip',
  from: 'tooltip',
  className: 'hint',
  controls: [
    {
      kind: 'select',
      name: 'placement',
      label: 'Where it stands',
      options: ['top', 'bottom', 'left', 'right', 'top-start', 'bottom-end'],
      default: 'top',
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
      kind: 'range',
      name: 'openDelay',
      label: 'Opens after (ms)',
      min: 0,
      max: 1000,
      step: 50,
      default: 400,
      target: { prop: 'openDelay' },
    },
    {
      kind: 'range',
      name: 'closeDelay',
      label: 'Closes after (ms)',
      min: 0,
      max: 1000,
      step: 50,
      default: 150,
      target: { prop: 'closeDelay' },
    },
  ],
  template: {
    react: ({ attrs }) =>
      [
        "import { Button } from '@shapeon/react/button'",
        "import { Tooltip } from '@shapeon/react/tooltip'",
        '',
        'export function TooltipExample() {',
        '  return (',
        openTag('Tooltip', ['as={Button}', hint, ...attrs], '    ', '>'),
        '      Copy link',
        '    </Tooltip>',
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Button } from '@shapeon/vue/button'",
        "import { Tooltip } from '@shapeon/vue/tooltip'",
        '</script>',
        '',
        '<template>',
        openTag('Tooltip', [':as="Button"', hint, ...attrs], '  ', '>'),
        '    Copy link',
        '  </Tooltip>',
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
