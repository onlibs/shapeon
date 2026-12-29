/**
 * A choice in a tree, level by level: a region, then its district, then its mahalla.
 *
 * @packageDocumentation
 */

import {
  type CascadeColumn,
  type CascadeFound,
  type CascadeItem,
  type CascadeItemProps,
  type CascadeLoads,
  type CascadeMatch,
  type CascadeSelectApi,
  type CascadeSelectOptions as CoreCascadeSelectOptions,
  cascadeActive,
  cascadeItems,
  cascadeMachineProps,
  connectCascadeSelect,
  createCascadeLoader,
  inField,
  missingRoot,
  popoverMachine,
  revealCascade,
  splitFocusAttrs,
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
  nextTick,
  onBeforeUnmount,
  onMounted,
  provide,
  type Ref,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { controlProps, shownSlot } from './internal/input'
import {
  anyProp,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { type PopupContentOptions, popupContentProps, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'

export type { CascadeColumn, CascadeItem, CascadeItemProps, CascadeMatch, CascadeSelectApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface CascadeSelectOptions<Item extends CascadeItem = CascadeItem>
  extends Omit<CoreCascadeSelectOptions<Item>, 'readOnly'> {
  /** The path is shown and sent, but cannot be changed. */
  readonly?: boolean | undefined
}

export interface UseCascadeSelectOptions<Item extends CascadeItem = CascadeItem>
  extends CascadeSelectOptions<Item> {
  /** Called with the path chosen, from the top, and its items; `null` when it is emptied. */
  onValueChange?: ((value: Item['value'][] | null, details: { items: Item[] }) => void) | undefined
  /** Called when the levels open or close. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

export type UseCascadeSelectReturn<Item extends CascadeItem = CascadeItem> = ComputedRef<
  CascadeSelectApi<Item, HTMLAttributes>
>

/** A text typed in the search waits this long for the next key before a server is asked. */
const searchDelay = 200

/** The cascade select without components: bind the attributes on your own elements. */
export function useCascadeSelect<Item extends CascadeItem = CascadeItem>(
  options: MaybeRefOrGetter<UseCascadeSelectOptions<Item>>,
): UseCascadeSelectReturn<Item> {
  const ownId = useId()
  const id = `${ownId}-cascade`
  const field = inject(fieldKey, null)
  const texts = useTexts()
  const controlled = useControlled(() => toValue(options).value, null)
  const first = toValue(options).defaultValue
  const own = shallowRef<Item['value'][] | null>(first ? [...first] : null)
  const value = computed<Item['value'][] | null>(() =>
    controlled.value === undefined ? own.value : controlled.value ? [...controlled.value] : null,
  )
  const openControlled = useControlled(() => toValue(options).open, false)
  const ownOpen = shallowRef(!!toValue(options).defaultOpen)
  const open = computed(() => openControlled.value ?? ownOpen.value)
  const trail = shallowRef<Item['value'][]>([])
  const highlighted = shallowRef<Item['value'] | null>(null)
  const search = shallowRef('')
  const match = shallowRef(0)
  const loads = shallowRef<CascadeLoads<Item>>(new Map()) as Ref<CascadeLoads<Item>>
  const found = shallowRef<CascadeFound<Item> | undefined>(undefined)
  // The items of the value as last chosen: they name a path from a server's search.
  const chosen = shallowRef<Item[] | undefined>(undefined)
  const labelled = shallowRef(false)
  const loader = createCascadeLoader<Item>(
    (item, context) => {
      const load = toValue(options).loadChildren
      return load ? load(item, context) : Promise.resolve([])
    },
    (next) => {
      loads.value = next
    },
  )
  const triggerId = () =>
    field?.api.value.control.controlId ?? toValue(options).id ?? `${id}-trigger`
  const setOpen = (next: boolean) => {
    ownOpen.value = next
    if (!next) {
      search.value = ''
      found.value = undefined
    }
    if (next !== open.value) toValue(options).onOpenChange?.(next)
  }
  const service = useMachine(
    popoverMachine,
    computed(() => {
      const given = toValue(options)
      return cascadeMachineProps(
        id,
        triggerId(),
        given,
        open.value && !given.disabled && !given.readonly,
        setOpen,
        () => (typeof document === 'undefined' ? null : document.getElementById(`${id}-root`)),
      )
    }),
  )
  const state = () => {
    const { onValueChange: _, onOpenChange: __, readonly, ...given } = toValue(options)
    const control = field?.api.value.control
    const rest = inField(
      { ...given, readOnly: readonly },
      control,
    ) as CoreCascadeSelectOptions<Item>
    return {
      id,
      triggerId: triggerId(),
      value: value.value,
      open: open.value,
      trail: trail.value,
      highlighted: highlighted.value,
      search: search.value,
      match: match.value,
      loads: loads.value,
      found: found.value,
      chosen: chosen.value,
      options: rest,
      texts: texts.value,
      // A label of its own names it once it is on the page; inside a field, the field's does.
      labelId: control?.labelId ?? (labelled.value ? `${id}-label` : undefined),
      describedBy: control?.describedBy,
    }
  }
  const api = computed(() =>
    connectCascadeSelect<Item, HTMLAttributes>(
      state(),
      {
        setValue: (next, items) => {
          own.value = next
          chosen.value = items
          toValue(options).onValueChange?.(next, { items })
        },
        setOpen,
        setTrail: (next, item) => {
          trail.value = next
          highlighted.value = item
        },
        setHighlighted: (next) => {
          highlighted.value = next
        },
        setSearch: (next) => {
          search.value = next
        },
        setMatch: (next) => {
          match.value = next
        },
        load: (item, path) => void loader.request(item, path),
        retry: (item, path) => void loader.retry(item, path),
      },
      service,
      normalizeProps,
    ),
  )
  // A value at first in a part that has not loaded: its levels load one after the other, and the
  // trigger names it once they are there. In the browser only: a server asks no levels.
  onMounted(() =>
    watch(
      [() => JSON.stringify(value.value), () => toValue(options).items],
      () => {
        const given = toValue(options)
        const path = value.value
        if (path && given.loadChildren && !cascadeItems(given.items, path, loads.value))
          void loader.reach(given.items, path)
      },
      { immediate: true },
    ),
  )
  // A search on a server: asked once typing stops, the one before called off.
  let stopSearch = () => {}
  watch(search, (next) => {
    stopSearch()
    const text = next.trim()
    const ask = toValue(options).searchItems
    if (!text || !ask) {
      found.value = undefined
      return
    }
    const controller = new AbortController()
    found.value = { status: 'loading' }
    const timer = setTimeout(() => {
      ask(text, { signal: controller.signal })
        .then((paths) => {
          if (!controller.signal.aborted)
            found.value = { status: 'ready', paths: Array.isArray(paths) ? paths : [] }
        })
        .catch(() => {
          if (!controller.signal.aborted) found.value = { status: 'error' }
        })
    }, searchDelay)
    stopSearch = () => {
      clearTimeout(timer)
      controller.abort()
    }
  })
  // The item the keys are on, in view in its level; the search takes the focus when it opens.
  watch(
    [open, trail, highlighted, match, search],
    async () => {
      if (!open.value) return
      await nextTick()
      const active = cascadeActive(state())
      revealCascade(active.list, active.item)
    },
    { flush: 'post' },
  )
  watch(
    open,
    async (isOpen) => {
      if (!isOpen || !toValue(options).searchable) return
      await nextTick()
      // Without a scroll: the levels are not in their place yet, and the page would jump to them.
      document.getElementById(`${id}-search`)?.focus({ preventScroll: true })
    },
    { flush: 'post' },
  )
  // A form reset brings the path at first back.
  let stopReset = () => {}
  onMounted(() => {
    const form = (document.getElementById(triggerId()) as HTMLButtonElement | null)?.form
    if (!form) return
    const reset = () => setTimeout(() => api.value.setValue(first ?? null))
    form.addEventListener('reset', reset)
    stopReset = () => form.removeEventListener('reset', reset)
  })
  onBeforeUnmount(() => {
    stopReset()
    stopSearch()
    loader.cancel()
  })
  labelSetters.set(api, (next) => {
    labelled.value = next
  })
  return madeIn(api, field, () => toValue(options))
}

/** How a label part tells its select that it is there, by the api of the select. */
const labelSetters = new WeakMap<object, (labelled: boolean) => void>()

const cascadeSelectKey: InjectionKey<UseCascadeSelectReturn> =
  /* @__PURE__ */ Symbol('shapeon-cascade-select')

function useCascadeSelectContext(part: string): UseCascadeSelectReturn {
  const api = inject(cascadeSelectKey, null)
  if (!api) throw missingRoot(part, 'CascadeSelectRoot')
  return api
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  ...controlProps,
  items: anyProp,
  modelValue: anyProp,
  defaultValue: anyProp,
  anyLevel: optionalBoolean,
  separator: anyProp,
  placeholder: anyProp,
  searchable: optionalBoolean,
  loadChildren: anyProp,
  searchItems: anyProp,
  open: optionalBoolean,
  defaultOpen: optionalBoolean,
  placement: anyProp,
  offset: anyProp,
  clearable: optionalBoolean,
}

const rootEmits = ['update:modelValue', 'update:open']

export interface CascadeSelectRootOptions<Item extends CascadeItem = CascadeItem>
  extends Omit<CascadeSelectOptions<Item>, 'value'>,
    GivenApi<UseCascadeSelectReturn<Item>> {
  /** The path chosen, from the top, for `v-model`. `null` for none. */
  modelValue?: readonly Item['value'][] | null | undefined
  /** Called with the path chosen and its items, or `null` when it is emptied. */
  'onUpdate:modelValue'?:
    | ((value: Item['value'][] | null, details: { items: Item[] }) => void)
    | undefined
  /** For `v-model:open`. */
  'onUpdate:open'?: ((open: boolean) => void) | undefined
}

export type CascadeSelectRootProps = PartProps<'div', CascadeSelectRootOptions>

/** The options of the root from its props, with the events of `v-model`. */
const optionsOf = (
  props: Record<string, unknown>,
  emit: (event: string, ...values: unknown[]) => void,
) => {
  const { as: _as, api: _api, modelValue, ...rest } = props
  return {
    ...(rest as unknown as CascadeSelectOptions),
    value: modelValue as readonly CascadeItem['value'][] | null | undefined,
    onValueChange: (value: CascadeItem['value'][] | null, details: { items: CascadeItem[] }) =>
      emit('update:modelValue', value, details),
    onOpenChange: (open: boolean) => emit('update:open', open),
  }
}

/**
 * The native select of a form: the last value of the path, and asked for when required. Its
 * option is a new one for each value: WebKit keeps a select it found empty invalid when the value
 * of its option changes in place.
 */
const hiddenSelect = (api: CascadeSelectApi<CascadeItem, HTMLAttributes>) =>
  h('select', raw(api.getHiddenSelectProps()), [
    h('option', { key: api.formValue, value: api.formValue }, api.text),
  ])

/** Holds the state. Renders a `<div>` around the parts, and the native select of a form. */
export const CascadeSelectRoot: PartComponent<'div', CascadeSelectRootOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectRoot',
    rootProps,
    rootEmits,
    (props, { attrs, slots, emit }) => {
      const api = useGiven('CascadeSelectRoot', props, () =>
        useCascadeSelect(() => optionsOf(props, emit as never)),
      )
      provide(cascadeSelectKey, api)
      return () =>
        renderPart('div', props.as, attrs, raw(api.value.getRootProps()), () => [
          slots.default?.(),
          hiddenSelect(api.value),
        ])
    },
  )

export type CascadeSelectLabelProps = PartProps<'label'>

/** Names the select, and points at its trigger. Leave it out inside a `Field`. */
export const CascadeSelectLabel: PartComponent<'label'> = /* @__PURE__ */ define(
  'CascadeSelectLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectLabel')
    const setLabelled = labelSetters.get(api)
    onMounted(() => setLabelled?.(true))
    onBeforeUnmount(() => setLabelled?.(false))
    return () => renderPart('label', props.as, attrs, raw(api.value.getLabelProps()), slots.default)
  },
)

export type CascadeSelectControlProps = PartProps<'div'>

/** Around the trigger and its buttons; the levels stand by it. */
export const CascadeSelectControl: PartComponent<'div'> = /* @__PURE__ */ define(
  'CascadeSelectControl',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectControl')
    return () => renderPart('div', props.as, attrs, raw(api.value.getControlProps()), slots.default)
  },
)

export type CascadeSelectTriggerProps = PartProps<'button'>

/** Opens the levels, and names the path chosen. Without a slot it holds the value text. */
export const CascadeSelectTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'CascadeSelectTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getTriggerProps()),
        slots.default ?? (() => h(CascadeSelectValueText)),
      )
  },
)

