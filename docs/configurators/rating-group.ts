import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the RatingGroup page: how many stars, halves, and how they look. */
export const ratingGroup = {
  component: 'RatingGroup',
  from: 'rating-group',
  className: 'stars',
  fixed: { label: 'Your rating' },
  controls: [
    {
      kind: 'range',
      name: 'count',
      label: 'Stars',
      // No fewer than the rating at first can have: what the code writes is what it draws.
      min: 5,
      max: 10,
      step: 1,
      default: 5,
      target: { prop: 'count' },
    },
    {
      kind: 'range',
      name: 'value',
      label: 'Rating at first',
      min: 0,
      max: 5,
      step: 1,
      default: 0,
      target: { prop: 'defaultValue' },
    },
    {
      kind: 'switch',
      name: 'allowHalf',
      label: 'Halves',
      default: false,
      target: { prop: 'allowHalf' },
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
      kind: 'range',
      name: 'size',
      label: 'Size of a star (rem)',
      min: 1,
      max: 3,
      step: 0.25,
      default: 1.5,
      target: { cssVar: '--shapeon-rating-size', unit: 'rem' },
    },
    {
      kind: 'select',
      name: 'fill',
      label: 'Colour of a filled star',
      options: [
        { value: 'var(--shapeon-color-accent)', label: 'The theme’s accent' },
        { value: '#f59e0b', label: 'Amber' },
        { value: '#e11d48', label: 'Rose' },
      ],
      default: 'var(--shapeon-color-accent)',
      target: { cssVar: '--shapeon-rating-fill' },
    },
  ],
} satisfies ConfiguratorSchema
