/**
 * A board of columns with cards: a card dragged within its column or to another one, a column
 * dragged along the board, with a mouse, a finger or a pen, or moved with the keys. With lanes,
 * rows across the board, each column has a part in every lane.
 *
 * @packageDocumentation
 */

import {
  type KanbanCardProps as CardPartProps,
  type KanbanColumnProps as ColumnPartProps,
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
  type KanbanRuntime,
  kanbanBoard,
  kanbanCardItems,
  kanbanLanes,
  kanbanOptionKeys,
  kanbanRuntime,
  type KanbanLaneProps as LanePartProps,
  missingRoot,
  splitProps,
  stopKanban,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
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
> = KanbanApi<Column, Card, Lane, HTMLAttributes<HTMLElement>>

// Cards and columns slide into place before the page is painted, from where they stood.
const useIsomorphicLayoutEffect = typeof document === 'undefined' ? () => {} : useLayoutEffect

/** The board without components. Spread the attributes on your own elements. */
export function useKanban<
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
>(options: UseKanbanOptions<Column, Card, Lane>): UseKanbanReturn<Column, Card, Lane> {
  const { onValueChange, onCollapsedChange, onCollapsedLanesChange, onSelectedChange, ...rest } =
    options
  const id = `${useId()}-kanban`
  const texts = useTexts()
  const controlled = useControlled(rest.value, [])
  const [own, setOwn] = useState(rest.defaultValue)
  const folded = useControlled(rest.collapsed, [])
  const [ownFolded, setOwnFolded] = useState<ItemValue[] | undefined>(rest.defaultCollapsed)
  const foldedLanes = useControlled(rest.collapsedLanes, [])
  const [ownFoldedLanes, setOwnFoldedLanes] = useState<ItemValue[] | undefined>(
    rest.defaultCollapsedLanes,
  )
  const picked = useControlled(rest.selected, [])
  const [ownPicked, setOwnPicked] = useState<ItemValue[] | undefined>(rest.defaultSelected)
  const [drag, setDrag] = useState<KanbanDrag | null>(null)
  const [pending, setPending] = useState<string[]>([])
  const [announcement, announce] = useState('')
  const [adding, setAdding] = useState<string | null>(null)
  const [labelled, setLabelled] = useState(false)
  const runtime = useRef<KanbanRuntime | null>(null)
  if (!runtime.current) runtime.current = createKanbanRuntime()
  runtime.current.labelled = setLabelled
  const api = connectKanban<Column, Card, Lane, HTMLAttributes<HTMLElement>>(
    {
      id,
      value: controlled ?? own,
      collapsed: folded ?? ownFolded,
      collapsedLanes: foldedLanes ?? ownFoldedLanes,
      selected: picked ?? ownPicked,
      drag,
      pending,
      announcement,
      adding,
      options: rest,
      texts,
      labelled,
    },
    {
      setDrag,
      commit: (value, move) => {
        setOwn(value)
        const columns = Array.isArray(rest.columns) ? rest.columns : []
        const cards = Array.isArray(rest.cards) ? rest.cards : []
        const lanes = Array.isArray(rest.lanes) ? rest.lanes : undefined
        onValueChange?.(value, {
          columns: kanbanBoard(columns, cards, value, lanes),
          lanes: kanbanLanes(columns, cards, value, lanes),
          move: move ?? null,
        })
      },
      setCollapsed: (keys) => {
        setOwnFolded(keys)
        onCollapsedChange?.(keys as Column['value'][])
      },
      setCollapsedLanes: (keys) => {
        setOwnFoldedLanes(keys)
        onCollapsedLanesChange?.(keys as Lane['value'][])
      },
      setSelected: (keys) => {
        setOwnPicked(keys)
        onSelectedChange?.(keys as Card['value'][])
      },
      setPending,
      announce,
      setAdding,
    },
    runtime.current,
    normalizeProps,
  )
  useIsomorphicLayoutEffect(() => api.settle())
  useEffect(() => {
    const own = runtime.current
    return () => {
      if (own) stopKanban(own)
    }
  }, [])
  return madeIn(api, undefined, options)
}

const KanbanContext = /* @__PURE__ */ createContext<UseKanbanReturn | null>(null)
const KanbanColumnContext = /* @__PURE__ */ createContext<KanbanColumnData | null>(null)
const KanbanCardContext = /* @__PURE__ */ createContext<KanbanCardData | null>(null)
const KanbanLaneContext = /* @__PURE__ */ createContext<KanbanLaneData | null>(null)
/** The column of a lane's part of it. */
const KanbanCellContext = /* @__PURE__ */ createContext<KanbanColumnData | null>(null)
/** The content of a card that the simple form was given. */
const KanbanRenderContext = /* @__PURE__ */ createContext<RenderCard>(undefined)

function useKanbanContext(part: string): UseKanbanReturn {
  const context = useContext(KanbanContext)
  if (!context) throw missingRoot(part, 'KanbanRoot')
  return context
}

function useColumn(part: string): KanbanColumnData {
  const column = useContext(KanbanColumnContext)
  if (!column) throw missingRoot(part, 'KanbanColumn')
  return column
}

function useLane(part: string): KanbanLaneData {
  const lane = useContext(KanbanLaneContext)
  if (!lane) throw missingRoot(part, 'KanbanLane')
  return lane
}

export type KanbanRootProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> = OptionsOrApi<UseKanbanOptions<Column, Card, Lane>, UseKanbanReturn<Column, Card, Lane>> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseKanbanOptions | 'api'>

const rootKeys: Record<keyof UseKanbanOptions, true> = {
  ...kanbanOptionKeys,
  onValueChange: true,
  onCollapsedChange: true,
  onCollapsedLanesChange: true,
  onSelectedChange: true,
}

/**
 * Holds the state. Renders a `<div>` with what a screen reader is told and the place where the
 * dragged copy goes; without children, the board itself.
 */
export const KanbanRoot: <
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
>(
  props: KanbanRootProps<Column, Card, Lane>,
) => ReactNode = /* @__PURE__ */ definePart('KanbanRoot', (props, ref) => {
  const { api: given, children, ...own } = props as KanbanRootProps & { children?: ReactNode }
  const [options, rest] = splitProps<UseKanbanOptions>(own, rootKeys)
  const api = useGiven('KanbanRoot', given, useKanban, options) as UseKanbanReturn
  return (
    <KanbanContext.Provider value={api}>
      {renderPart(
        'div',
        rest,
        { ...api.getRootProps() },
        ref,
        <>
          {children ?? <KanbanContent />}
          <div {...api.getInstructionsProps()}>{api.instructions}</div>
          <div {...api.getStatusProps()}>{api.announcement}</div>
          <div {...api.getOverlayProps()} />
        </>,
      )}
    </KanbanContext.Provider>
  )
}) as never

export type KanbanLabelProps = PartProps<'div'>

/** The name of the board. */
export const KanbanLabel: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanLabel',
  (props, ref) => {
    const api = useKanbanContext('KanbanLabel')
    const setLabelled = kanbanRuntime(api)?.labelled
    useEffect(() => {
      setLabelled?.(true)
      return () => setLabelled?.(false)
    }, [setLabelled])
    return renderPart('div', props, { ...api.getLabelProps() }, ref)
  },
)

