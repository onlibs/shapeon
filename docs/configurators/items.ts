// The items of the configurators that take a list (Menu, Select, Combobox, Tabs, Accordion, Steps,
// ToggleGroup, DataTable): given to the preview, and written by the code as they are, so the code
// a reader copies has them.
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
 * `const cities = [ … ]`: a list of items as the code writes it, its texts escaped. An item too
 * wide for a line has each of its keys on a line of its own, as Prettier writes it.
 */
export function listCode(name: string, items: readonly Literal[]): string[] {
  const line = (item: Literal) => {
    const one = `  ${literal(item)},`
    if (one.length <= WIDTH || typeof item !== 'object' || Array.isArray(item)) return [one]
    const entries = Object.entries(item as Record<string, Literal>)
    return ['  {', ...entries.map(([key, value]) => `    ${key}: ${literal(value)},`), '  },']
  }
  return [`const ${name} = [`, ...items.flatMap(line), ']']
}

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
