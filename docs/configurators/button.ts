import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Button page: its kind and size, its states, and its shape. */
export const button = {
  component: 'Button',
  from: 'button',
  className: 'save',
  children: 'Save',
  controls: [
    {
      kind: 'select',
      name: 'variant',
      label: 'Kind',
      options: [{ value: 'plain', label: 'Plain (outlined)' }, 'primary', 'ghost', 'danger'],
      default: 'plain',
      target: { attr: 'data-variant' },
    },
    {
      kind: 'select',
      name: 'size',
      label: 'Size',
      options: [
        { value: 'sm', label: 'Small' },
        { value: 'md', label: 'Medium' },
        { value: 'lg', label: 'Large' },
      ],
      default: 'md',
      target: { attr: 'data-size' },
    },
    {
      kind: 'switch',
      name: 'loading',
      label: 'Loading',
      default: false,
      target: { prop: 'loading' },
    },
    {
      kind: 'switch',
      name: 'disabled',
      label: 'Disabled',
      default: false,
      target: { prop: 'disabled' },
    },
    {
      kind: 'range',
      name: 'radius',
      label: 'Corners (rem)',
      min: 0,
      max: 1.5,
      step: 0.125,
      default: 0.5,
      target: { cssVar: '--shapeon-radius-button', unit: 'rem' },
    },
    {
      kind: 'range',
      name: 'padding',
      label: 'Padding at the sides (rem)',
      min: 0.25,
      max: 1.5,
      step: 0.125,
      default: 0.75,
      target: { cssVar: '--shapeon-control-padding', unit: 'rem' },
    },
  ],
} satisfies ConfiguratorSchema