type RenderCard = ((card: KanbanCardData) => ReactNode) | undefined

/** Cards as the simple form draws them: each with its handle, then its content. */
/** What the parts that hold cards take: the content of a card, after its handle. */
export interface KanbanCardsOptions {
  /** Content of a card, after its handle, when the part draws its cards. Default: its text. */
  renderCard?: ((card: KanbanCardData) => ReactNode) | undefined
}

/**
 * The cards of a column, or of a lane's part of it: all of them, or with `virtual` those in view
 * and space for the rest.
 */
function KanbanCards({
  part,
  column,
  lane,
  renderCard,
}: KanbanCardsOptions & { part: string; column: KanbanColumnData; lane?: KanbanLaneData }) {
  const api = useKanbanContext(part)
  const given = useContext(KanbanRenderContext)
  const render = renderCard ?? given
  const { id, cards, keep } = api.cardList({ column, lane })
  const drawn = useVirtualList(api.virtual, true, id, cards.length, keep, kanbanCardItems)
  // The keys of cards stay apart from those of the spaces, whatever the value of a card.
  const one = (card: KanbanCardData) => (
    <KanbanCard key={`card:${String(card.value)}`} card={card}>
      <KanbanCardHandle />
      {render ? render(card) : card.label}
    </KanbanCard>
  )
  if (!drawn) return <>{cards.map(one)}</>
  return (
    <>
      {drawn.map((entry) =>
        'index' in entry ? (
          one(cards[entry.index] as KanbanCardData)
        ) : (
          <li
            key={`space:${entry.at}`}
            aria-hidden="true"
            data-shapeon="kanban-space"
            style={{ height: `${entry.space}px`, flexShrink: 0 }}
          />
        ),
      )}
    </>
  )
}