export type CascadeSelectValueTextProps = PartProps<'span'>

/** The labels of the path chosen, or the placeholder. */
export const CascadeSelectValueText: PartComponent<'span'> = /* @__PURE__ */ define(
  'CascadeSelectValueText',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectValueText')
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(api.value.getValueTextProps()),
        slots.default ?? (() => api.value.text || api.value.placeholder),
      )
  },
)

export type CascadeSelectClearTriggerProps = PartProps<'button'>

/** Empties the choice. Only with `clearable`, while there is one. Empty, the kit draws a cross. */
export const CascadeSelectClearTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'CascadeSelectClearTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectClearTrigger')
    return () =>
      renderPart('button', props.as, attrs, raw(api.value.getClearTriggerProps()), slots.default)
  },
)

/** The search, the back button, and the levels or the matches: what the levels show by themselves. */
const contentChildren = (api: CascadeSelectApi<CascadeItem, HTMLAttributes>): VNodeChild[] => [
  api.searchable ? h(CascadeSelectSearch) : null,
  h(CascadeSelectBackTrigger),
  ...(api.searching
    ? [h(CascadeSelectMatchList), h(CascadeSelectEmpty)]
    : [h(CascadeSelectLevels)]),
]

export type CascadeSelectContentProps = PartProps<'div', PopupContentOptions>

