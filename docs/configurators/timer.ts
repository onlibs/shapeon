import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Timer page: up or down, from when, and how it runs. */
export const timer = {
  component: 'Timer',
  from: 'timer',
  className: 'wait',
  controls: [
    {
      kind: 'switch',
      name: 'countdown',
      label: 'Count down, to 0',
      default: false,
      target: { prop: 'countdown' },
    },
    {
      kind: 'range',
      name: 'startMs',
      label: 'The time at first (ms)',
      min: 0,
      max: 120000,
      step: 5000,
      default: 0,
      target: { prop: 'startMs' },
    },
    {
      kind: 'switch',
      name: 'autoStart',
      label: 'Runs at once',
      default: false,
      target: { prop: 'autoStart' },
    },
    {
      kind: 'switch',
      name: 'controls',
      label: 'Buttons to start, pause and reset it',
      default: false,
      target: { prop: 'controls' },
    },
  ],
} satisfies ConfiguratorSchema