/** The header of a column as the simple form draws it. */
const defaultHeader = (column: KanbanColumnData) => (
  <KanbanColumnHeader>
    <KanbanColumnHandle />
    <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
    <KanbanColumnCount />
    <KanbanColumnToggle />
  </KanbanColumnHeader>
)

/**
 * The board as the simple form draws it: each column with its header and its cards; with lanes,
 * the columns' headers in a row, then each lane with its part of every column.
 */
function DefaultBoard() {
  const api = useKanbanContext('KanbanContent')
  if (!api.lanes.length)
    return api.columns.map(({ column }) => (
      <KanbanColumn key={String(column.value)} column={column}>
        {defaultHeader(column)}
        <KanbanColumnContent />
        <KanbanAdd />
      </KanbanColumn>
    ))
  return (
    <>
      <KanbanColumnRow>
        {api.columns.map(({ column }) => (
          <KanbanColumn key={String(column.value)} column={column}>
            {defaultHeader(column)}
          </KanbanColumn>
        ))}
      </KanbanColumnRow>
      {api.lanes.map(({ lane, columns }) => (
        <KanbanLane key={String(lane.value)} lane={lane}>
          <KanbanLaneHeader>
            <KanbanLaneToggle />
            <KanbanLaneTitle>{lane.label}</KanbanLaneTitle>
            <KanbanLaneCount />
          </KanbanLaneHeader>
          <KanbanLaneContent>
            {columns.map(({ column }) => (
              <KanbanCell key={String(column.value)} column={column}>
                <KanbanCellContent />
                <KanbanAdd />
              </KanbanCell>
            ))}
          </KanbanLaneContent>
        </KanbanLane>
      ))}
    </>
  )
}

export type KanbanContentProps = PartProps<'div'>

/**
 * The columns: a `<div>`. Without children, each column with its header and its cards; with
 * lanes, the columns' headers, then each lane.
 */
export const KanbanContent: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanContent',
  (props, ref) => {
    const api = useKanbanContext('KanbanContent')
    return renderPart('div', props, { ...api.getContentProps() }, ref, <DefaultBoard />)
  },
)

export type KanbanColumnRowProps = PartProps<'div'>

/** With lanes: the row of the columns' headers, above the lanes. */
export const KanbanColumnRow: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanColumnRow',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnRow')
    return renderPart('div', props, { ...api.getColumnRowProps() }, ref)
  },
)

export type KanbanColumnProps = PartProps<'section', ColumnPartProps>

/** One column: a `<section>`. Give it its `column`. */
export const KanbanColumn: PartComponent<'section', ColumnPartProps> = /* @__PURE__ */ definePart<
  'section',
  ColumnPartProps
>('KanbanColumn', (props, ref) => {
  const { column, ...rest } = props as ColumnPartProps & Record<string, unknown>
  const api = useKanbanContext('KanbanColumn')
  return (
    <KanbanColumnContext.Provider value={column}>
      {renderPart('section', rest, { ...api.getColumnProps({ column }) }, ref)}
    </KanbanColumnContext.Provider>
  )
})

export type KanbanColumnHeaderProps = PartProps<'div'>

/** The top of a column: the column is dragged from it, but from its own controls. */
export const KanbanColumnHeader: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanColumnHeader',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnHeader')
    const column = useColumn('KanbanColumnHeader')
    return renderPart('div', props, { ...api.getColumnHeaderProps({ column }) }, ref)
  },
)

export type KanbanColumnTitleProps = PartProps<'h3'>

/** The name of a column: an `<h3>`, which names the column. */
export const KanbanColumnTitle: PartComponent<'h3'> = /* @__PURE__ */ definePart<'h3'>(
  'KanbanColumnTitle',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnTitle')
    const column = useColumn('KanbanColumnTitle')
    return renderPart('h3', props, { ...api.getColumnTitleProps({ column }) }, ref)
  },
)

