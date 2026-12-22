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
  checkItems,
  connectAccordion,
  type ItemData,
  type ItemValue,
  missingRoot,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  provide,
  toValue,
  useId,
  type VNodeChild,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import {
  anyProp,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { AccordionApi, AccordionItemOptions, AccordionOptions, ItemValue }

export interface UseAccordionOptions<Value extends ItemValue = ItemValue>
  extends AccordionOptions<Value> {
  onValueChange?: ((value: Value[]) => void) | undefined
}

/** State and attributes of an accordion, for your own markup. */
export type UseAccordionReturn = ComputedRef<AccordionApi<HTMLAttributes>>

const none: readonly ItemValue[] = []

/** The accordion without components: bind the attributes to your own elements with `v-bind`. */
export function useAccordion<Value extends ItemValue>(
  options: MaybeRefOrGetter<UseAccordionOptions<Value>>,
): UseAccordionReturn {
  const id = useId()
  const memory: AccordionMemory = { values: new Map() }
  const value = useControlled(() => toValue(options).value, none)
  const current = (): AccordionOptions => {
    const { onValueChange: _, ...rest } = toValue(options)
    return { ...rest, value: value.value }
  }
  const service = useMachine(
    accordionMachine,
    computed(() =>
      accordionMachineProps(id, current(), memory, (next) =>
        toValue(options).onValueChange?.(next as Value[]),
      ),
    ),
  )
  return computed(() =>
    connectAccordion<HTMLAttributes>(service, current(), memory, normalizeProps),
  )
}

const accordionKey: InjectionKey<UseAccordionReturn> = /* @__PURE__ */ Symbol('shapeon-accordion')
const itemKey: InjectionKey<() => AccordionItemOptions> =
  /* @__PURE__ */ Symbol('shapeon-accordion-item')

function useAccordionContext(part: string): UseAccordionReturn {
  const accordion = inject(accordionKey, null)
  if (!accordion) throw missingRoot(part, 'AccordionRoot')
  return accordion
}

function useItemContext(part: string): [UseAccordionReturn, () => AccordionItemOptions] {
  const accordion = useAccordionContext(part)
  const item = inject(itemKey, null)
  if (!item) throw missingRoot(part, 'AccordionItem')
  return [accordion, item]
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  multiple: optionalBoolean,
  collapsible: optionalBoolean,
  disabled: optionalBoolean,
  dir: anyProp,
}

export interface AccordionRootOptions<Value extends ItemValue = ItemValue>
  extends Omit<AccordionOptions<Value>, 'value'>,
    GivenApi<UseAccordionReturn> {
  /** The open items, for `v-model`. */
  modelValue?: readonly Value[] | undefined
  /** Called with the values of the items that are open now. */
  'onUpdate:modelValue'?: ((value: Value[]) => void) | undefined
}

export type AccordionRootProps<Value extends ItemValue = ItemValue> = PartProps<
  'div',
  AccordionRootOptions<Value>
>

/** Holds the state. Renders a `<div>` around the items. */
export const AccordionRoot: <Value extends ItemValue>(
  props: AccordionRootProps<Value>,
) => GenericResult<AccordionRootProps<Value>, DefaultSlot> = /* @__PURE__ */ define(
  'AccordionRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const accordion = useGiven('AccordionRoot', props, () =>
      useAccordion(() => {
        const { as: _, api: _api, modelValue, modelModifiers: _m, ...options } = props
        return {
          ...(options as AccordionOptions),
          value: modelValue as readonly ItemValue[] | undefined,
          onValueChange: (value) => emit('update:modelValue', value),
        }
      }),
    )
    provide(accordionKey, accordion)
    return () =>
      renderPart('div', props.as, attrs, raw(accordion.value.getRootProps()), slots.default)
  },
)

export type AccordionItemProps = PartProps<'div', AccordionItemOptions>

/** One item: its heading with the trigger, and its content. */
export const AccordionItem: PartComponent<'div', AccordionItemOptions> = /* @__PURE__ */ define(
  'AccordionItem',
  { value: { type: [String, Number], required: true }, disabled: optionalBoolean },
  [],
  (props, { attrs, slots }) => {
    const accordion = useAccordionContext('AccordionItem')
    const item = () => props as unknown as AccordionItemOptions
    provide(itemKey, item)
    return () =>
      renderPart('div', props.as, attrs, raw(accordion.value.getItemProps(item())), slots.default)
  },
)

export type AccordionHeadingProps = PartProps<'h3'>

