import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { listTemplate, sections } from './items'

/** The configurator of the Tabs page: the tab at first, the direction, how the keys open tabs. */
export const tabs = {
  component: 'Tabs',
  from: 'tabs',
  className: 'product',
  controls: [
    {
      kind: 'select',
      name: 'value',
      label: 'Open at first',
      options: [
        { value: 'details', label: 'Details (the first)' },
        { value: 'reviews', label: 'Reviews' },
        { value: 'delivery', label: 'Delivery' },
      ],
      default: 'details',
      target: { prop: 'defaultValue' },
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
      kind: 'select',
      name: 'activation',
      label: 'The arrow keys',
      options: [
        { value: 'automatic', label: 'Open the tab they reach' },
        { value: 'manual', label: 'Move the focus; Enter opens' },
      ],
      default: 'automatic',
      target: { prop: 'activation' },
    },
  ],
  template: listTemplate('Tabs', 'tabs', ['sections', sections], ['aria-label="Product"']),
} satisfies ConfiguratorSchema
