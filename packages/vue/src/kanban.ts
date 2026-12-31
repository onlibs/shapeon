/**
 * A board of columns with cards: a card dragged within its column or to another one, a column
 * dragged along the board, with a mouse, a finger or a pen, or moved with the keys. With lanes,
 * rows across the board, each column has a part in every lane.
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
  type KanbanLaneData,
  type KanbanLaneView,
  type KanbanMove,
  type KanbanNewCard,
  type KanbanOptions,
  type KanbanPlace,
  kanbanBoard,
  kanbanCardItems,
  kanbanLanes,
  kanbanRuntime,
  missingRoot,
  stopKanban,
  type Texts,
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
  booleanOrObject,
  type DefaultSlot,
  define,
  type GenericResult,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'
import { useVirtualList } from './internal/virtual-list'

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
  KanbanLaneData,
  KanbanLaneView,
  KanbanMove,
  KanbanNewCard,
  KanbanOptions,
  KanbanPlace,
}

export interface UseKanbanOptions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> extends KanbanOptions<Column, Card, Lane> {
  /** Called with the new board; `details.move` tells what moved, `null` when a move is put back. */
  onValueChange?:
    | ((value: KanbanColumnValue[], details: KanbanChange<Column, Card, Lane>) => void)
    | undefined
  /** Called with the values of the collapsed columns. */
  onCollapsedChange?: ((collapsed: Column['value'][]) => void) | undefined
  /** Called with the values of the collapsed lanes. */
  onCollapsedLanesChange?: ((collapsed: Lane['value'][]) => void) | undefined
  /** With `multiple`: called with the values of the picked cards, in the order of the board. */
  onSelectedChange?: ((selected: Card['value'][]) => void) | undefined
}

/** State and attributes of a board, for your own markup. */
export type UseKanbanReturn<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> = ComputedRef<KanbanApi<Column, Card, Lane, HTMLAttributes>>

