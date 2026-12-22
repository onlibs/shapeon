/**
 * Sections that open and close under their headings, one at a time or several.
 *
 * @packageDocumentation
 */

import {
  type AccordionApi,
  type AccordionItemOptions,
  type AccordionMemory,
  type AccordionOptions,
  accordionMachine,
  accordionMachineProps,
  accordionOptionKeys,
  checkItems,
  connectAccordion,
  type ItemData,
  type ItemValue,
  missingRoot,
  splitProps,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useId,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { AccordionApi, AccordionItemOptions, AccordionOptions, ItemValue }

export interface UseAccordionOptions<Value extends ItemValue = ItemValue>
  extends AccordionOptions<Value> {
  /** Called with the values of the items that are open now. */
  onValueChange?: ((value: Value[]) => void) | undefined
}

/** State and attributes of an accordion, for your own markup. */
export type UseAccordionReturn = AccordionApi<HTMLAttributes<HTMLElement>>

const none: readonly ItemValue[] = []

/** The accordion without components: spread the attributes on your own elements. */
export function useAccordion<Value extends ItemValue>(
  options: UseAccordionOptions<Value>,
): UseAccordionReturn {
  const { onValueChange, ...rest } = options
  rest.value = useControlled(rest.value, none) as readonly Value[] | undefined
  const [memory] = useState<AccordionMemory>(() => ({ values: new Map() }))
  const service = useMachine(
    accordionMachine,
    accordionMachineProps(useId(), rest, memory, (value) => onValueChange?.(value as Value[])),
  )
  return connectAccordion(service, rest, memory, normalizeProps)
}

const AccordionContext = /* @__PURE__ */ createContext<UseAccordionReturn | null>(null)
const ItemContext = /* @__PURE__ */ createContext<AccordionItemOptions | null>(null)

function useAccordionContext(part: string): UseAccordionReturn {
  const context = useContext(AccordionContext)
  if (!context) throw missingRoot(part, 'AccordionRoot')
  return context
}

function useItemContext(part: string): [UseAccordionReturn, AccordionItemOptions] {
  const accordion = useAccordionContext(part)
  const item = useContext(ItemContext)
  if (!item) throw missingRoot(part, 'AccordionItem')
  return [accordion, item]
}

export type AccordionRootProps<Value extends ItemValue = ItemValue> = UseAccordionOptions<Value> &
  GivenApi<UseAccordionReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseAccordionOptions | 'api'>

const rootKeys: Record<keyof UseAccordionOptions, true> = {
  ...accordionOptionKeys,
  onValueChange: true,
}

/** Holds the state. Renders a `<div>` around the items. */
export const AccordionRoot: <Value extends ItemValue>(
  props: AccordionRootProps<Value>,
) => ReactNode = /* @__PURE__ */ definePart('AccordionRoot', (props, ref) => {
  const { api: given, ...own } = props
  const [options, rest] = splitProps<UseAccordionOptions>(own, rootKeys)
  const accordion = useGiven('AccordionRoot', given, useAccordion, options)
  return (
    <AccordionContext.Provider value={accordion}>
      {renderPart('div', rest, { ...accordion.getRootProps() }, ref)}
    </AccordionContext.Provider>
  )
}) as never

export type AccordionItemProps = PartProps<'div', AccordionItemOptions>

/** One item: its heading with the trigger, and its content. */
export const AccordionItem: PartComponent<'div', AccordionItemOptions> = /* @__PURE__ */ definePart<
  'div',
  AccordionItemOptions
>('AccordionItem', ({ value, disabled, ...props }, ref) => {
  const accordion = useAccordionContext('AccordionItem')
  const item = { value, disabled } as AccordionItemOptions
  return (
    <ItemContext.Provider value={item}>
      {renderPart('div', props, { ...accordion.getItemProps(item) }, ref)}
    </ItemContext.Provider>
  )
})

export type AccordionHeadingProps = PartProps<'h3'>

/** The heading around the trigger: an `<h3>`, or another level with `as="h2"`. */
export const AccordionHeading: PartComponent<'h3'> = /* @__PURE__ */ definePart<'h3'>(
  'AccordionHeading',
  (props, ref) =>
    renderPart('h3', props, { ...useAccordionContext('AccordionHeading').getHeadingProps() }, ref),
)

export type AccordionTriggerProps = PartProps<'button'>

/** The button that opens and closes its item. */
export const AccordionTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'AccordionTrigger',
  (props, ref) => {
    const [accordion, item] = useItemContext('AccordionTrigger')
    return renderPart('button', props, { ...accordion.getTriggerProps(item) }, ref)
  },
)

