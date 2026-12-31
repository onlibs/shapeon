/**
 * A board of columns with cards: a card dragged within its column or to another one, a column
 * dragged along the board, with a mouse, a finger or a pen, or moved with the keys.
 *
 * @packageDocumentation
 */

import {
  connectKanban,
  createKanbanRuntime,
  type ItemValue,
  type KanbanApi,
  type KanbanCardData,
  type KanbanCardMove,
  type KanbanChange,
  type KanbanColumnData,
  type KanbanColumnMove,
  type KanbanColumnValue,
  type KanbanColumnView,
  type KanbanDrag,
  type KanbanMove,
  type KanbanOptions,
  type KanbanPlace,
  kanbanBoard,
  kanbanRuntime,
  missingRoot,
  stopKanban,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  type IntrinsicElementAttributes,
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
  ItemValue,
  KanbanApi,
  KanbanCardData,
  KanbanCardMove,
  KanbanChange,
  KanbanColumnData,
  KanbanColumnMove,
  KanbanColumnValue,
  KanbanColumnView,
  KanbanMove,
  KanbanOptions,
  KanbanPlace,
}

export interface UseKanbanOptions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> extends KanbanOptions<Column, Card> {
  /** Called with the new board; `details.move` tells what moved, `null` when a move is put back. */
  onValueChange?:
    | ((value: KanbanColumnValue[], details: KanbanChange<Column, Card>) => void)
    | undefined
  /** Called with the values of the collapsed columns. */
  onCollapsedChange?: ((collapsed: Column['value'][]) => void) | undefined
}

/** State and attributes of a board, for your own markup. */
export type UseKanbanReturn<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = ComputedRef<KanbanApi<Column, Card, HTMLAttributes>>

/** The board without components: bind the attributes to your own elements with `v-bind`. */
export function useKanban<Column extends KanbanColumnData, Card extends KanbanCardData>(
  options: MaybeRefOrGetter<UseKanbanOptions<Column, Card>>,
): UseKanbanReturn<Column, Card> {
  const id = `${useId()}-kanban`
  const texts = useTexts()
  const controlled = useControlled(() => toValue(options).value, [])
  const own = shallowRef(toValue(options).defaultValue)
  const folded = useControlled(() => toValue(options).collapsed, [])
  const ownFolded = shallowRef<ItemValue[] | undefined>(toValue(options).defaultCollapsed)
  const drag = shallowRef<KanbanDrag | null>(null)
  const pending = shallowRef<string[]>([])
  const announcement = shallowRef('')
  const labelled = shallowRef(false)
  const runtime = createKanbanRuntime()
  runtime.labelled = (on) => {
    labelled.value = on
  }
  const api = computed(() => {
    const { onValueChange: _, onCollapsedChange: _c, ...rest } = toValue(options)
    return connectKanban<Column, Card, HTMLAttributes>(
      {
        id,
        value: controlled.value ?? own.value,
        collapsed: folded.value ?? ownFolded.value,
        drag: drag.value,
        pending: pending.value,
        announcement: announcement.value,
        options: rest,
        texts: texts.value,
        labelled: labelled.value,
      },
      {
        setDrag: (next) => {
          drag.value = next
        },
        commit: (value, move) => {
          own.value = value
          toValue(options).onValueChange?.(value, {
            columns: kanbanBoard(
              Array.isArray(rest.columns) ? rest.columns : [],
              Array.isArray(rest.cards) ? rest.cards : [],
              value,
            ),
            move: move ?? null,
          })
        },
        setCollapsed: (keys) => {
          ownFolded.value = keys
          toValue(options).onCollapsedChange?.(keys as Column['value'][])
        },
        setPending: (keys) => {
          pending.value = keys
        },
        announce: (text) => {
          announcement.value = text
        },
      },
      runtime,
      normalizeProps,
    )
  })
  // Cards and columns slide into place once they are drawn, whichever component drew them.
  watch(api, (now) => now.settle(), { flush: 'post' })
  onBeforeUnmount(() => stopKanban(runtime))
  return madeIn(api, null, () => toValue(options))
}