/**
 * The levels. On the page only while open. Without a slot: the search (with `searchable`), the
 * back button of a narrow screen, and the levels, or the matches of a search.
 */
export const CascadeSelectContent: PartComponent<'div', PopupContentOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectContent',
    popupContentProps,
    [],
    (props, { attrs, slots }) => {
      const api = useCascadeSelectContext('CascadeSelectContent')
      return usePopup(
        () => api.value.open,
        props,
        attrs,
        () => api.value.getPositionerProps(),
        () => api.value.getContentProps(),
        () => (slots.default ? slots.default() : contentChildren(api.value)),
      )
    },
  )

export type CascadeSelectSearchProps = PartProps<'input'>

/** The search field over the levels. Typed in, it shows the matches at every level. */
export const CascadeSelectSearch: PartComponent<'input'> = /* @__PURE__ */ define(
  'CascadeSelectSearch',
  {},
  [],
  (props, { attrs }) => {
    const api = useCascadeSelectContext('CascadeSelectSearch')
    return () => renderPart('input', props.as, attrs, raw(api.value.getSearchProps()))
  },
)

export type CascadeSelectBackTriggerProps = PartProps<'button'>

/** Goes back up a level. Shown by the kit where one level shows at a time. */
export const CascadeSelectBackTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'CascadeSelectBackTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectBackTrigger')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getBackTriggerProps()),
        slots.default ?? (() => api.value.words.back),
      )
  },
)