/** The heading around the trigger: an `<h3>`, or another level with `as="h2"`. */
export const AccordionHeading: PartComponent<'h3'> = /* @__PURE__ */ define(
  'AccordionHeading',
  {},
  [],
  (props, { attrs, slots }) => {
    const accordion = useAccordionContext('AccordionHeading')
    return () =>
      renderPart('h3', props.as, attrs, raw(accordion.value.getHeadingProps()), slots.default)
  },
)

export type AccordionTriggerProps = PartProps<'button'>

/** The button that opens and closes its item. */
export const AccordionTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'AccordionTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const [accordion, item] = useItemContext('AccordionTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(accordion.value.getTriggerProps(item())),
        slots.default,
      )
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
  /* @__PURE__ */ define(
    'AccordionContent',
    { keepMounted: Boolean },
    [],
    (props, { attrs, slots }) => {
      const [accordion, item] = useItemContext('AccordionContent')
      return () => {
        if (!props.keepMounted && !accordion.value.isOpen(item().value)) return null
        return renderPart(
          'div',
          props.as,
          attrs,
          raw(accordion.value.getContentProps(item())),
          slots.default,
        )
      }
    },
  )

export type AccordionIndicatorProps = PartProps<'span'>

/** A mark that follows its item, such as a chevron: `data-state` is `open` or `closed`. */
export const AccordionIndicator: PartComponent<'span'> = /* @__PURE__ */ define(
  'AccordionIndicator',
  {},
  [],
  (props, { attrs, slots }) => {
    const [accordion, item] = useItemContext('AccordionIndicator')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(accordion.value.getIndicatorProps(item())),
        slots.default,
      )
  },
)

/** An item with its content. Extra fields come back in the slots. */
export interface AccordionItemData<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  content?: string | (() => VNodeChild) | undefined
}

/** The level of the headings: 3 unless it is 2 to 6. */
const headingOf = (level: unknown) =>
  `h${typeof level === 'number' && level >= 2 && level <= 6 ? Math.floor(level) : 3}`

export type AccordionProps<Item extends AccordionItemData = AccordionItemData> = PartProps<
  'div',
  AccordionRootOptions<Item['value']> & {
    /** The items: `value`, `label`, `disabled`, and their `content`. */
    items: readonly Item[]
    /** Keeps the content of closed items on the page, hidden. Default false. */
    keepMounted?: boolean | undefined
    /** The level of the headings around the triggers, 2 to 6, by the page's outline. Default 3. */
    headingLevel?: 2 | 3 | 4 | 5 | 6 | undefined
  }
>

export interface AccordionSlots<Item extends AccordionItemData = AccordionItemData> {
  /** Content of a trigger. Default: its `label`. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
  /** Content of an open item. Default: its `content`. */
  content?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * A whole accordion in one element. Each trigger stands in a heading and ends with an
 * `AccordionIndicator` for a chevron.
 *
 * @example
 * ```vue
 * <Accordion
 *   :items="[
 *     { value: 'delivery', label: 'How long is the delivery?', content: 'Two to three days.' },
 *     { value: 'return', label: 'Can I return an order?', content: 'Within fourteen days.' },
 *   ]"
 * />
 * ```
 */
export const Accordion: <Item extends AccordionItemData>(
  props: AccordionProps<Item>,
) => GenericResult<AccordionProps<Item>, AccordionSlots<Item>> = /* @__PURE__ */ define(
  'Accordion',
  {
    ...rootProps,
    items: { type: Array, required: true },
    keepMounted: Boolean,
    headingLevel: Number,
  },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    return () => {
      const { items, keepMounted, headingLevel, ...root } = props as unknown as AccordionProps
      checkItems('Accordion', items)
      return h(
        AccordionRoot as never,
        {
          ...root,
          ...attrs,
          'onUpdate:modelValue': (next: ItemValue[]) => emit('update:modelValue', next),
        },
        {
          default: () =>
            items.map((item) =>
              h(
                AccordionItem,
                { key: item.value, value: item.value, disabled: item.disabled },
                {
                  default: () => [
                    h(
                      AccordionHeading,
                      { as: headingOf(headingLevel) },
                      {
                        default: () =>
                          h(AccordionTrigger, null, {
                            default: () => [
                              slots.item ? slots.item({ item }) : item.label,
                              h(AccordionIndicator),
                            ],
                          }),
                      },
                    ),
                    h(
                      AccordionContent,
                      { keepMounted },
                      {
                        default: () =>
                          slots.content
                            ? slots.content({ item })
                            : typeof item.content === 'function'
                              ? item.content()
                              : item.content,
                      },
                    ),
                  ],
                },
              ),
            ),
        },
      )
    }
  },
)