const kanbanKey: InjectionKey<UseKanbanReturn> = /* @__PURE__ */ Symbol('shapeon-kanban')
const columnKey: InjectionKey<() => KanbanColumnData> =
  /* @__PURE__ */ Symbol('shapeon-kanban-column')
const cardKey: InjectionKey<() => KanbanCardData> = /* @__PURE__ */ Symbol('shapeon-kanban-card')

function useKanbanContext(part: string): UseKanbanReturn {
  const api = inject(kanbanKey, null)
  if (!api) throw missingRoot(part, 'KanbanRoot')
  return api
}

function useColumn(part: string): () => KanbanColumnData {
  const column = inject(columnKey, null)
  if (!column) throw missingRoot(part, 'KanbanColumn')
  return column
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  // Required unless an `api` is given: the types say which.
  columns: anyProp,
  cards: anyProp,
  modelValue: anyProp,
  modelModifiers: anyProp,
  defaultValue: anyProp,
  disabled: optionalBoolean,
  canMove: anyProp,
  onMove: anyProp,
  collapsed: anyProp,
  defaultCollapsed: anyProp,
}

export interface KanbanRootOptions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> extends Omit<KanbanOptions<Column, Card>, 'value'>,
    GivenApi<UseKanbanReturn<Column, Card>> {
  /** The board, for `v-model`. */
  modelValue?: readonly KanbanColumnValue[] | undefined
  /** The second argument tells what moved, or `move: null` when a move is put back. */
  'onUpdate:modelValue'?:
    | ((value: KanbanColumnValue[], details: KanbanChange<Column, Card>) => void)
    | undefined
  /** The collapsed columns, for `v-model:collapsed`. */
  'onUpdate:collapsed'?: ((collapsed: Column['value'][]) => void) | undefined
}

export type KanbanRootProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = PartProps<'div', OptionsOrApi<KanbanRootOptions<Column, Card>, UseKanbanReturn<Column, Card>>>

/**
 * Holds the state. Renders a `<div>` with what a screen reader is told and the place where the
 * dragged copy goes; without a slot, the board itself.
 */
export const KanbanRoot: <Column extends KanbanColumnData, Card extends KanbanCardData>(
  props: KanbanRootProps<Column, Card>,
) => GenericResult<KanbanRootProps<Column, Card>, DefaultSlot> = /* @__PURE__ */ define(
  'KanbanRoot',
  rootProps,
  ['update:modelValue', 'update:collapsed'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('KanbanRoot', props, () =>
      useKanban(() => {
        const { as: _, api: _api, modelValue, modelModifiers: _m, ...options } = props
        return {
          ...(options as unknown as KanbanOptions),
          value: modelValue as KanbanColumnValue[] | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
          onCollapsedChange: (collapsed) => emit('update:collapsed', collapsed),
        }
      }),
    )
    provide(kanbanKey, api)
    return () => {
      const board = api.value
      return renderPart('div', props.as, attrs, raw(board.getRootProps()), () => [
        slots.default ? slots.default() : h(KanbanContent),
        h('div', raw(board.getInstructionsProps()), board.instructions),
        h('div', raw(board.getStatusProps()), board.announcement),
        h('div', raw(board.getOverlayProps())),
      ])
    }
  },
)

export type KanbanLabelProps = PartProps<'div'>

/** The name of the board. */
export const KanbanLabel: PartComponent<'div'> = /* @__PURE__ */ define(
  'KanbanLabel',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanLabel')
    onMounted(() => kanbanRuntime(api.value)?.labelled?.(true))
    onBeforeUnmount(() => kanbanRuntime(api.value)?.labelled?.(false))
    return () => renderPart('div', props.as, attrs, raw(api.value.getLabelProps()), slots.default)
  },
)

