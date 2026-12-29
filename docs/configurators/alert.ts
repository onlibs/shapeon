import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Alert page: what the message is about, which picks its colour. */
export const alert = {
  component: 'Alert',
  from: 'alert',
  className: 'notice',
  fixed: {
    title: 'Your storage is almost full',
    description: 'Delete old files or move to a bigger plan.',
  },
  controls: [
    {
      kind: 'select',
      name: 'type',
      label: 'What it is about',
      options: [
        { value: 'none', label: 'Nothing said: a plain message' },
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
