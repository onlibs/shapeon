/**
 * Several panels in one place, one of them open.
 *
 * @packageDocumentation
 */

import {
  connectTabs,
  type ItemData,
  type ItemValue,
  missingRoot,
  openTab,
  type TabsApi,
  type TabsMemory,
  type TabsOptions,
  tabsMachine,
  tabsMachineProps,
  warn,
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
  onMounted,
  provide,
  shallowRef,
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

export type { ItemValue, TabsApi, TabsOptions }

export interface UseTabsOptions<Value extends ItemValue = ItemValue> extends TabsOptions<Value> {
  onValueChange?: ((value: Value) => void) | undefined
}

/** State and attributes of tabs, for your own markup. */
export type UseTabsReturn = ComputedRef<TabsApi<HTMLAttributes>>

/** The tabs without components: bind the attributes to your own elements with `v-bind`. */
export function useTabs<Value extends ItemValue>(
  options: MaybeRefOrGetter<UseTabsOptions<Value>>,
): UseTabsReturn {
  const id = useId()
  const memory: TabsMemory = { value: null }
  const value = useControlled(() => toValue(options).value, null)
  const current = (): TabsOptions => {
    const { onValueChange: _, ...rest } = toValue(options)
    return { ...rest, value: value.value }
  }
  const { value: first, defaultValue } = toValue(options)
  onMounted(() => {
    if (first === undefined && defaultValue === undefined)
      warn('Tabs: set a value or `defaultValue`, or no panel is open at first.')
  })
  const service = useMachine(
    tabsMachine,
    computed(() =>
      tabsMachineProps(id, current(), memory, (next) =>
        toValue(options).onValueChange?.(next as Value),
      ),
    ),
  )
  return computed(() => connectTabs<HTMLAttributes>(service, current(), memory, normalizeProps))
}

const tabsKey: InjectionKey<UseTabsReturn> = /* @__PURE__ */ Symbol('shapeon-tabs')

function useTabsContext(part: string): UseTabsReturn {
  const tabs = inject(tabsKey, null)
  if (!tabs) throw missingRoot(part, 'TabsRoot')
  return tabs
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  orientation: anyProp,
  activation: anyProp,
  dir: anyProp,
}

export interface TabsRootOptions<Value extends ItemValue = ItemValue>
  extends Omit<TabsOptions<Value>, 'value'>,
    GivenApi<UseTabsReturn> {
  /** The open tab, for `v-model`. `null` for none. */
  modelValue?: Value | null | undefined
  /** Called with the value of the tab that opens. */
  'onUpdate:modelValue'?: ((value: Value) => void) | undefined
}

export type TabsRootProps<Value extends ItemValue = ItemValue> = PartProps<
  'div',
  TabsRootOptions<Value>
>

/** Holds the state. Renders a `<div>` around the tabs and the panels. */
export const TabsRoot: <Value extends ItemValue>(
  props: TabsRootProps<Value>,
) => GenericResult<TabsRootProps<Value>, DefaultSlot> = /* @__PURE__ */ define(
  'TabsRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const tabs = useGiven('TabsRoot', props, () =>
      useTabs(() => {
        const { as: _, api: _api, modelValue, modelModifiers: _m, ...options } = props
        return {
          ...(options as TabsOptions),
          value: modelValue as ItemValue | null | undefined,
          onValueChange: (value) => emit('update:modelValue', value),
        }
      }),
    )
    provide(tabsKey, tabs)
    return () => renderPart('div', props.as, attrs, raw(tabs.value.getRootProps()), slots.default)
  },
)

export type TabsListProps = PartProps<'div'>

/** The row of tabs. Give it an `aria-label`. */
export const TabsList: PartComponent<'div'> = /* @__PURE__ */ define(
  'TabsList',
  {},
  [],
  (props, { attrs, slots }) => {
    const tabs = useTabsContext('TabsList')
    return () => renderPart('div', props.as, attrs, raw(tabs.value.getListProps()), slots.default)
  },
)

export interface TabsTriggerOptions {
  /** Which panel it opens. */
  value: ItemValue
  disabled?: boolean | undefined
}

export type TabsTriggerProps = PartProps<'button', TabsTriggerOptions>

