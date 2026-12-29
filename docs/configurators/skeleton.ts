import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'

/** The configurator of the Skeleton page: the way it moves, and the kit's variables for it. */
export const skeleton = {
  component: 'Skeleton',
  from: 'skeleton',
  className: 'loading',
  controls: [
    {
      kind: 'select',
      name: 'animation',
      label: 'Animation',
      options: ['pulse', 'wave', 'shimmer', 'breathe', 'none'],
      default: 'pulse',
      target: { prop: 'animation' },
    },
    {
      kind: 'range',
      name: 'duration',
      label: 'Duration (s)',
      min: 0.6,
      max: 4,
      step: 0.1,
      default: 1.6,
      target: { cssVar: '--shapeon-skeleton-duration', unit: 's' },
    },
    {
      kind: 'range',
      name: 'angle',
      label: 'Angle of the light (°)',
      min: 45,
      max: 135,
      step: 5,
      default: 90,
      target: { cssVar: '--shapeon-skeleton-angle', unit: 'deg' },
    },
    {
      kind: 'range',
      name: 'band',
      label: 'Width of the light (%)',
      min: 5,
      max: 100,
      step: 5,
      default: 60,
      target: { cssVar: '--shapeon-skeleton-band', unit: '%' },
    },
    {
      kind: 'range',
      name: 'strength',
      label: 'Strength of the light',
      min: 0.02,
      max: 0.2,
      step: 0.01,
      default: 0.07,
      target: { cssVar: '--shapeon-skeleton-strength' },
    },
  ],
} satisfies ConfiguratorSchema
