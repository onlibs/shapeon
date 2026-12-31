import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { listTemplate, tasks } from './items'

/** The configurator of the SortableList page: the way the list runs, and a locked list. */
export const sortableList = {
  component: 'SortableList',
  from: 'sortable-list',
  className: 'tasks',
  controls: [
    {
      kind: 'select',
      name: 'orientation',
      label: 'Direction',
      options: ['vertical', 'horizontal'],
      default: 'vertical',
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
  template: listTemplate('SortableList', 'sortable-list', ['tasks', tasks], ['label="Today"']),
} satisfies ConfiguratorSchema
