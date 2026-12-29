import { type ConfiguratorSchema, openTag } from '../.vitepress/theme/configurator'
import { listCode, orderColumns, orders } from './items'

/** The configurator of the DataTable page: a search, a selection, the rows on a page, the size. */
export const dataTable = {
  component: 'DataTable',
  from: 'data-table',
  className: 'orders',
  controls: [
    {
      kind: 'switch',
      name: 'searchable',
      label: 'A search field',
      default: false,
      target: { prop: 'searchable' },
    },
    {
      kind: 'switch',
      name: 'selectable',
      label: 'Rows can be selected',
      default: false,
      target: { prop: 'selectable' },
    },
    {
      kind: 'select',
      name: 'pageSize',
      label: 'Rows on a page',
      options: [
        { value: '20', label: '20 (all of these)' },
        { value: '5', label: '5' },
        { value: '3', label: '3' },
      ],
      default: '20',
      target: { prop: 'defaultQuery', as: { '5': { pageSize: 5 }, '3': { pageSize: 3 } } },
    },
    {
      kind: 'select',
      name: 'size',
      label: 'Rows',
      options: [
        { value: 'md', label: 'With room' },
        { value: 'sm', label: 'Close together' },
      ],
      default: 'md',
      target: { attr: 'data-size' },
    },
  ],
  template: {
    react: ({ attrs }) =>
      [
        "import { DataTable } from '@shapeon/react/data-table'",
        '',
        ...listCode('orders', orders),
        '',
        ...listCode('columns', orderColumns),
        '',
        'export function DataTableExample() {',
        '  return (',
        openTag(
          'DataTable',
          ['label="Orders"', 'rows={orders}', 'columns={columns}', ...attrs],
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
        "import { DataTable } from '@shapeon/vue/data-table'",
        '',
        ...listCode('orders', orders),
        '',
        ...listCode('columns', orderColumns),
        '</script>',
        '',
        '<template>',
        openTag(
          'DataTable',
          ['label="Orders"', ':rows="orders"', ':columns="columns"', ...attrs],
          '  ',
          ' />',
        ),
        '</template>',
        '',
      ].join('\n'),
  },
} satisfies ConfiguratorSchema
