import {
  connect,
  type Props as EngineProps,
  type Machine,
  machine,
  type Service,
} from '@zag-js/accordion'
import { type Attrs, type Defined, type Normalize, partsOf, plain } from './attrs'
import { idOf } from './control'
import type { ItemValue } from './items'

export interface AccordionOptions<Value extends ItemValue = ItemValue> {
  /** The open items. Set it together with the change handler to control it. */
  value?: readonly Value[] | undefined
  /** The items that are open at first, when `value` is not set. Default: none. */
  defaultValue?: readonly Value[] | undefined
  /** Several items can be open at once. Default false: opening one closes the one that was open. */
  multiple?: boolean | undefined
  /**
   * With one item open at a time, its trigger closes it again. Default true. With false, once one
   * is open, one stays open, and its trigger says that it cannot be pressed.
   */
  collapsible?: boolean | undefined
  /** No item opens or closes. */
  disabled?: boolean | undefined
  /** Direction of the text. Default: that of the page. */
  dir?: 'ltr' | 'rtl' | undefined
}

export const accordionOptionKeys: Record<keyof AccordionOptions, true> = {
  value: true,
  defaultValue: true,
  multiple: true,
  collapsible: true,
  disabled: true,
  dir: true,
}

export const accordionMachine: Machine = machine

/** The engine knows values as text. These are the values the app gave, by their text. */
export interface AccordionMemory {
  values: Map<string, ItemValue>
}

/** One item, as its parts name it. */
export interface AccordionItemOptions {
  /** Which item it is. Unique in the accordion. */
  value: ItemValue
  /** The item does not open or close; the keyboard skips its trigger. */
  disabled?: boolean | undefined
}

/** A list from the app as text for the engine; anything that is not a list, as not set. */
function toKeys(
  values: readonly ItemValue[] | null | undefined,
  memory: AccordionMemory,
): string[] | undefined {
  if (!Array.isArray(values)) return undefined
  return values.map((value) => {
    const key = String(value)
    memory.values.set(key, value)
    return key
  })
}

const fromKeys = (keys: readonly string[], memory: AccordionMemory): ItemValue[] =>
  keys.map((key) => memory.values.get(key) ?? key)

/** Options for the engine. The names of the engine stay in this file. */
export function accordionMachineProps(
  id: string,
  options: AccordionOptions,
  memory: AccordionMemory,
  onValueChange: (value: ItemValue[]) => void,
): Defined<EngineProps> {
  const { value, defaultValue, collapsible, ...rest } = options
  // The engine opens every value it is given; with one at a time, the first one only.
  const open = (values: readonly ItemValue[] | null | undefined) =>
    options.multiple ? toKeys(values, memory) : toKeys(values, memory)?.slice(0, 1)
  return {
    ...rest,
    id,
    ids: {
      item: (key) => idOf(id, 'item', key),
      itemTrigger: (key) => idOf(id, 'trigger', key),
      itemContent: (key) => idOf(id, 'content', key),
    },
    value: open(value),
    defaultValue: open(defaultValue),
    collapsible: collapsible ?? true,
    onValueChange: (details) => onValueChange(fromKeys(details.value, memory)),
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<EngineProps>
}

export interface AccordionApi<Props = Attrs> {
  /** The open items. */
  value: ItemValue[]
  /** Opens these items and closes the others: the change handler is called. */
  setValue(value: readonly ItemValue[]): void
  /** Whether the item is open. */
  isOpen(value: ItemValue): boolean
  getRootProps(): Props
  /** Around one item: its heading and its content. */
  getItemProps(item: AccordionItemOptions): Props
  /** The heading around the trigger, such as an `<h3>`: it puts the item in the page's outline. */
  getHeadingProps(): Props
  /** The button that opens and closes the item. */
  getTriggerProps(item: AccordionItemOptions): Props
  /** What the item shows when it is open. */
  getContentProps(item: AccordionItemOptions): Props
  /** A mark that follows the item, such as a chevron that turns. Hidden from screen readers. */
  getIndicatorProps(item: AccordionItemOptions): Props
}

export function connectAccordion<Props = Attrs>(
  service: Service,
  options: AccordionOptions,
  memory: AccordionMemory,
  normalize: Normalize,
): AccordionApi<Props> {
  const api = connect(service, plain)
  const part = partsOf<Props>('accordion', normalize)
  const engine = ({ value, disabled }: AccordionItemOptions) => {
    const key = String(value)
    memory.values.set(key, value)
    return { value: key, disabled }
  }
  return {
    value: fromKeys(api.value, memory),
    setValue: (value) => api.setValue(toKeys(value, memory) ?? []),
    isOpen: (value) => api.value.includes(String(value)),
    getRootProps: () => part('root', api.getRootProps()),
    getItemProps: (item) => part('item', api.getItemProps(engine(item))),
    getHeadingProps: () => part('heading', {}),
    getTriggerProps: (item) => {
      const own = engine(item)
      const open = api.value.includes(own.value)
      // One stays open: its trigger cannot close it, and says so (WAI-ARIA accordion).
      const locked = !options.multiple && options.collapsible === false && open
      const attrs = api.getItemTriggerProps(own) as Attrs & {
        onFocus: () => void
        onClick: (event: Event) => void
      }
      return part('trigger', attrs, {
        'aria-disabled': locked ? 'true' : undefined,
        // Closed content may not be on the page: no link to an element that is not there. The
        // engine finds the triggers by `data-controls`, which stays.
        ...(!open && { 'aria-controls': undefined }),
        // The engine takes a click only after a focus, which a click does not always give:
        // Firefox on a Mac, a screen reader, `click()`. A second focus changes nothing.
        onClick: (event: Event) => {
          if (event.defaultPrevented) return
          attrs.onFocus()
          attrs.onClick(event)
        },
      })
    },
    // No `region`: one landmark for each open item crowds the list of landmarks (WAI-ARIA says
    // to leave it out when many may open), and a named one in each crashed Firefox under test.
    // The trigger's `aria-expanded` and `aria-controls` say what it opens.
    getContentProps: (item) =>
      part('content', api.getItemContentProps(engine(item)), {
        role: undefined,
        'aria-labelledby': undefined,
      }),
    getIndicatorProps: (item) => part('indicator', api.getItemIndicatorProps(engine(item))),
  }
}
