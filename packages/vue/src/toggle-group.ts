/**
 * Buttons that stay pressed: one of them, or several with `multiple`.
 *
 * @packageDocumentation
 */

import {
  connectToggleGroup,
  type ItemData,
  type ItemValue,
  missingRoot,
  type ToggleGroupApi,
  type ToggleGroupChange,
  type ToggleGroupItemState,
  type ToggleGroupOptions,
  type ToggleGroupValue,
  toggleGroupMachine,
  toggleGroupMachineProps,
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
  toValue,
  useId,
  type VNodeChild,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, itemsOf, madeIn, type OptionsOrApi, useGiven } from './internal/given'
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

export type {
  ItemData,
  ItemValue,
  ToggleGroupApi,
  ToggleGroupChange,
  ToggleGroupItemState,
  ToggleGroupOptions,
  ToggleGroupValue,
}

export interface UseToggleGroupOptions<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> extends ToggleGroupOptions<Item, Multiple> {
  /**
   * Called with the new value: a list with `multiple`, else one value or `null` when none is
   * pressed. `details` has the whole items, with your extra fields.
   */
  onValueChange?:
    | ((
        value: ToggleGroupValue<Item, Multiple>,
        details: ToggleGroupChange<Item, Multiple>,
      ) => void)
    | undefined
}

/** State and attributes of a toggle group, for your own markup. */
export type UseToggleGroupReturn<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = ComputedRef<ToggleGroupApi<Item, Multiple, HTMLAttributes>>

/** The toggle group without components: bind the attributes to your own elements with `v-bind`. */
export function useToggleGroup<Item extends ItemData, Multiple extends boolean = false>(
  options: MaybeRefOrGetter<UseToggleGroupOptions<Item, Multiple>>,
): UseToggleGroupReturn<Item, Multiple> {
  const id = useId()
  const value = useControlled(
    () => toValue(options).value,
    (toValue(options).multiple ? [] : null) as ToggleGroupValue<Item, Multiple>,
  )
  const settings = (): ToggleGroupOptions<Item, Multiple> => {
    const { onValueChange: _, ...rest } = toValue(options)
    return { ...rest, value: value.value }
  }
  const service = useMachine(
    toggleGroupMachine,
    computed(() =>
      toggleGroupMachineProps<Item, Multiple>(id, settings(), (next, details) =>
        toValue(options).onValueChange?.(next, details),
      ),
    ),
  )
  return madeIn(
    computed(() =>
      connectToggleGroup<Item, Multiple, HTMLAttributes>(service, settings(), normalizeProps),
    ),
    null,
    () => toValue(options),
  )
}

const toggleGroupKey: InjectionKey<UseToggleGroupReturn<ItemData, boolean>> =
  /* @__PURE__ */ Symbol('shapeon-toggle-group')

function useToggleGroupContext(part: string): UseToggleGroupReturn<ItemData, boolean> {
  const group = inject(toggleGroupKey, null)
  if (!group) throw missingRoot(part, 'ToggleGroupRoot')
  return group
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  // Required unless an `api` is given: the types say which.
  items: { type: Array, default: undefined },
  multiple: optionalBoolean,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  deselectable: optionalBoolean,
  disabled: optionalBoolean,
  orientation: anyProp,
  loopFocus: optionalBoolean,
  id: anyProp,
  dir: anyProp,
  autofocus: optionalBoolean,
}

export interface ToggleGroupRootOptions<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> extends Omit<ToggleGroupOptions<Item, Multiple>, 'value'>,
    GivenApi<UseToggleGroupReturn<Item, Multiple>> {
  /** The pressed value, for `v-model`: `null` for none, or a list with `multiple`. */
  modelValue?: ToggleGroupValue<Item, Multiple> | undefined
  /** Moves the focus at first to the button that Tab reaches. */
  autofocus?: boolean | undefined
  /** The second argument has the whole items, with your extra fields. */
  'onUpdate:modelValue'?:
    | ((
        value: ToggleGroupValue<Item, Multiple>,
        details: ToggleGroupChange<Item, Multiple>,
      ) => void)
    | undefined
}

