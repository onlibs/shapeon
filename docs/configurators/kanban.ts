import type { ConfiguratorSchema } from '../.vitepress/theme/configurator'
import { openTag } from '../.vitepress/theme/configurator'
import { listCode, stages, work } from './items'

const lists = [...listCode('stages', stages), '', ...listCode('work', work)]

/** The configurator of the Kanban page: a locked board. */
export const kanban = {
  component: 'Kanban',
  from: 'kanban',
  className: 'tasks',
  controls: [
    {
      kind: 'switch',
      name: 'disabled',
      label: 'Disabled',
      default: false,
      target: { prop: 'disabled' },
    },
  ],
  template: {
    react: ({ attrs }) =>
      [
        "import { Kanban } from '@shapeon/react/kanban'",
        '',
        ...lists,
        '',
        'export function KanbanExample() {',
        '  return (',
        openTag(
          'Kanban',
          ['label="Sprint"', 'columns={stages}', 'cards={work}', ...attrs],
          '    ',
          ' />',
        ),
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        "import { Kanban } from '@shapeon/vue/kanban'",
        '',
        ...lists,
        '</script>',
        '',
        '<template>',
        openTag(
          'Kanban',
          ['label="Sprint"', ':columns="stages"', ':cards="work"', ...attrs],
          '  ',
          ' />',
        ),
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