export type KanbanColumnCountProps = PartProps<'span'>

/** How many cards a column has, and its limit. Without children, "3" or "3 / 5". */
export const KanbanColumnCount: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'KanbanColumnCount',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnCount')
    const column = useColumn('KanbanColumnCount')
    return renderPart(
      'span',
      props,
      { ...api.getColumnCountProps({ column }) },
      ref,
      api.countOf(column),
    )
  },
)

export type KanbanColumnHandleProps = PartProps<'button'>

/** The button that moves its column: dragged at once, or with the keys. */
export const KanbanColumnHandle: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanColumnHandle',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnHandle')
    const column = useColumn('KanbanColumnHandle')
    return renderPart('button', props, { ...api.getColumnHandleProps({ column }) }, ref)
  },
)

export type KanbanColumnToggleProps = PartProps<'button'>

/** The button that hides or shows the cards of its column. */
export const KanbanColumnToggle: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanColumnToggle',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnToggle')
    const column = useColumn('KanbanColumnToggle')
    return renderPart('button', props, { ...api.getColumnToggleProps({ column }) }, ref)
  },
)

export type KanbanColumnContentProps = PartProps<'ul', KanbanCardsOptions>

/**
 * The cards of a column: a `<ul>`, hidden while the column is collapsed. Without children it draws
 * them, each with its handle: with `virtual`, only those in view.
 */
export const KanbanColumnContent: PartComponent<'ul', KanbanCardsOptions> =
  /* @__PURE__ */ definePart<'ul', KanbanCardsOptions>('KanbanColumnContent', (props, ref) => {
    const { renderCard, ...rest } = props as KanbanCardsOptions & Record<string, unknown>
    const api = useKanbanContext('KanbanColumnContent')
    const column = useColumn('KanbanColumnContent')
    return renderPart(
      'ul',
      rest,
      { ...api.getColumnContentProps({ column }) },
      ref,
      <KanbanCards part="KanbanColumnContent" column={column} renderCard={renderCard} />,
    )
  })

export type KanbanLaneProps = PartProps<'div', LanePartProps>

/** One lane: a `<div>` with its header and its part of every column. Give it its `lane`. */
export const KanbanLane: PartComponent<'div', LanePartProps> = /* @__PURE__ */ definePart<
  'div',
  LanePartProps
>('KanbanLane', (props, ref) => {
  const { lane, ...rest } = props as LanePartProps & Record<string, unknown>
  const api = useKanbanContext('KanbanLane')
  return (
    <KanbanLaneContext.Provider value={lane}>
      {renderPart('div', rest, { ...api.getLaneProps({ lane }) }, ref)}
    </KanbanLaneContext.Provider>
  )
})

export type KanbanLaneHeaderProps = PartProps<'div'>

/** The top of a lane: its name, its count and its toggle. */
export const KanbanLaneHeader: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanLaneHeader',
  (props, ref) => {
    const api = useKanbanContext('KanbanLaneHeader')
    const lane = useLane('KanbanLaneHeader')
    return renderPart('div', props, { ...api.getLaneHeaderProps({ lane }) }, ref)
  },
)

export type KanbanLaneTitleProps = PartProps<'h3'>

/** The name of a lane: an `<h3>`, which names the lane and its parts of the columns. */
export const KanbanLaneTitle: PartComponent<'h3'> = /* @__PURE__ */ definePart<'h3'>(
  'KanbanLaneTitle',
  (props, ref) => {
    const api = useKanbanContext('KanbanLaneTitle')
    const lane = useLane('KanbanLaneTitle')
    return renderPart('h3', props, { ...api.getLaneTitleProps({ lane }) }, ref)
  },
)

export type KanbanLaneCountProps = PartProps<'span'>

/** How many cards a lane has. Without children, "3". */
export const KanbanLaneCount: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'KanbanLaneCount',
  (props, ref) => {
    const api = useKanbanContext('KanbanLaneCount')
    const lane = useLane('KanbanLaneCount')
    return renderPart(
      'span',
      props,
      { ...api.getLaneCountProps({ lane }) },
      ref,
      api.laneCountOf(lane),
    )
  },
)

export type KanbanLaneToggleProps = PartProps<'button'>