export type CascadeSelectLevelsProps = PartProps<'div'>

/** Around the levels, side by side. Without a slot, every level open. */
export const CascadeSelectLevels: PartComponent<'div'> = /* @__PURE__ */ define(
  'CascadeSelectLevels',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectLevels')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getLevelsProps()),
        slots.default ??
          (() =>
            api.value.columns.map((column, index) =>
              h(CascadeSelectColumn, { key: JSON.stringify(column.path), column: index }),
            )),
      )
  },
)

export interface CascadeSelectColumnOptions {
  /** Which level it is, by its place from the top: `0` for the top. */
  column: number
}

export type CascadeSelectColumnProps = PartProps<'div', CascadeSelectColumnOptions>

/** A level: the items under a branch. Without a slot, its items, or that they load or failed. */
export const CascadeSelectColumn: PartComponent<'div', CascadeSelectColumnOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectColumn',
    { column: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCascadeSelectContext('CascadeSelectColumn')
      return () => {
        const column = props.column as number
        const level = api.value.columns[column]?.level
        return renderPart(
          'div',
          props.as,
          attrs,
          raw(api.value.getColumnProps(column)),
          slots.default ??
            (() =>
              level?.status === 'ready' && level.items.length
                ? level.items.map((item) =>
                    h(CascadeSelectItem, { key: String(item.value), column, item }),
                  )
                : [
                    h(CascadeSelectColumnStatus, { column }),
                    h(CascadeSelectRetryTrigger, { column }),
                  ]),
        )
      }
    },
  )

