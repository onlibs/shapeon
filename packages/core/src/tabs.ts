import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/tabs'
import { type Attrs, type Defined, flag, type Normalize, partsOf, plain } from './attrs'
import { idOf } from './control'
import { checkItems, type ItemData, type ItemValue, keyOf, toKey } from './items'

export interface TabsOptions<Value extends ItemValue = ItemValue> {
  /** The open tab, `null` for none. Set it together with the change handler to control it. */
  value?: Value | null | undefined
  /** The tab that is open at first, when `value` is not set. */
  defaultValue?: Value | null | undefined
  /** Which arrow keys move between the tabs. Default `horizontal`. */
  orientation?: 'horizontal' | 'vertical' | undefined
  /**
   * `automatic`: arrow keys open the tab they reach. `manual`: they only move the focus, and
   * Enter or Space opens it; better when a panel loads slowly. Default `automatic`.
   */
  activation?: 'automatic' | 'manual' | undefined
  /** Direction of the text and of the arrow keys. Default: that of the page. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const tabsOptionKeys: Record<keyof TabsOptions, true> = {
  value: true,
  defaultValue: true,
  orientation: true,
  activation: true,
  dir: true,
}

export const tabsMachine: Machine = machine

/** The engine knows values as text. This is the last one that was used, as the app gave it. */
export interface TabsMemory {
  value: ItemValue | null
}

/** The value that a key of the engine stands for. */
function fromKey(
  key: string | null | undefined,
  options: TabsOptions,
  memory: TabsMemory,
): ItemValue | null {
  if (key == null) return null
  for (const value of [memory.value, options.value, options.defaultValue])
    if (value != null && String(value) === key) return value
  return key
}

/** Options for the engine. The names of the engine stay in this file. */
export function tabsMachineProps(
  id: string,
  options: TabsOptions,
  memory: TabsMemory,
  onValueChange: (value: ItemValue) => void,
): Defined<EngineProps> {
  const { value, defaultValue, activation, ...rest } = options
  return {
    ...rest,
    id,
    ids: {
      trigger: (key) => idOf(id, 'tab', key),
      content: (key) => idOf(id, 'panel', key),
    },
    value: toKey(value),
    defaultValue: toKey(defaultValue),
    activationMode: activation,
    onValueChange: (details) => {
      const next = fromKey(details.value, options, memory)
      if (next !== null) onValueChange(next)
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface TabsApi<Props = Attrs> {
  /** The open tab; `null` for none. */
  value: ItemValue | null
  /** Opens a tab: the change handler is called. */
  setValue(value: ItemValue): void
  getRootProps(): Props
  /** The element around the tabs. Give it an `aria-label`. */
  getListProps(): Props
  getTriggerProps(tab: { value: ItemValue; disabled?: boolean | undefined }): Props
  getContentProps(value: ItemValue): Props
}

export function connectTabs<Props = Attrs>(
  service: Service,
  options: TabsOptions,
  memory: TabsMemory,
  normalize: Normalize,
): TabsApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('tabs', normalize)
  const state = (value: ItemValue) => ({
    'data-state': api.value === String(value) ? 'active' : 'inactive',
  })
  return {
    value: fromKey(api.value, options, memory),
    setValue: (value) => {
      memory.value = value
      api.setValue(String(value))
    },
    getRootProps: () => part('root', api.getRootProps()),
    getListProps: () => part('list', api.getListProps()),
    getTriggerProps: ({ value, disabled }) => {
      const attrs = api.getTriggerProps({ value: String(value), disabled }) as Attrs & {
        onFocus: () => void
        onClick: (event: Event) => void
      }
      return part('trigger', attrs, {
        ...state(value),
        // With none open, no tab would be reached with the keyboard.
        ...(api.value === null && { tabIndex: 0 }),
        'aria-disabled': undefined,
        'data-disabled': flag(disabled),
        // The engine opens a tab only after its focus or its click.
        onFocus: () => {
          memory.value = value
          attrs.onFocus()
        },
        onClick: (event: Event) => {
          memory.value = value
          attrs.onClick(event)
        },
      })
    },
    getContentProps: (value) =>
      part('content', api.getContentProps({ value: String(value) }), state(value)),
  }
}

/** The tab to open when the app says nothing, or when the open one is no longer there. */
export function openTab<Item extends ItemData>(
  items: readonly Item[],
  value: ItemValue | null | undefined,
): ItemValue | null {
  checkItems('Tabs', items)
  if (value === null) return null
  const key = toKey(value)
  const item =
    items.find((one) => keyOf(one) === key) ?? items.find((one) => !one.disabled) ?? items[0]
  return item ? item.value : null
}