/** The button that hides or shows the cards of its lane. */
export const KanbanLaneToggle: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanLaneToggle',
  (props, ref) => {
    const api = useKanbanContext('KanbanLaneToggle')
    const lane = useLane('KanbanLaneToggle')
    return renderPart('button', props, { ...api.getLaneToggleProps({ lane }) }, ref)
  },
)

export type KanbanLaneContentProps = PartProps<'div'>

/** A lane's parts of the columns: a `<div>`, hidden while the lane is collapsed. */
export const KanbanLaneContent: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanLaneContent',
  (props, ref) => {
    const api = useKanbanContext('KanbanLaneContent')
    const lane = useLane('KanbanLaneContent')
    return renderPart('div', props, { ...api.getLaneContentProps({ lane }) }, ref)
  },
)

export type KanbanCellProps = PartProps<'div', ColumnPartProps>

/** A lane's part of a column: a `<div>`. Give it its `column`; put it in a lane. */
export const KanbanCell: PartComponent<'div', ColumnPartProps> = /* @__PURE__ */ definePart<
  'div',
  ColumnPartProps
>('KanbanCell', (props, ref) => {
  const { column, ...rest } = props as ColumnPartProps & Record<string, unknown>
  const api = useKanbanContext('KanbanCell')
  const lane = useLane('KanbanCell')
  return (
    <KanbanCellContext.Provider value={column}>
      {renderPart('div', rest, { ...api.getCellProps({ lane, column }) }, ref)}
    </KanbanCellContext.Provider>
  )
})

export type KanbanCellContentProps = PartProps<'ul', KanbanCardsOptions>

/**
 * The cards of a lane's part of a column: a `<ul>`, hidden while the column is collapsed. Without
 * children it draws them, each with its handle: with `virtual`, only those in view.
 */
export const KanbanCellContent: PartComponent<'ul', KanbanCardsOptions> =
  /* @__PURE__ */ definePart<'ul', KanbanCardsOptions>('KanbanCellContent', (props, ref) => {
    const { renderCard, ...rest } = props as KanbanCardsOptions & Record<string, unknown>
    const api = useKanbanContext('KanbanCellContent')
    const lane = useLane('KanbanCellContent')
    const column = useContext(KanbanCellContext)
    if (!column) throw missingRoot('KanbanCellContent', 'KanbanCell')
    return renderPart(
      'ul',
      rest,
      { ...api.getCellContentProps({ lane, column }) },
      ref,
      <KanbanCards part="KanbanCellContent" column={column} lane={lane} renderCard={renderCard} />,
    )
  })

export type KanbanCardProps = PartProps<'li', CardPartProps>

/** One card: an `<li>`, dragged from anywhere on it but its own controls. Give it its `card`. */
export const KanbanCard: PartComponent<'li', CardPartProps> = /* @__PURE__ */ definePart<
  'li',
  CardPartProps
>('KanbanCard', (props, ref) => {
  const { card, ...rest } = props as CardPartProps & Record<string, unknown>
  const api = useKanbanContext('KanbanCard')
  return (
    <KanbanCardContext.Provider value={card}>
      {renderPart('li', rest, { ...api.getCardProps({ card }) }, ref)}
    </KanbanCardContext.Provider>
  )
})

export type KanbanCardHandleProps = PartProps<'button'>

/** The button that moves its card: dragged at once, or with the keys. Put it in a card. */
export const KanbanCardHandle: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanCardHandle',
  (props, ref) => {
    const api = useKanbanContext('KanbanCardHandle')
    const card = useContext(KanbanCardContext)
    if (!card) throw missingRoot('KanbanCardHandle', 'KanbanCard')
    return renderPart('button', props, { ...api.getCardHandleProps({ card }) }, ref)
  },
)

/** The column, and the lane, of a part of the form for a new card: from a cell, or a column. */
function useAddPlace(part: string): { column: KanbanColumnData; lane?: KanbanLaneData } {
  const cell = useContext(KanbanCellContext)
  const column = useContext(KanbanColumnContext)
  const lane = useContext(KanbanLaneContext)
  if (cell && lane) return { column: cell, lane }
  if (!column) throw missingRoot(part, 'KanbanColumn')
  return { column }
}

export type KanbanAddProps = PartProps<'div'>