export type CascadeSelectColumnStatusProps = PartProps<'div', CascadeSelectColumnOptions>

/** What a level says while it loads, or when it failed. */
export const CascadeSelectColumnStatus: PartComponent<'div', CascadeSelectColumnOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectColumnStatus',
    { column: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCascadeSelectContext('CascadeSelectColumnStatus')
      return () => {
        const column = props.column as number
        const level = api.value.columns[column]?.level
        const { words } = api.value
        return renderPart(
          'div',
          props.as,
          attrs,
          raw(api.value.getColumnStatusProps(column)),
          slots.default ??
            (() =>
              level?.status === 'error'
                ? words.error
                : level?.status === 'ready'
                  ? words.empty
                  : words.loading),
        )
      }
    },
  )

export type CascadeSelectRetryTriggerProps = PartProps<'button', CascadeSelectColumnOptions>

/** Loads a level that failed again. */
export const CascadeSelectRetryTrigger: PartComponent<'button', CascadeSelectColumnOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectRetryTrigger',
    { column: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCascadeSelectContext('CascadeSelectRetryTrigger')
      return () =>
        renderPart(
          'button',
          props.as,
          attrs,
          raw(api.value.getRetryTriggerProps(props.column as number)),
          slots.default ?? (() => api.value.words.retry),
        )
    },
  )

export type CascadeSelectItemOptions = CascadeItemProps

export type CascadeSelectItemProps = PartProps<'div', CascadeSelectItemOptions>

/** An item of a level. Without a slot: its label, then a sign that it has more, or is chosen. */
export const CascadeSelectItem: PartComponent<'div', CascadeSelectItemOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectItem',
    { column: anyProp, item: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCascadeSelectContext('CascadeSelectItem')
      return () => {
        const at = { column: props.column, item: props.item } as CascadeItemProps
        // Only a branch has the words: a last item's text is its label alone.
        const more = api.value.getItemMoreProps(at) as { hidden?: boolean }
        return renderPart(
          'div',
          props.as,
          attrs,
          raw(api.value.getItemProps(at)),
          slots.default ??
            (() => [
              // The words of a branch in its text: its name reads "Tashkent, more inside".
              h('span', raw(api.value.getItemTextProps(at)), [
                at.item.label,
                more.hidden ? null : h('span', raw(more as HTMLAttributes), api.value.more),
              ]),
              h('span', raw(api.value.getItemIndicatorProps(at))),
            ]),
        )
      }
    },
  )

export type CascadeSelectMatchListProps = PartProps<'div'>

/** The matches of a search, each with its path. */
export const CascadeSelectMatchList: PartComponent<'div'> = /* @__PURE__ */ define(
  'CascadeSelectMatchList',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectMatchList')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getMatchListProps()),
        slots.default ??
          (() =>
            api.value.matches.map((found, index) =>
              h(CascadeSelectMatch, { key: JSON.stringify(found.path), index }),
            )),
      )
  },
)

export interface CascadeSelectMatchOptions {
  /** Which match it is, by its place. */
  index: number
}

