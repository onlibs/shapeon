import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { alignments, listTemplate } from './items'

/** The configurator of the ToggleGroup page: one button pressed or several, and how they stand. */
export const toggleGroup = {
  component: 'ToggleGroup',
  from: 'toggle-group',
  className: 'alignment',
  controls: [
    {
      kind: 'switch',
      name: 'multiple',
      label: 'Several pressed at once',
      default: false,
      target: { prop: 'multiple' },
    },
    {
      kind: 'switch',
      name: 'deselectable',
      label: 'A click on the pressed one leaves none',
      default: true,
      target: { prop: 'deselectable' },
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
  ],
  template: listTemplate(
    'ToggleGroup',
    'toggle-group',
    ['alignments', alignments],
    ['aria-label="Alignment"'],
  ),
} satisfies ConfiguratorSchema
