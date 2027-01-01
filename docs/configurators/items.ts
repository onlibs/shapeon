// The items of the configurators that take a list (Menu, Select, Combobox, Tabs, Accordion, Steps,
// ToggleGroup, DataTable, CascadeSelect, SortableList, Kanban): given to the preview, and written by the
// code as they are, so the code a reader copies has them.
import {
  type Literal,
  literal,
  openTag,
  type Values,
  WIDTH,
} from '../.vitepress/theme/configurator'

export const actions = [
  { value: 'rename', label: 'Rename' },
  { value: 'copy', label: 'Make a copy' },
  { value: 'move', label: 'Move', disabled: true },
  { value: 'delete', label: 'Delete' },
]

export const cities = [
  { value: 1, label: 'Toshkent' },
  { value: 2, label: 'Samarqand' },
  { value: 3, label: 'Buxoro' },
  { value: 4, label: 'Xiva', disabled: true },
  { value: 5, label: 'Nukus' },
]

/**
 * A value as JavaScript: on one line when it fits from where it starts, else each part on a line
 * of its own, deeper and deeper, as Prettier writes it. Texts are escaped.
 */
function pretty(value: Literal, indent: string, lead: number): string {
  const one = literal(value)
  if (indent.length + lead + one.length <= WIDTH || typeof value !== 'object') return one
  const inner = `${indent}  `
  if (Array.isArray(value))
    return ['[', ...value.map((item) => `${inner}${pretty(item, inner, 1)},`), `${indent}]`].join(
      '\n',
    )
  const entries = Object.entries(value as Record<string, Literal>)
  return [
    '{',
    ...entries.map(([key, item]) => `${inner}${key}: ${pretty(item, inner, key.length + 3)},`),
    `${indent}}`,
  ].join('\n')
}

/** `const cities = [ … ]`: a list of items as the code writes it, as wide as a line allows. */
export function listCode(name: string, items: readonly Literal[]): string[] {
  const head = `const ${name} = `
  return `${head}${pretty(items, '', head.length)}`.split('\n')
}

export const stages = [
  { value: 'todo', label: 'To do' },
  { value: 'doing', label: 'Doing', limit: 2 },
  { value: 'done', label: 'Done' },
]

export const work = [
  { value: 'call', label: 'Call the bank', column: 'todo' },
  { value: 'report', label: 'Write the report', column: 'todo' },
  { value: 'meet', label: 'Team meeting', column: 'doing' },
  { value: 'mail', label: 'Answer the mail', column: 'done' },
]

// The events of a month: a trip across a weekend, a busy Tuesday, a day off.
export const meetings = [
  { value: 'trip', label: 'Trip to Samarkand', start: '2027-01-08', end: '2027-01-11' },
  { value: 'plan', label: 'Planning', start: '2027-01-05T09:00', end: '2027-01-05T10:00' },
  { value: 'sync', label: 'Sync with design', start: '2027-01-05T09:30', end: '2027-01-05T10:30' },
  { value: 'lunch', label: 'Team lunch', start: '2027-01-05T12:30' },
  { value: 'review', label: 'Design review', start: '2027-01-05T15:00', color: '#e11d48' },
  { value: 'call', label: 'Call the bank', start: '2027-01-05T17:00' },
  { value: 'off', label: 'Day off', start: '2027-01-14' },
  { value: 'report', label: 'Monthly report', start: '2027-01-29T11:00', color: '#16a34a' },
]

export const sections = [
  { value: 'details', label: 'Details', content: 'Size, colour and weight.' },
  { value: 'reviews', label: 'Reviews', content: 'What buyers say.' },
  { value: 'delivery', label: 'Delivery', content: 'Two days in Tashkent.' },
]

export const questions = [
  { value: 'delivery', label: 'How long is the delivery?', content: 'Two days in Tashkent.' },
  { value: 'payment', label: 'How can I pay?', content: 'By card or in cash.' },
  { value: 'return', label: 'Can I return an order?', content: 'Within fourteen days.' },
]

export const checkout = [
  { label: 'Address', description: 'Where to send it', content: 'The street and the house.' },
  { label: 'Delivery', content: 'A courier brings it tomorrow.' },
  { label: 'Payment', content: 'Pay on delivery, in cash or by card.' },
]

export const alignments = [
  { value: 'left', label: 'Left' },
  { value: 'center', label: 'Center' },
  { value: 'right', label: 'Right' },
]

export const tasks = [
  { value: 'call', label: 'Call the bank' },
  { value: 'report', label: 'Write the report' },
  { value: 'meet', label: 'Team meeting' },
  { value: 'mail', label: 'Answer the mail' },
]

export const addressTree = [
  {
    value: 'tashkent',
    label: 'Toshkent',
    children: [
      {
        value: 'chilanzar',
        label: 'Chilonzor',
        children: [
          { value: 'ch-1', label: '1-mavze' },
          { value: 'ch-oz', label: 'Oʻzbekiston' },
        ],
      },
      { value: 'yunusabad', label: 'Yunusobod' },
    ],
  },
  {
    value: 'samarkand',
    label: 'Samarqand',
    children: [{ value: 'urgut', label: 'Urgut' }],
  },
]

export const orders = [
  { id: 1, customer: 'Ali Valiyev', city: 'Tashkent', total: 120 },
  { id: 2, customer: 'Dilnoza Rahimova', city: 'Samarkand', total: 310 },
  { id: 3, customer: 'Jasur Tursunov', city: 'Tashkent', total: 80 },
  { id: 4, customer: 'Nigora Aliyeva', city: 'Khiva', total: 15 },
  { id: 5, customer: 'Bekzod Qodirov', city: 'Nukus', total: 260 },
  { id: 6, customer: 'Malika Usmonova', city: 'Tashkent', total: 95 },
  { id: 7, customer: 'Sardor Ergashev', city: 'Bukhara', total: 175 },
]

export const orderColumns = [
  { key: 'customer', label: 'Customer', sortable: true },
  { key: 'city', label: 'City', sortable: true },
  { key: 'total', label: 'Total', sortable: true, align: 'end' },
]

/**
 * The code of a component that takes a list: the import, the list as it is, and the tag with
 * what is fixed, the list, and the attributes chosen.
 */
export function listTemplate(
  component: string,
  from: string,
  list: readonly [name: string, items: readonly Literal[]],
  fixed: readonly string[],
): Readonly<Record<string, (parts: { attrs: readonly string[]; values: Values }) => string>> {
  const [name, items] = list
  return {
    react: ({ attrs }) =>
      [
        `import { ${component} } from '@shapeon/react/${from}'`,
        '',
        ...listCode(name, items),
        '',
        `export function ${component}Example() {`,
        '  return (',
        openTag(component, [...fixed, `items={${name}}`, ...attrs], '    ', ' />'),
        '  )',
        '}',
        '',
      ].join('\n'),
    vue: ({ attrs }) =>
      [
        '<script setup lang="ts">',
        `import { ${component} } from '@shapeon/vue/${from}'`,
        '',
        ...listCode(name, items),
        '</script>',
        '',
        '<template>',
        openTag(component, [...fixed, `:items="${name}"`, ...attrs], '  ', ' />'),
        '</template>',
        '',
      ].join('\n'),
  }
}