/** One tab. */
export const TabsTrigger: PartComponent<'button', TabsTriggerOptions> = /* @__PURE__ */ define(
  'TabsTrigger',
  { value: { type: [String, Number], required: true }, disabled: optionalBoolean },
  [],
  (props, { attrs, slots }) => {
    const tabs = useTabsContext('TabsTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(tabs.value.getTriggerProps(props as unknown as TabsTriggerOptions)),
        slots.default,
      )
  },
)

export interface TabsContentOptions {
  /** The value of its tab. */
  value: ItemValue
  /**
   * Keeps the panel on the page while another one is open, hidden. What is typed in it stays,
   * and search engines see it. Default false: only the open panel is drawn.
   */
  keepMounted?: boolean | undefined
}

export type TabsContentProps = PartProps<'div', TabsContentOptions>

/** One panel. */
export const TabsContent: PartComponent<'div', TabsContentOptions> = /* @__PURE__ */ define(
  'TabsContent',
  { value: { type: [String, Number], required: true }, keepMounted: Boolean },
  [],
  (props, { attrs, slots }) => {
    const tabs = useTabsContext('TabsContent')
    return () => {
      const value = props.value as ItemValue
      const open = tabs.value.value !== null && String(tabs.value.value) === String(value)
      if (!props.keepMounted && !open) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(tabs.value.getContentProps(value)),
        slots.default,
      )
    }
  },
)

/** A tab with its panel. Extra fields come back in the slots. */
export interface TabItem<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  content?: string | (() => VNodeChild) | undefined
}

export type TabsProps<Item extends TabItem = TabItem> = PartProps<
  'div',
  TabsRootOptions<Item['value']> & {
    /** The tabs: `value`, `label` and `disabled`; their panels come from slots. */
    items: readonly Item[]
    /** Keeps every panel on the page, hidden while another one is open. Default false. */
    keepMounted?: boolean | undefined
  }
>

export interface TabsSlots<Item extends TabItem = TabItem> {
  /** Content of a tab. Default: its `label`. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
  /** Content of a panel. Default: its `content`. */
  content?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * Whole tabs in one element. Without `v-model` and `default-value` the first tab is open. Give
 * it an `aria-label`: it goes to the row of tabs.
 *
 * @example
 * ```vue
 * <Tabs
 *   aria-label="Plans"
 *   :items="[
 *     { value: 'month', label: 'Monthly', content: 'Pay every month.' },
 *     { value: 'year', label: 'Yearly', content: 'Two months for free.' },
 *   ]"
 * />
 * ```
 */
export const Tabs: <Item extends TabItem>(
  props: TabsProps<Item>,
) => GenericResult<TabsProps<Item>, TabsSlots<Item>> = /* @__PURE__ */ define(
  'Tabs',
  { ...rootProps, items: { type: Array, required: true }, keepMounted: Boolean },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const controlled = useControlled(() => props.modelValue as ItemValue | null | undefined, null)
    const own = shallowRef(props.defaultValue as ItemValue | null | undefined)
    return () => {
      const { items, keepMounted, defaultValue: _, ...root } = props as unknown as TabsProps
      const { 'aria-label': label, 'aria-labelledby': labelledBy, ...rest } = attrs
      const value = controlled.value
      return h(
        TabsRoot as never,
        {
          ...root,
          ...rest,
          // With an `api`, its hook has the value.
          ...(root.api === undefined && {
            modelValue: openTab(items, value === undefined ? own.value : value),
            'onUpdate:modelValue': (next: ItemValue) => {
              own.value = next
              emit('update:modelValue', next)
            },
          }),
        },
        {
          default: () => [
            h(
              TabsList,
              { 'aria-label': label as string, 'aria-labelledby': labelledBy as string },
              {
                default: () =>
                  items.map((item) =>
                    h(
                      TabsTrigger,
                      { key: item.value, value: item.value, disabled: item.disabled },
                      { default: () => (slots.item ? slots.item({ item }) : item.label) },
                    ),
                  ),
              },
            ),
            items.map((item) =>
              h(
                TabsContent,
                { key: item.value, value: item.value, keepMounted },
                {
                  default: () =>
                    slots.content
                      ? slots.content({ item })
                      : typeof item.content === 'function'
                        ? item.content()
                        : item.content,
                },
              ),
            ),
          ],
        },
      )
    }
  },
)
