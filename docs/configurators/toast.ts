import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'

const method = (type: unknown) => (type === 'plain' ? 'show' : String(type))

/** The configurator of the Toast page: what a toast says, where toasts come and for how long. */
export const toast = {
  component: 'Toaster',
  from: 'toast',
  className: 'toasts',
  controls: [
    {
      kind: 'select',
      name: 'type',
      label: 'Kind of toast',
      options: [
        { value: 'plain', label: 'Plain' },
        'info',
        'success',
        'warning',
        'error',
        'loading',
      ],
      default: 'plain',
      target: { code: 'type' },
    },
    {
      kind: 'select',
      name: 'placement',
      label: 'Place',
      options: ['top-start', 'top', 'top-end', 'bottom-start', 'bottom', 'bottom-end'],
      default: 'bottom-end',
      target: { prop: 'placement' },
    },
    {
      kind: 'range',
      name: 'duration',
      label: 'Stays for (ms)',
      min: 1000,
      max: 10000,
      step: 500,
      default: 5000,
      target: { prop: 'duration' },
    },
    {
      kind: 'range',
      name: 'max',
      label: 'At most on the screen',
      min: 1,
      max: 5,
      step: 1,
      default: 5,
      target: { prop: 'max' },
    },
  ],
  template: {
    react: ({ attrs, values }) =>
      [
        "import { Button } from '@shapeon/react/button'",
        "import { Toaster, toaster } from '@shapeon/react/toast'",
        '',
        'export function ToastExample() {',
        '  return (',
        '    <>',
        `      <Button onClick={() => toaster.${method(values.type)}('Saved')}>Show a toast</Button>`,
        openTag('Toaster', attrs, '      ', ' />'),
        '    </>',
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs, values }) =>
      [
        '<script setup lang="ts">',
        "import { Button } from '@shapeon/vue/button'",
        "import { Toaster, toaster } from '@shapeon/vue/toast'",
        '</script>',
        '',
        '<template>',
        `  <Button @click="toaster.${method(values.type)}('Saved')">Show a toast</Button>`,
        openTag('Toaster', attrs, '  ', ' />'),
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