/** A column as the simple form draws it: its header, then its cards. */
const defaultColumn = (view: KanbanColumnView, content: (card: KanbanCardData) => VNodeChild) =>
  h(
    KanbanColumn,
    { key: String(view.column.value), column: view.column },
    {
      default: () => [
        h(KanbanColumnHeader, null, {
          default: () => [
            h(KanbanColumnHandle),
            h(KanbanColumnTitle, null, { default: () => view.column.label }),
            h(KanbanColumnCount),
            h(KanbanColumnToggle),
          ],
        }),
        h(KanbanColumnContent, null, {
          default: () =>
            view.cards.map((card) =>
              h(
                KanbanCard,
                { key: String(card.value), card },
                { default: () => [h(KanbanCardHandle), content(card)] },
              ),
            ),
        }),
      ],
    },
  )

export type KanbanContentProps = PartProps<'div'>

/** The columns: a `<div>`. Without a slot, each column with its header and its cards. */
export const KanbanContent: PartComponent<'div'> = /* @__PURE__ */ define(
  'KanbanContent',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanContent')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getContentProps()),
        slots.default ??
          (() => api.value.columns.map((view) => defaultColumn(view, (card) => card.label))),
      )
  },
)

export type KanbanColumnProps<Column extends KanbanColumnData = KanbanColumnData> = PartProps<
  'section',
  { column: Column }
>

/** One column: a `<section>`. Give it its `column`. */
export const KanbanColumn: PartComponent<'section', { column: KanbanColumnData }> =
  /* @__PURE__ */ define('KanbanColumn', { column: anyProp }, [], (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanColumn')
    provide(columnKey, () => props.column as KanbanColumnData)
    return () =>
      renderPart(
        'section',
        props.as,
        attrs,
        raw(api.value.getColumnProps({ column: props.column as KanbanColumnData })),
        slots.default,
      )
  })

/** A part of a column, from its column. */
const columnPart = <Tag extends keyof IntrinsicElementAttributes>(
  name: string,
  tag: Tag,
  props: (
    api: KanbanApi<KanbanColumnData, KanbanCardData, HTMLAttributes>,
    column: KanbanColumnData,
  ) => HTMLAttributes,
  fallback?: (
    api: KanbanApi<KanbanColumnData, KanbanCardData, HTMLAttributes>,
    column: KanbanColumnData,
  ) => VNodeChild,
): PartComponent<Tag> =>
  define(name, {}, [], (own, { attrs, slots }) => {
    const api = useKanbanContext(name)
    const column = useColumn(name)
    return () =>
      renderPart(
        tag,
        own.as,
        attrs,
        raw(props(api.value, column())),
        slots.default ?? (fallback ? () => fallback(api.value, column()) : undefined),
      )
  }) as never

export type KanbanColumnHeaderProps = PartProps<'div'>

/** The top of a column: the column is dragged from it, but from its own controls. */
export const KanbanColumnHeader: PartComponent<'div'> = /* @__PURE__ */ columnPart(
  'KanbanColumnHeader',
  'div',
  (api, column) => api.getColumnHeaderProps({ column }),
)

export type KanbanColumnTitleProps = PartProps<'h3'>

/** The name of a column: an `<h3>`, which names the column. */
export const KanbanColumnTitle: PartComponent<'h3'> = /* @__PURE__ */ columnPart(
  'KanbanColumnTitle',
  'h3',
  (api, column) => api.getColumnTitleProps({ column }),
)

export type KanbanColumnCountProps = PartProps<'span'>

/** How many cards a column has, and its limit. Without a slot, "3" or "3 / 5". */
export const KanbanColumnCount: PartComponent<'span'> = /* @__PURE__ */ columnPart(
  'KanbanColumnCount',
  'span',
  (api, column) => api.getColumnCountProps({ column }),
  (api, column) => api.countOf(column),
)

export type KanbanColumnHandleProps = PartProps<'button'>

/** The button that moves its column: dragged at once, or with the keys. */
export const KanbanColumnHandle: PartComponent<'button'> = /* @__PURE__ */ columnPart(
  'KanbanColumnHandle',
  'button',
  (api, column) => api.getColumnHandleProps({ column }),
)

export type KanbanColumnToggleProps = PartProps<'button'>

