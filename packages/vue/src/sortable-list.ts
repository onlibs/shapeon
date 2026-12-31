/**
 * A list put in order by hand: dragged with a mouse, a finger or a pen, or moved with the keys.
 *
 * @packageDocumentation
 */

import {
  connectSortableList,
  createSortableListRuntime,
  type ItemData,
  type ItemValue,
  missingRoot,
  type SortableDrag,
  type SortableListApi,
  type SortableListChange,
  type SortableListOptions,
  type SortableMove,
  sortableListItems,
  sortableListRuntime,
  stopSortableList,
  trackGroupReset,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { shownSlot } from './internal/input'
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
import { useTexts } from './internal/texts'

export type {
  ItemData,
  ItemValue,
  SortableListApi,
  SortableListChange,
  SortableListOptions,
  SortableMove,
}

export interface UseSortableListOptions<Item extends ItemData = ItemData>
  extends SortableListOptions<Item> {
  /** Called with the new order; `details.move` tells what moved, `null` after a form reset. */
  onValueChange?: ((value: Item['value'][], details: SortableListChange<Item>) => void) | undefined
}

/** State and attributes of a sortable list, for your own markup. */
export type UseSortableListReturn<Item extends ItemData = ItemData> = ComputedRef<
  SortableListApi<Item, HTMLAttributes>
>

/** The sortable list without components: bind the attributes to your own elements with `v-bind`. */
export function useSortableList<Item extends ItemData>(
  options: MaybeRefOrGetter<UseSortableListOptions<Item>>,
): UseSortableListReturn<Item> {
  const id = `${useId()}-sortable`
  const texts = useTexts()
  const controlled = useControlled(() => toValue(options).value, [])
  const own = shallowRef(toValue(options).defaultValue)
  // The first order that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (value) => {
      if (first === undefined) first = value
    },
  )
  const drag = shallowRef<SortableDrag | null>(null)
  const announcement = shallowRef('')
  const labelled = shallowRef(false)
  const runtime = createSortableListRuntime()
  runtime.labelled = (on) => {
    labelled.value = on
  }
  const api = computed(() => {
    const { onValueChange: _, ...rest } = toValue(options)
    return connectSortableList<Item, HTMLAttributes>(
      {
        id,
        value: (controlled.value ?? own.value) as Item['value'][] | undefined,
        drag: drag.value,
        announcement: announcement.value,
        options: rest,
        texts: texts.value,
        labelled: labelled.value,
      },
      {
        setDrag: (next) => {
          drag.value = next
        },
        commit: (order, move) => {
          own.value = order
          toValue(options).onValueChange?.(order, {
            items: sortableListItems(Array.isArray(rest.items) ? rest.items : [], order),
            move: move ?? null,
          })
        },
        announce: (text) => {
          announcement.value = text
        },
      },
      runtime,
      normalizeProps,
    )
  })
  // Items slide into place once they are drawn, whichever component drew them.
  watch(api, (now) => now.settle(), { flush: 'post' })
  let stopReset: (() => void) | undefined
  onMounted(() => {
    // A form reset puts back the order at first.
    stopReset = trackGroupReset(
      () => ({
        rootId: id,
        form: toValue(options).form,
        onReset: () => {
          stopSortableList(runtime)
          drag.value = null
          const order = toValue(options).defaultValue ?? first
          api.value.setValue(Array.isArray(order) ? [...(order as Item['value'][])] : [])
        },
      }),
      { current: false },
    )
  })
  onBeforeUnmount(() => {
    stopReset?.()
    stopSortableList(runtime)
  })
  return madeIn(api, null, () => toValue(options))
}

const sortableListKey: InjectionKey<UseSortableListReturn> =
  /* @__PURE__ */ Symbol('shapeon-sortable-list')
const sortableItemKey: InjectionKey<() => ItemData> =
  /* @__PURE__ */ Symbol('shapeon-sortable-item')

function useSortableListContext(part: string): UseSortableListReturn {
  const api = inject(sortableListKey, null)
  if (!api) throw missingRoot(part, 'SortableListRoot')
  return api
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  // Required unless an `api` is given: the types say which.
  items: anyProp,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  orientation: anyProp,
  disabled: optionalBoolean,
  canMove: anyProp,
  name: anyProp,
  form: anyProp,
}

export interface SortableListRootOptions<Item extends ItemData = ItemData>
  extends Omit<SortableListOptions<Item>, 'value'>,
    GivenApi<UseSortableListReturn<Item>> {
  /** The order, for `v-model`. */
  modelValue?: readonly Item['value'][] | undefined
  /** The second argument tells what moved, or `move: null` after a form reset. */
  'onUpdate:modelValue'?:
    | ((value: Item['value'][], details: SortableListChange<Item>) => void)
    | undefined
}

export type SortableListRootProps<Item extends ItemData = ItemData> = PartProps<
  'div',
  OptionsOrApi<SortableListRootOptions<Item>, UseSortableListReturn<Item>>
>

/**
 * Holds the state. Renders a `<div>` with what a screen reader is told, the place where the
 * dragged copy goes, and the values of a form; without a slot, the list itself.
 */