export type CascadeSelectMatchProps = PartProps<'div', CascadeSelectMatchOptions>

/** The path of a match, with the text found marked in its last label. */
const matchText = (api: CascadeSelectApi<CascadeItem, HTMLAttributes>, found: CascadeMatch) => {
  const label = found.items[found.items.length - 1]?.label ?? ''
  const before = api.format(found.items.slice(0, -1))
  const head = before ? `${before}${api.separator}` : ''
  return found.to > found.from
    ? [
        head,
        label.slice(0, found.from),
        h('mark', label.slice(found.from, found.to)),
        label.slice(found.to),
      ]
    : [head, label]
}

/** A match of a search: the labels of its path, the text found in a `<mark>`. */
export const CascadeSelectMatch: PartComponent<'div', CascadeSelectMatchOptions> =
  /* @__PURE__ */ define(
    'CascadeSelectMatch',
    { index: anyProp },
    [],
    (props, { attrs, slots }) => {
      const api = useCascadeSelectContext('CascadeSelectMatch')
      return () => {
        const index = props.index as number
        const found = api.value.matches[index]
        return renderPart(
          'div',
          props.as,
          attrs,
          raw(api.value.getMatchProps(index)),
          // In one text: the parts of a match are no items of the row, with space between them.
          slots.default ??
            (() =>
              found
                ? h(
                    'span',
                    raw(
                      api.value.getItemTextProps({
                        column: -1,
                        item: found.items[found.items.length - 1] as CascadeItem,
                      }),
                    ),
                    matchText(api.value, found),
                  )
                : null),
        )
      }
    },
  )

export type CascadeSelectEmptyProps = PartProps<'div'>

/** What a search says while a server looks, when it failed, or found nothing. */
export const CascadeSelectEmpty: PartComponent<'div'> = /* @__PURE__ */ define(
  'CascadeSelectEmpty',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useCascadeSelectContext('CascadeSelectEmpty')
    return () => {
      const { matchesStatus, words } = api.value
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getEmptyProps()),
        slots.default ??
          (() =>
            matchesStatus === 'loading'
              ? words.loading
              : matchesStatus === 'error'
                ? words.error
                : words.empty),
      )
    }
  },
)

export interface CascadeSelectSimpleOptions<Item extends CascadeItem = CascadeItem>
  extends CascadeSelectRootOptions<Item> {
  /** Leave it out inside a `Field`, which has its own. Or the `label` slot. */
  label?: string | undefined
}

export type CascadeSelectProps<Item extends CascadeItem = CascadeItem> = PartProps<
  'div',
  CascadeSelectSimpleOptions<Item>
>

/**
 * A whole cascade select in one element. ARIA attributes, `tabindex`, `autofocus` and focus
 * handlers go to the trigger, the rest to the element around it.
 *
 * @example
 * ```vue
 * <CascadeSelect v-model="place" label="Address" :items="regions" />
 * ```
 */
export const CascadeSelect: <Item extends CascadeItem>(
  props: CascadeSelectProps<Item>,
) => GenericResult<CascadeSelectProps<Item>, Record<string, never>> = /* @__PURE__ */ define(
  'CascadeSelect',
  { ...rootProps, label: anyProp },
  rootEmits,
  (props, { attrs, slots, emit }) =>
    () => {
      const { label, ...root } = props as unknown as CascadeSelectSimpleOptions
      const labelSlot = shownSlot(slots.label, label)
      const [focus, rest] = splitFocusAttrs(attrs)
      return h(
        CascadeSelectRoot as never,
        {
          ...root,
          ...rest,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
          'onUpdate:open': (open: boolean) => emit('update:open', open),
        },
        {
          default: () => [
            labelSlot && h(CascadeSelectLabel, null, { default: labelSlot }),
            h(CascadeSelectControl, null, {
              default: () => [
                h(CascadeSelectTrigger, focus),
                root.clearable ? h(CascadeSelectClearTrigger) : null,
              ],
            }),
            h(CascadeSelectContent),
          ],
        },
      )
    },
)
