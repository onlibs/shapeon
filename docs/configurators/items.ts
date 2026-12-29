// The items of the Menu, Select and Combobox configurators: given to the preview, and written by
// the code as they are, so the code a reader copies has them.
import { type Literal, literal } from '../.vitepress/theme/configurator'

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

/** `const cities = [ … ]`: a list of items as the code writes it, its texts escaped. */
export function listCode(name: string, items: readonly Literal[]): string[] {
  return [`const ${name} = [`, ...items.map((item) => `  ${literal(item)},`), ']']
}