export const SortableListRoot: <Item extends ItemData>(
  props: SortableListRootProps<Item>,
) => GenericResult<SortableListRootProps<Item>, DefaultSlot> = /* @__PURE__ */ define(
  'SortableListRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('SortableListRoot', props, () =>
      useSortableList(() => {
        const { as: _, api: _api, modelValue, modelModifiers: _m, ...options } = props
        return {
          ...(options as unknown as SortableListOptions),
          value: modelValue as ItemValue[] | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
        }
      }),
    )
    provide(sortableListKey, api)
    return () => {
      const list = api.value
      return renderPart('div', props.as, attrs, raw(list.getRootProps()), () => [
        slots.default ? slots.default() : h(SortableListContent),
        h('div', raw(list.getInstructionsProps()), list.instructions),
        h('div', raw(list.getStatusProps()), list.announcement),
        h('div', raw(list.getOverlayProps())),
        list.formValues.map((one) =>
          h('input', { key: one, ...raw(list.getHiddenInputProps(one)) }),
        ),
      ])
    }
  },
)

export type SortableListLabelProps = PartProps<'div'>

/** The name of the list. */
export const SortableListLabel: PartComponent<'div'> = /* @__PURE__ */ define(
  'SortableListLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useSortableListContext('SortableListLabel')
    onMounted(() => sortableListRuntime(api.value)?.labelled?.(true))
    onBeforeUnmount(() => sortableListRuntime(api.value)?.labelled?.(false))
    return () => renderPart('div', props.as, attrs, raw(api.value.getLabelProps()), slots.default)
  },
)

/** An item with its handle first, then its content. */
const itemWithHandle = (one: ItemData, content: () => VNodeChild) =>
  h(
    SortableListItem,
    { key: String(one.value), item: one },
    { default: () => [h(SortableListHandle), content()] },
  )

export type SortableListContentProps = PartProps<'ul'>

/** The list: a `<ul>`. Without a slot, an item with a handle and its text for each item. */
export const SortableListContent: PartComponent<'ul'> = /* @__PURE__ */ define(
  'SortableListContent',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useSortableListContext('SortableListContent')
    return () =>
      renderPart(
        'ul',
        props.as,
        attrs,
        raw(api.value.getContentProps()),
        slots.default ?? (() => api.value.items.map((one) => itemWithHandle(one, () => one.label))),
      )
  },
)

export type SortableListItemProps<Item extends ItemData = ItemData> = PartProps<
  'li',
  { item: Item }
>

/** One item: an `<li>`, dragged from anywhere on it but its own controls. Give it its `item`. */
export const SortableListItem: PartComponent<'li', { item: ItemData }> = /* @__PURE__ */ define(
  'SortableListItem',
  { item: anyProp },
  [],
  (props, { attrs, slots }) => {
    const api = useSortableListContext('SortableListItem')
    provide(sortableItemKey, () => props.item as ItemData)
    return () =>
      renderPart(
        'li',
        props.as,
        attrs,
        raw(api.value.getItemProps({ item: props.item as ItemData })),
        slots.default,
      )
  },
)

export type SortableListHandleProps = PartProps<'button'>

/** The button that moves its item: dragged at once, or with the keys. Put it in an item. */
export const SortableListHandle: PartComponent<'button'> = /* @__PURE__ */ define(
  'SortableListHandle',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useSortableListContext('SortableListHandle')
    const item = inject(sortableItemKey, null)
    if (!item) throw missingRoot('SortableListHandle', 'SortableListItem')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getHandleProps({ item: item() })),
        slots.default,
      )
  },
)

/** The items of the simple form, each with its handle first. */
const SortableListItems = /* @__PURE__ */ define<PartComponent<'ul', { content?: unknown }>>(
  'SortableListItems',
  { content: anyProp },
  [],
  (props) => {
    const api = useSortableListContext('SortableList')
    return () => {
      const content = props.content as ((props: { item: ItemData }) => VNodeChild) | undefined
      return h(SortableListContent, null, {
        default: () =>
          api.value.items.map((one) =>
            itemWithHandle(one, () => (content ? content({ item: one }) : one.label)),
          ),
      })
    }
  },
)

export type SortableListProps<Item extends ItemData = ItemData> = SortableListRootProps<Item> & {
  /** The name of the list, shown above it. Or the `label` slot. */
  label?: string | undefined
}

export interface SortableListSlots<Item extends ItemData = ItemData> {
  label?: (() => VNodeChild) | undefined
  /** Content of an item, after its handle. Default: its text. */
  item?: ((props: { item: Item }) => VNodeChild) | undefined
}

/**
 * A whole sortable list in one element.
 *
 * @example
 * ```vue
 * <SortableList v-model="order" label="Priorities" :items="tasks" />
 * ```
 */
export const SortableList: <Item extends ItemData>(
  props: SortableListProps<Item>,
) => GenericResult<SortableListProps<Item>, SortableListSlots<Item>> = /* @__PURE__ */ define(
  'SortableList',
  { ...rootProps, label: anyProp },
  ['update:modelValue'],
  (props, { attrs, slots, emit }) =>
    () => {
      const { label, ...root } = props as unknown as SortableListProps & { label?: string }
      const labelSlot = shownSlot(slots.label, label)
      return h(
        SortableListRoot as never,
        {
          ...root,
          ...attrs,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
        },
        {
          default: () => [
            labelSlot && h(SortableListLabel, null, { default: labelSlot }),
            h(SortableListItems, { content: slots.item }),
          ],
        },
      )
    },
)