/** The board without components: bind the attributes to your own elements with `v-bind`. */
export function useKanban<
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
>(
  options: MaybeRefOrGetter<UseKanbanOptions<Column, Card, Lane>>,
): UseKanbanReturn<Column, Card, Lane> {
  const id = `${useId()}-kanban`
  const texts = useTexts()
  const controlled = useControlled(() => toValue(options).value, [])
  const own = shallowRef(toValue(options).defaultValue)
  const folded = useControlled(() => toValue(options).collapsed, [])
  const ownFolded = shallowRef<ItemValue[] | undefined>(toValue(options).defaultCollapsed)
  const foldedLanes = useControlled(() => toValue(options).collapsedLanes, [])
  const ownFoldedLanes = shallowRef<ItemValue[] | undefined>(toValue(options).defaultCollapsedLanes)
  const picked = useControlled(() => toValue(options).selected, [])
  const ownPicked = shallowRef<ItemValue[] | undefined>(toValue(options).defaultSelected)
  const drag = shallowRef<KanbanDrag | null>(null)
  const pending = shallowRef<string[]>([])
  const announcement = shallowRef('')
  const adding = shallowRef<string | null>(null)
  const labelled = shallowRef(false)
  const runtime = createKanbanRuntime()
  runtime.labelled = (on) => {
    labelled.value = on
  }
  const api = computed(() => {
    const {
      onValueChange: _,
      onCollapsedChange: _c,
      onCollapsedLanesChange: _l,
      onSelectedChange: _s,
      ...rest
    } = toValue(options)
    return connectKanban<Column, Card, Lane, HTMLAttributes>(
      {
        id,
        value: controlled.value ?? own.value,
        collapsed: folded.value ?? ownFolded.value,
        collapsedLanes: foldedLanes.value ?? ownFoldedLanes.value,
        selected: picked.value ?? ownPicked.value,
        drag: drag.value,
        pending: pending.value,
        announcement: announcement.value,
        adding: adding.value,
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
          const columns = Array.isArray(rest.columns) ? rest.columns : []
          const cards = Array.isArray(rest.cards) ? rest.cards : []
          const lanes = Array.isArray(rest.lanes) ? rest.lanes : undefined
          toValue(options).onValueChange?.(value, {
            columns: kanbanBoard(columns, cards, value, lanes),
            lanes: kanbanLanes(columns, cards, value, lanes),
            move: move ?? null,
          })
        },
        setCollapsed: (keys) => {
          ownFolded.value = keys
          toValue(options).onCollapsedChange?.(keys as Column['value'][])
        },
        setCollapsedLanes: (keys) => {
          ownFoldedLanes.value = keys
          toValue(options).onCollapsedLanesChange?.(keys as Lane['value'][])
        },
        setSelected: (keys) => {
          ownPicked.value = keys
          toValue(options).onSelectedChange?.(keys as Card['value'][])
        },
        setPending: (keys) => {
          pending.value = keys
        },
        announce: (text) => {
          announcement.value = text
        },
        setAdding: (key) => {
          adding.value = key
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
const laneKey: InjectionKey<() => KanbanLaneData> = /* @__PURE__ */ Symbol('shapeon-kanban-lane')
/** The column of a lane's part of it. */
const cellKey: InjectionKey<() => KanbanColumnData> = /* @__PURE__ */ Symbol('shapeon-kanban-cell')
/** The `card` slot that the simple form was given. */
const cardSlotKey: InjectionKey<() => CardSlot | undefined> = /* @__PURE__ */ Symbol(
  'shapeon-kanban-card-slot',
)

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

function useLane(part: string): () => KanbanLaneData {
  const lane = inject(laneKey, null)
  if (!lane) throw missingRoot(part, 'KanbanLane')
  return lane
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
  onAdd: anyProp,
  collapsed: anyProp,
  defaultCollapsed: anyProp,
  lanes: anyProp,
  collapsedLanes: anyProp,
  defaultCollapsedLanes: anyProp,
  virtual: booleanOrObject,
  multiple: optionalBoolean,
  selected: anyProp,
  defaultSelected: anyProp,
}

export interface KanbanRootOptions<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> extends Omit<KanbanOptions<Column, Card, Lane>, 'value'>,
    GivenApi<UseKanbanReturn<Column, Card, Lane>> {
  /** The board, for `v-model`. */
  modelValue?: readonly KanbanColumnValue[] | undefined
  /** The second argument tells what moved, or `move: null` when a move is put back. */
  'onUpdate:modelValue'?:
    | ((value: KanbanColumnValue[], details: KanbanChange<Column, Card, Lane>) => void)
    | undefined
  /** The collapsed columns, for `v-model:collapsed`. */
  'onUpdate:collapsed'?: ((collapsed: Column['value'][]) => void) | undefined
  /** The collapsed lanes, for `v-model:collapsedLanes`. */
  'onUpdate:collapsedLanes'?: ((collapsed: Lane['value'][]) => void) | undefined
  /** With `multiple`: the picked cards, for `v-model:selected`. */
  'onUpdate:selected'?: ((selected: Card['value'][]) => void) | undefined
}

export type KanbanRootProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> = PartProps<
  'div',
  OptionsOrApi<KanbanRootOptions<Column, Card, Lane>, UseKanbanReturn<Column, Card, Lane>>
>

/**
 * Holds the state. Renders a `<div>` with what a screen reader is told and the place where the
 * dragged copy goes; without a slot, the board itself.
 */
export const KanbanRoot: <
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
>(
  props: KanbanRootProps<Column, Card, Lane>,
) => GenericResult<KanbanRootProps<Column, Card, Lane>, DefaultSlot> = /* @__PURE__ */ define(
  'KanbanRoot',
  rootProps,
  ['update:modelValue', 'update:collapsed', 'update:collapsedLanes', 'update:selected'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('KanbanRoot', props, () =>
      useKanban(() => {
        const { as: _, api: _api, modelValue, modelModifiers: _m, ...options } = props
        return {
          ...(options as unknown as KanbanOptions),
          value: modelValue as KanbanColumnValue[] | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
          onCollapsedChange: (collapsed) => emit('update:collapsed', collapsed),
          onCollapsedLanesChange: (collapsed) => emit('update:collapsedLanes', collapsed),
          onSelectedChange: (selected) => emit('update:selected', selected),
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

/** Content of a card, after its handle. */
type CardSlot = (props: { card: KanbanCardData }) => VNodeChild

/**
 * The cards of a column, or of a lane's part of it: all of them, or with `virtual` those in view
 * and space for the rest. Each has its handle, then its content.
 */
const KanbanCards = /* @__PURE__ */ define<
  PartComponent<'div', { part?: unknown; column?: unknown; lane?: unknown; content?: unknown }>
>(
  'KanbanCards',
  { part: anyProp, column: anyProp, lane: anyProp, content: anyProp },
  [],
  (props) => {
    const api = useKanbanContext(props.part as string)
    const given = inject(cardSlotKey, null)
    const read = () =>
      api.value.cardList({
        column: props.column as KanbanColumnData,
        lane: props.lane as KanbanLaneData | undefined,
      })
    const list = computed(read)
    const drawn = useVirtualList(
      () => api.value.virtual,
      () => true,
      () => list.value.id,
      () => list.value.cards.length,
      // Read each time: the card with the focus changes with no change of the board.
      () => read().keep,
      kanbanCardItems,
    )
    return () => {
      const { cards } = list.value
      const content = (props.content as CardSlot | undefined) ?? given?.()
      const one = (card: KanbanCardData) =>
        h(
          KanbanCard,
          // Apart from the keys of the spaces, whatever the value of a card.
          { key: `card:${String(card.value)}`, card },
          { default: () => [h(KanbanCardHandle), content ? content({ card }) : card.label] },
        )
      if (!drawn.value) return cards.map(one)
      return drawn.value.map((entry) =>
        'index' in entry
          ? one(cards[entry.index] as KanbanCardData)
          : h('li', {
              key: `space:${entry.at}`,
              'aria-hidden': 'true',
              'data-shapeon': 'kanban-space',
              style: { height: `${entry.space}px`, flexShrink: '0' },
            }),
      )
    }
  },
)

/** The header of a column as the simple form draws it. */
const defaultHeader = (column: KanbanColumnData) =>
  h(KanbanColumnHeader, null, {
    default: () => [
      h(KanbanColumnHandle),
      h(KanbanColumnTitle, null, { default: () => column.label }),
      h(KanbanColumnCount),
      h(KanbanColumnToggle),
    ],
  })

/**
 * The board as the simple form draws it: each column with its header and its cards; with lanes,
 * the columns' headers in a row, then each lane with its part of every column.
 */
const defaultBoard = (
  api: KanbanApi<KanbanColumnData, KanbanCardData, KanbanLaneData, HTMLAttributes>,
): VNodeChild => {
  if (!api.lanes.length)
    return api.columns.map(({ column }) =>
      h(
        KanbanColumn,
        { key: String(column.value), column },
        { default: () => [defaultHeader(column), h(KanbanColumnContent), h(KanbanAdd)] },
      ),
    )
  return [
    h(KanbanColumnRow, null, {
      default: () =>
        api.columns.map(({ column }) =>
          h(
            KanbanColumn,
            { key: String(column.value), column },
            { default: () => defaultHeader(column) },
          ),
        ),
    }),
    ...api.lanes.map(({ lane, columns }) =>
      h(
        KanbanLane,
        { key: String(lane.value), lane },
        {
          default: () => [
            h(KanbanLaneHeader, null, {
              default: () => [
                h(KanbanLaneToggle),
                h(KanbanLaneTitle, null, { default: () => lane.label }),
                h(KanbanLaneCount),
              ],
            }),
            h(KanbanLaneContent, null, {
              default: () =>
                columns.map(({ column }) =>
                  h(
                    KanbanCell,
                    { key: String(column.value), column },
                    { default: () => [h(KanbanCellContent), h(KanbanAdd)] },
                  ),
                ),
            }),
          ],
        },
      ),
    ),
  ]
}

export type KanbanContentProps = PartProps<'div'>

/**
 * The columns: a `<div>`. Without a slot, each column with its header and its cards; with lanes,
 * the columns' headers, then each lane.
 */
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
        slots.default ?? (() => defaultBoard(api.value)),
      )
  },
)

export type KanbanColumnRowProps = PartProps<'div'>

/** With lanes: the row of the columns' headers, above the lanes. */
export const KanbanColumnRow: PartComponent<'div'> = /* @__PURE__ */ define(
  'KanbanColumnRow',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanColumnRow')
    return () =>
      renderPart('div', props.as, attrs, raw(api.value.getColumnRowProps()), slots.default)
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
    api: KanbanApi<KanbanColumnData, KanbanCardData, KanbanLaneData, HTMLAttributes>,
    column: KanbanColumnData,
  ) => HTMLAttributes,
  fallback?: (
    api: KanbanApi<KanbanColumnData, KanbanCardData, KanbanLaneData, HTMLAttributes>,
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

/**
 * The cards of a column: a `<ul>`, hidden while the column is collapsed. Without a default slot it
 * draws them, each with its handle and the `card` slot: with `virtual`, only those in view.
 */
export const KanbanColumnContent: PartComponent<'ul'> = /* @__PURE__ */ define(
  'KanbanColumnContent',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanColumnContent')
    const column = useColumn('KanbanColumnContent')
    return () =>
      renderPart(
        'ul',
        props.as,
        attrs,
        raw(api.value.getColumnContentProps({ column: column() })),
        slots.default ??
          (() =>
            h(KanbanCards, {
              part: 'KanbanColumnContent',
              column: column(),
              content: slots.card,
            })),
      )
  },
)

export type KanbanLaneProps<Lane extends KanbanLaneData = KanbanLaneData> = PartProps<
  'div',
  { lane: Lane }
>

/** One lane: a `<div>` with its header and its part of every column. Give it its `lane`. */
export const KanbanLane: PartComponent<'div', { lane: KanbanLaneData }> = /* @__PURE__ */ define(
  'KanbanLane',
  { lane: anyProp },
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanLane')
    provide(laneKey, () => props.lane as KanbanLaneData)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getLaneProps({ lane: props.lane as KanbanLaneData })),
        slots.default,
      )
  },
)

/** A part of a lane, from its lane. */
const lanePart = <Tag extends keyof IntrinsicElementAttributes>(
  name: string,
  tag: Tag,
  props: (
    api: KanbanApi<KanbanColumnData, KanbanCardData, KanbanLaneData, HTMLAttributes>,
    lane: KanbanLaneData,
  ) => HTMLAttributes,
  fallback?: (
    api: KanbanApi<KanbanColumnData, KanbanCardData, KanbanLaneData, HTMLAttributes>,
    lane: KanbanLaneData,
  ) => VNodeChild,
): PartComponent<Tag> =>
  define(name, {}, [], (own, { attrs, slots }) => {
    const api = useKanbanContext(name)
    const lane = useLane(name)
    return () =>
      renderPart(
        tag,
        own.as,
        attrs,
        raw(props(api.value, lane())),
        slots.default ?? (fallback ? () => fallback(api.value, lane()) : undefined),
      )
  }) as never

export type KanbanLaneHeaderProps = PartProps<'div'>

/** The top of a lane: its name, its count and its toggle. */
export const KanbanLaneHeader: PartComponent<'div'> = /* @__PURE__ */ lanePart(
  'KanbanLaneHeader',
  'div',
  (api, lane) => api.getLaneHeaderProps({ lane }),
)

export type KanbanLaneTitleProps = PartProps<'h3'>

/** The name of a lane: an `<h3>`, which names the lane and its parts of the columns. */
export const KanbanLaneTitle: PartComponent<'h3'> = /* @__PURE__ */ lanePart(
  'KanbanLaneTitle',
  'h3',
  (api, lane) => api.getLaneTitleProps({ lane }),
)

export type KanbanLaneCountProps = PartProps<'span'>

/** How many cards a lane has. Without a slot, "3". */
export const KanbanLaneCount: PartComponent<'span'> = /* @__PURE__ */ lanePart(
  'KanbanLaneCount',
  'span',
  (api, lane) => api.getLaneCountProps({ lane }),
  (api, lane) => api.laneCountOf(lane),
)

export type KanbanLaneToggleProps = PartProps<'button'>

/** The button that hides or shows the cards of its lane. */
export const KanbanLaneToggle: PartComponent<'button'> = /* @__PURE__ */ lanePart(
  'KanbanLaneToggle',
  'button',
  (api, lane) => api.getLaneToggleProps({ lane }),
)

export type KanbanLaneContentProps = PartProps<'div'>

/** A lane's parts of the columns: a `<div>`, hidden while the lane is collapsed. */
export const KanbanLaneContent: PartComponent<'div'> = /* @__PURE__ */ lanePart(
  'KanbanLaneContent',
  'div',
  (api, lane) => api.getLaneContentProps({ lane }),
)

export type KanbanCellProps<Column extends KanbanColumnData = KanbanColumnData> = PartProps<
  'div',
  { column: Column }
>

/** A lane's part of a column: a `<div>`. Give it its `column`; put it in a lane. */
export const KanbanCell: PartComponent<'div', { column: KanbanColumnData }> =
  /* @__PURE__ */ define('KanbanCell', { column: anyProp }, [], (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanCell')
    const lane = useLane('KanbanCell')
    provide(cellKey, () => props.column as KanbanColumnData)
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getCellProps({ lane: lane(), column: props.column as KanbanColumnData })),
        slots.default,
      )
  })

export type KanbanCellContentProps = PartProps<'ul'>

/**
 * The cards of a lane's part of a column: a `<ul>`, hidden while the column is collapsed. Without a
 * default slot it draws them, each with its handle and the `card` slot: with `virtual`, only those
 * in view.
 */
export const KanbanCellContent: PartComponent<'ul'> = /* @__PURE__ */ define(
  'KanbanCellContent',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanCellContent')
    const lane = useLane('KanbanCellContent')
    const column = inject(cellKey, null)
    if (!column) throw missingRoot('KanbanCellContent', 'KanbanCell')
    return () =>
      renderPart(
        'ul',
        props.as,
        attrs,
        raw(api.value.getCellContentProps({ lane: lane(), column: column() })),
        slots.default ??
          (() =>
            h(KanbanCards, {
              part: 'KanbanCellContent',
              column: column(),
              lane: lane(),
              content: slots.card,
            })),
      )
  },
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

/** The column, and the lane, of a part of the form for a new card: from a cell, or a column. */
function useAddPlace(part: string): () => { column: KanbanColumnData; lane?: KanbanLaneData } {
  const cell = inject(cellKey, null)
  const column = inject(columnKey, null)
  const lane = inject(laneKey, null)
  if (cell && lane) return () => ({ column: cell(), lane: lane() })
  if (!column) throw missingRoot(part, 'KanbanColumn')
  return () => ({ column: column() })
}

/** A part of the form for a new card, from its place, with its words when it has no slot. */
const addPart = <Tag extends keyof IntrinsicElementAttributes>(
  name: string,
  tag: Tag,
  props: (
    api: KanbanApi<KanbanColumnData, KanbanCardData, KanbanLaneData, HTMLAttributes>,
    place: { column: KanbanColumnData; lane?: KanbanLaneData },
  ) => HTMLAttributes,
  words?: (texts: Texts['kanban']) => string,
): PartComponent<Tag> =>
  define(name, {}, [], (own, { attrs, slots }) => {
    const api = useKanbanContext(name)
    const place = useAddPlace(name)
    const texts = useTexts()
    return () =>
      renderPart(
        tag,
        own.as,
        attrs,
        raw(props(api.value, place())),
        slots.default ?? (words ? () => words(texts.value.kanban) : undefined),
      )
  }) as never

export type KanbanAddProps = PartProps<'div'>

/**
 * With `onAdd`, under the cards of a column, or with lanes of a cell: a `<div>`, drawn while its
 * cards are shown. Without a slot, the button, or the form once it is open.
 */
export const KanbanAdd: PartComponent<'div'> = /* @__PURE__ */ define(
  'KanbanAdd',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanAdd')
    const place = useAddPlace('KanbanAdd')
    return () => {
      const where = place()
      if (!api.value.canAdd(where)) return null
      return renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getAddProps(where)),
        slots.default ?? (() => h(api.value.isAdding(where) ? KanbanAddForm : KanbanAddTrigger)),
      )
    }
  },
)

