import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Slider page: one number or a range, its steps, marks and thumb. */
export const slider = {
  component: 'Slider',
  from: 'slider',
  className: 'volume',
  fixed: { 'aria-label': 'Volume' },
  controls: [
    {
      kind: 'select',
      name: 'thumbs',
      label: 'Thumbs',
      options: [
        { value: 'one', label: 'One number' },
        { value: 'two', label: 'A range of two' },
      ],
      default: 'one',
      target: { prop: 'defaultValue', as: { two: [20, 80] } },
    },
    {
      kind: 'range',
      name: 'step',
      label: 'Step',
      min: 1,
      max: 25,
      step: 1,
      default: 1,
      target: { prop: 'step' },
    },
    {
      kind: 'select',
      name: 'marks',
      label: 'Marks',
      options: [
        { value: 'none', label: 'None' },
        { value: 'quarters', label: 'At every 25' },
      ],
      default: 'none',
      target: { prop: 'marks', as: { quarters: [0, 25, 50, 75, 100] } },
    },
    {
      kind: 'switch',
      name: 'showValue',
      label: 'Show the value',
      default: false,
      target: { prop: 'showValue' },
    },
    {
      kind: 'select',
      name: 'orientation',
      label: 'Direction',
      options: ['horizontal', 'vertical'],
      default: 'horizontal',
      target: { prop: 'orientation' },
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
      name: 'thumb',
      label: 'Size of the thumb (rem)',
      min: 0.75,
      max: 2,
      step: 0.125,
      default: 1.25,
      target: { cssVar: '--shapeon-slider-thumb', unit: 'rem' },
    },
  ],
} satisfies ConfiguratorSchema
