import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the PinInput page: how many boxes, what they take, and how they show it. */
export const pinInput = {
  component: 'PinInput',
  from: 'pin-input',
  className: 'code',
  fixed: { label: 'Code' },
  controls: [
    {
      kind: 'range',
      name: 'count',
      label: 'Boxes',
      min: 3,
      max: 8,
      step: 1,
      default: 4,
      target: { prop: 'count' },
    },
    {
      kind: 'select',
      name: 'type',
      label: 'A box takes',
      options: [
        { value: 'numeric', label: 'Digits' },
        { value: 'alphabetic', label: 'Letters' },
        { value: 'alphanumeric', label: 'Digits and letters' },
      ],
      default: 'numeric',
      target: { prop: 'type' },
    },
    {
      kind: 'select',
      name: 'placeholder',
      label: 'In an empty box',
      options: [
        { value: 'none', label: 'Nothing' },
        { value: '○', label: 'A circle: ○' },
        { value: '–', label: 'A dash: –' },
      ],
      default: 'none',
      target: { prop: 'placeholder' },
    },
    {
      kind: 'switch',
      name: 'mask',
      label: 'Hide the characters',
      default: false,
      target: { prop: 'mask' },
    },
    {
      kind: 'switch',
      name: 'otp',
      label: 'A code from an SMS',
      default: false,
      target: { prop: 'otp' },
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