export type KanbanAddTriggerProps = PartProps<'button'>

/** The button that opens the form for a new card; off while the column is full. */
export const KanbanAddTrigger: PartComponent<'button'> = /* @__PURE__ */ addPart(
  'KanbanAddTrigger',
  'button',
  (api, place) => api.getAddTriggerProps(place),
  (words) => words.addCard,
)

export type KanbanAddFormProps = PartProps<'form'>

/** The form for a new card: a `<form>`. Without a slot, its field and its two buttons. */
export const KanbanAddForm: PartComponent<'form'> = /* @__PURE__ */ define(
  'KanbanAddForm',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useKanbanContext('KanbanAddForm')
    const place = useAddPlace('KanbanAddForm')
    return () =>
      renderPart(
        'form',
        props.as,
        attrs,
        raw(api.value.getAddFormProps(place())),
        slots.default ?? (() => [h(KanbanAddInput), h(KanbanAddSubmit), h(KanbanAddCancel)]),
      )
  },
)

export type KanbanAddInputProps = PartProps<'input'>

/** The field of the new card's name: an `<input>` that keeps its own text. Give it no `v-model`. */
export const KanbanAddInput: PartComponent<'input'> = /* @__PURE__ */ addPart(
  'KanbanAddInput',
  'input',
  (api, place) => api.getAddInputProps(place),
)