/**
 * With `onAdd`, under the cards of a column, or with lanes of a cell: a `<div>`, drawn while its
 * cards are shown. Without children, the button, or the form once it is open.
 */
export const KanbanAdd: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanAdd',
  (props, ref) => {
    const api = useKanbanContext('KanbanAdd')
    const place = useAddPlace('KanbanAdd')
    if (!api.canAdd(place)) return null
    return renderPart(
      'div',
      props,
      { ...api.getAddProps(place) },
      ref,
      api.isAdding(place) ? <KanbanAddForm /> : <KanbanAddTrigger />,
    )
  },
)

export type KanbanAddTriggerProps = PartProps<'button'>

/** The button that opens the form for a new card; off while the column is full. */
export const KanbanAddTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanAddTrigger',
  (props, ref) => {
    const api = useKanbanContext('KanbanAddTrigger')
    const place = useAddPlace('KanbanAddTrigger')
    const texts = useTexts()
    return renderPart(
      'button',
      props,
      { ...api.getAddTriggerProps(place) },
      ref,
      texts.kanban.addCard,
    )
  },
)

export type KanbanAddFormProps = PartProps<'form'>

/** The form for a new card: a `<form>`. Without children, its field and its two buttons. */
export const KanbanAddForm: PartComponent<'form'> = /* @__PURE__ */ definePart<'form'>(
  'KanbanAddForm',
  (props, ref) => {
    const api = useKanbanContext('KanbanAddForm')
    const place = useAddPlace('KanbanAddForm')
    return renderPart(
      'form',
      props,
      { ...api.getAddFormProps(place) },
      ref,
      <>
        <KanbanAddInput />
        <KanbanAddSubmit />
        <KanbanAddCancel />
      </>,
    )
  },
)

export type KanbanAddInputProps = PartProps<'input'>

/** The field of the new card's name: an `<input>` that keeps its own text. Give it no `value`. */
export const KanbanAddInput: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'KanbanAddInput',
  (props, ref) => {
    const api = useKanbanContext('KanbanAddInput')
    const place = useAddPlace('KanbanAddInput')
    return renderPart('input', props, { ...api.getAddInputProps(place) }, ref)
  },
)

export type KanbanAddSubmitProps = PartProps<'button'>

/** The button that adds the card. */
export const KanbanAddSubmit: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanAddSubmit',
  (props, ref) => {
    const api = useKanbanContext('KanbanAddSubmit')
    const place = useAddPlace('KanbanAddSubmit')
    const texts = useTexts()
    return renderPart(
      'button',
      props,
      { ...api.getAddSubmitProps(place) },
      ref,
      texts.kanban.addCardSubmit,
    )
  },
)

export type KanbanAddCancelProps = PartProps<'button'>

/** The button that closes the form. */
export const KanbanAddCancel: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'KanbanAddCancel',
  (props, ref) => {
    const api = useKanbanContext('KanbanAddCancel')
    const place = useAddPlace('KanbanAddCancel')
    const texts = useTexts()
    return renderPart(
      'button',
      props,
      { ...api.getAddCancelProps(place) },
      ref,
      texts.kanban.addCardCancel,
    )
  },
)

export type KanbanProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
> = KanbanRootProps<Column, Card, Lane> & {
  /** The name of the board, shown above it. */
  label?: ReactNode
  /** Content of a card, after its handle. Default: its text. */
  renderCard?: ((card: Card) => ReactNode) | undefined
}

/**
 * A whole board in one element.
 *
 * @example
 * ```tsx
 * <Kanban label="Sprint" columns={stages} cards={tasks} value={board} onValueChange={setBoard} />
 * ```
 */
export function Kanban<
  Column extends KanbanColumnData,
  Card extends KanbanCardData,
  Lane extends KanbanLaneData = KanbanLaneData,
>({ label, renderCard, ...root }: KanbanProps<Column, Card, Lane>): ReactNode {
  return (
    <KanbanRoot {...(root as KanbanRootProps<Column, Card, Lane>)}>
      {isShown(label) && <KanbanLabel>{label}</KanbanLabel>}
      <KanbanRenderContext.Provider value={renderCard as RenderCard}>
        <KanbanContent />
      </KanbanRenderContext.Provider>
    </KanbanRoot>
  )
}