export interface AccordionContentOptions {
  /**
   * Keeps the content on the page while its item is closed, hidden. What is typed in it stays,
   * and search engines see it. Default false: only open items draw their content.
   */
  keepMounted?: boolean | undefined
}

export type AccordionContentProps = PartProps<'div', AccordionContentOptions>

/** What its item shows when it is open. */
export const AccordionContent: PartComponent<'div', AccordionContentOptions> =
  /* @__PURE__ */ definePart<'div', AccordionContentOptions>(
    'AccordionContent',
    ({ keepMounted, ...props }, ref) => {
      const [accordion, item] = useItemContext('AccordionContent')
      if (!keepMounted && !accordion.isOpen(item.value)) return null
      return renderPart('div', props, { ...accordion.getContentProps(item) }, ref)
    },
  )

export type AccordionIndicatorProps = PartProps<'span'>

/** A mark that follows its item, such as a chevron: `data-state` is `open` or `closed`. */
export const AccordionIndicator: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'AccordionIndicator',
  (props, ref) => {
    const [accordion, item] = useItemContext('AccordionIndicator')
    return renderPart('span', props, { ...accordion.getIndicatorProps(item) }, ref)
  },
)

/** An item with its content. Extra fields come back in `renderItem` and `renderContent`. */
export interface AccordionItemData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  content?: ReactNode
}

/** The level of the headings: 3 unless it is 2 to 6. */
const headingOf = (level: unknown) =>
  `h${typeof level === 'number' && level >= 2 && level <= 6 ? Math.floor(level) : 3}` as 'h3'

export type AccordionProps<Item extends AccordionItemData = AccordionItemData> =
  UseAccordionOptions<Item['value']> &
    GivenApi<UseAccordionReturn> & {
      /** The items: `value`, `label`, `disabled`, and their `content`. */
      items: readonly Item[]
      /** Content of a trigger. Default: its `label`. */
      renderItem?: ((item: Item) => ReactNode) | undefined
      /** Content of an open item. Default: its `content`. */
      renderContent?: ((item: Item) => ReactNode) | undefined
      /** Keeps the content of closed items on the page, hidden. Default false. */
      keepMounted?: boolean | undefined
      /** The level of the headings around the triggers, 2 to 6, by the page's outline. Default 3. */
      headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined
    } & Omit<ComponentPropsWithRef<'div'>, keyof UseAccordionOptions | 'children'>

/**
 * A whole accordion in one element. Each trigger stands in a heading and ends with an
 * `AccordionIndicator` for a chevron.
 *
 * @example
 * ```tsx
 * <Accordion
 *   items={[
 *     { value: 'delivery', label: 'How long is the delivery?', content: 'Two to three days.' },
 *     { value: 'return', label: 'Can I return an order?', content: 'Within fourteen days.' },
 *   ]}
 * />
 * ```
 */
export function Accordion<Item extends AccordionItemData>({
  items,
  renderItem,
  renderContent,
  keepMounted,
  headingLevel,
  ...root
}: AccordionProps<Item>): ReactNode {
  checkItems('Accordion', items)
  const heading = headingOf(headingLevel)
  return (
    <AccordionRoot {...(root as AccordionRootProps)}>
      {items.map((item) => (
        <AccordionItem key={item.value} value={item.value} disabled={item.disabled}>
          <AccordionHeading as={heading}>
            <AccordionTrigger>
              {renderItem ? renderItem(item) : item.label}
              <AccordionIndicator />
            </AccordionTrigger>
          </AccordionHeading>
          <AccordionContent keepMounted={keepMounted}>
            {renderContent ? renderContent(item) : item.content}
          </AccordionContent>
        </AccordionItem>
      ))}
    </AccordionRoot>
  )
}
