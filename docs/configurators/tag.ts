import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Tag page: what it says, which picks its colour from the kit. */
export const tag = {
  component: 'Tag',
  from: 'tag',
  className: 'status',
  children: 'Paid',
  controls: [
    {
      kind: 'select',
      name: 'type',
      label: 'What it says',
      options: [
        { value: 'none', label: 'Nothing more: grey' },
        'accent',
        'info',
        'success',
        'warning',
        'error',
      ],
      default: 'none',
      target: { prop: 'type' },
    },
  ],
} satisfies ConfiguratorSchema
