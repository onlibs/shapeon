import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the TimeInput page: the clock, the seconds, the list and its steps. */
export const timeInput = {
  component: 'TimeInput',
  from: 'time-input',
  className: 'start',
  fixed: { 'aria-label': 'Start' },
  controls: [
    {
      kind: 'select',
      name: 'value',
      label: 'A time at first',
      options: [
        { value: 'none', label: 'None' },
        { value: '14:30', label: '14:30' },
      ],
      default: 'none',
      target: { prop: 'defaultValue' },
    },
    {
      kind: 'select',
      name: 'hourCycle',
      label: 'Clock',
      options: [
        { value: 'language', label: 'That of the language' },
        { value: 'h24', label: '24 hours' },
        { value: 'h12', label: '12 hours, with AM and PM' },
      ],
      default: 'language',
      target: { prop: 'hourCycle', as: { h24: 24, h12: 12 } },
    },
    {
      kind: 'switch',
      name: 'seconds',
      label: 'Seconds',
      default: false,
      target: { prop: 'seconds' },
    },
    {
      kind: 'switch',
      name: 'list',
      label: 'A list of times',
      default: false,
      target: { prop: 'list' },
    },
    {
      kind: 'select',
      name: 'step',
      label: 'Step',
      options: [
        { value: 'default', label: 'A minute; the list every 30' },
        { value: '5', label: 'Every 5 minutes' },
        { value: '15', label: 'Every 15 minutes' },
        { value: '60', label: 'Every hour' },
      ],
      default: 'default',
      target: { prop: 'step', as: { '5': 5, '15': 15, '60': 60 } },
    },
    {
      kind: 'switch',
      name: 'clearable',
      label: 'A button that empties it',
      default: false,
      target: { prop: 'clearable' },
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
} satisfies ConfiguratorSchema