export type ToggleGroupRootProps<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = PartProps<
  'div',
  OptionsOrApi<ToggleGroupRootOptions<Item, Multiple>, UseToggleGroupReturn<Item, Multiple>>
>

function useRoot(
  name: string,
  props: Record<string, unknown>,
  emit: (event: 'update:modelValue', value: unknown, details: unknown) => void,
): UseToggleGroupReturn<ItemData, boolean> {
  const group = useGiven(
    name,
    props,
    () =>
      useToggleGroup(() => {
        const {
          as: _,
          api: _api,
          modelValue,
          modelModifiers: _m,
          autofocus: _a,
          ...options
        } = props
        return {
          ...(options as unknown as ToggleGroupOptions<ItemData, boolean>),
          value: modelValue as ToggleGroupValue<ItemData, boolean> | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
        }
      }),
    ['items'],
  )
  provide(toggleGroupKey, group)
  onMounted(() => {
    if (props.autofocus) group.value.focus()
  })
  return group
}

/** Holds the state. Renders a `<div>`; without a slot it shows a button for each item. */
export const ToggleGroupRoot: <Item extends ItemData, Multiple extends boolean = false>(
  props: ToggleGroupRootProps<Item, Multiple>,
) => GenericResult<ToggleGroupRootProps<Item, Multiple>, DefaultSlot> = /* @__PURE__ */ define(
  'ToggleGroupRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const group = useRoot('ToggleGroupRoot', props, emit as never)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(group.value.getRootProps()),
        slots.default ??
          (() =>
            (itemsOf<ItemData>(group.value) ?? []).map((item) =>
              h(ToggleGroupItem, { key: item.value, item }),
            )),
      )
  },
)

export interface ToggleGroupItemOptions {
  /** The item from `items` that this button shows. */
  item: ItemData
}

export type ToggleGroupItemProps = PartProps<'button', ToggleGroupItemOptions>

/** One button. Without a slot it shows the label of its item. */
export const ToggleGroupItem: PartComponent<'button', ToggleGroupItemOptions> =
  /* @__PURE__ */ define(
    'ToggleGroupItem',
    { item: { type: Object, required: true } },
    [],
    (props, { attrs, slots }) => {
      const group = useToggleGroupContext('ToggleGroupItem')
      return () => {
        const item = props.item as ItemData
        return renderPart(
          'button',
          props.as,
          attrs,
          raw(group.value.getItemProps(item)),
          slots.default ?? (() => item.label),
        )
      }
    },
  )

export type ToggleGroupProps<
  Item extends ItemData = ItemData,
  Multiple extends boolean = false,
> = ToggleGroupRootProps<Item, Multiple>

export interface ToggleGroupSlots<Item extends ItemData = ItemData> {
  /** Content of a button. Default: the label of its item. Give icons a name with `aria-label`. */
  item?: ((props: { item: Item; state: ToggleGroupItemState }) => VNodeChild) | undefined
}

/**
 * A whole toggle group in one element. Name it with `aria-label`.
 *
 * @example
 * ```vue
 * <ToggleGroup v-model="align" aria-label="Alignment" :items="alignments" />
 * ```
 */
export const ToggleGroup: <Item extends ItemData, Multiple extends boolean = false>(
  props: ToggleGroupProps<Item, Multiple>,
) => GenericResult<ToggleGroupProps<Item, Multiple>, ToggleGroupSlots<Item>> =
  /* @__PURE__ */ define(
    'ToggleGroup',
    rootProps,
    ['update:modelValue'],
    (props, { attrs, slots, emit }) => {
      const group = useRoot('ToggleGroup', props, emit as never)
      return () => {
        const itemSlot = slots.item
        const items =
          itemsOf<ItemData>(group.value) ?? (props.items as ItemData[] | undefined) ?? []
        return renderPart('div', props.as, attrs, raw(group.value.getRootProps()), () =>
          items.map((item) =>
            h(
              ToggleGroupItem,
              { key: item.value, item },
              itemSlot && {
                default: () => itemSlot({ item, state: group.value.getItemState(item) }),
              },
            ),
          ),
        )
      }
    },
  )