/** The button that hides or shows the cards of its column. */
export const KanbanColumnToggle: PartComponent<'button'> = /* @__PURE__ */ columnPart(
  'KanbanColumnToggle',
  'button',
  (api, column) => api.getColumnToggleProps({ column }),
)

export type KanbanColumnContentProps = PartProps<'ul'>

/** The cards of a column: a `<ul>`, hidden while the column is collapsed. */
export const KanbanColumnContent: PartComponent<'ul'> = /* @__PURE__ */ columnPart(
  'KanbanColumnContent',
  'ul',
  (api, column) => api.getColumnContentProps({ column }),
)

export type KanbanCardProps<Card extends KanbanCardData = KanbanCardData> = PartProps<
  'li',
  { card: Card }
>

/** One card: an `<li>`, dragged from anywhere on it but its own controls. Give it its `card`. */
export const KanbanCard: PartComponent<'li', { card: KanbanCardData }> = /* @__PURE__ */ define(
  'KanbanCard',
  { card: anyProp },
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanCard')
    provide(cardKey, () => props.card as KanbanCardData)
    return () =>
      renderPart(
        'li',
        props.as,
        attrs,
        raw(api.value.getCardProps({ card: props.card as KanbanCardData })),
        slots.default,
      )
  },
)

export type KanbanCardHandleProps = PartProps<'button'>

/** The button that moves its card: dragged at once, or with the keys. Put it in a card. */
export const KanbanCardHandle: PartComponent<'button'> = /* @__PURE__ */ define(
  'KanbanCardHandle',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanCardHandle')
    const card = inject(cardKey, null)
    if (!card) throw missingRoot('KanbanCardHandle', 'KanbanCard')
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(api.value.getCardHandleProps({ card: card() })),
        slots.default,
      )
  },
)

/** The columns of the simple form. */
const KanbanColumns = /* @__PURE__ */ define<PartComponent<'div', { content?: unknown }>>(
  'KanbanColumns',
  { content: anyProp },
  [],
  (props) => {
    const api = useKanbanContext('Kanban')
    return () => {
      const content = props.content as ((props: { card: KanbanCardData }) => VNodeChild) | undefined
      return h(KanbanContent, null, {
        default: () =>
          api.value.columns.map((view) =>
            defaultColumn(view, (card) => (content ? content({ card }) : card.label)),
          ),
      })
    }
  },
)

export type KanbanProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = KanbanRootProps<Column, Card> & {
  /** The name of the board, shown above it. Or the `label` slot. */
  label?: string | undefined
}

export interface KanbanSlots<Card extends KanbanCardData = KanbanCardData> {
  label?: (() => VNodeChild) | undefined
  /** Content of a card, after its handle. Default: its text. */
  card?: ((props: { card: Card }) => VNodeChild) | undefined
}

/**
 * A whole board in one element.
 *
 * @example
 * ```vue
 * <Kanban v-model="board" label="Sprint" :columns="stages" :cards="tasks" />
 * ```
 */
export const Kanban: <Column extends KanbanColumnData, Card extends KanbanCardData>(
  props: KanbanProps<Column, Card>,
) => GenericResult<KanbanProps<Column, Card>, KanbanSlots<Card>> = /* @__PURE__ */ define(
  'Kanban',
  { ...rootProps, label: anyProp },
  ['update:modelValue', 'update:collapsed'],
  (props, { attrs, slots, emit }) =>
    () => {
      const { label, ...root } = props as unknown as KanbanProps & { label?: string }
      const labelSlot = shownSlot(slots.label, label)
      return h(
        KanbanRoot as never,
        {
          ...root,
          ...attrs,
          'onUpdate:modelValue': (value: unknown, details: unknown) =>
            emit('update:modelValue', value, details),
          'onUpdate:collapsed': (collapsed: unknown) => emit('update:collapsed', collapsed),
        },
        {
          default: () => [
            labelSlot && h(KanbanLabel, null, { default: labelSlot }),
            h(KanbanColumns, { content: slots.card }),
          ],
        },
      )
    },
)