export type KanbanAddSubmitProps = PartProps<'button'>

/** The button that adds the card. */
export const KanbanAddSubmit: PartComponent<'button'> = /* @__PURE__ */ addPart(
  'KanbanAddSubmit',
  'button',
  (api, place) => api.getAddSubmitProps(place),
  (words) => words.addCardSubmit,
)

export type KanbanAddCancelProps = PartProps<'button'>

/** The button that closes the form. */
export const KanbanAddCancel: PartComponent<'button'> = /* @__PURE__ */ addPart(
  'KanbanAddCancel',
  'button',
  (api, place) => api.getAddCancelProps(place),
  (words) => words.addCardCancel,
)

/** The columns of the simple form. */
const KanbanColumns = /* @__PURE__ */ define<PartComponent<'div', { content?: unknown }>>(
  'KanbanColumns',
  { content: anyProp },
  [],
  (props) => {
    provide(cardSlotKey, () => props.content as CardSlot | undefined)
    return () => h(KanbanContent)
  },
)

export type KanbanProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> = KanbanRootProps<Column, Card, Lane> & {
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
export const Kanban: <
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
>(
  props: KanbanProps<Column, Card, Lane>,
) => GenericResult<KanbanProps<Column, Card, Lane>, KanbanSlots<Card>> = /* @__PURE__ */ define(
  'Kanban',
  { ...rootProps, label: anyProp },
  ['update:modelValue', 'update:collapsed', 'update:collapsedLanes', 'update:selected'],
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
          'onUpdate:collapsedLanes': (collapsed: unknown) =>
            emit('update:collapsedLanes', collapsed),
          'onUpdate:selected': (selected: unknown) => emit('update:selected', selected),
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
