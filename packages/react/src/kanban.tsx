/**
 * A board of columns with cards: a card dragged within its column or to another one, a column
 * dragged along the board, with a mouse, a finger or a pen, or moved with the keys.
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
  type KanbanMove,
  type KanbanOptions,
  type KanbanPlace,
  type KanbanRuntime,
  kanbanBoard,
  kanbanOptionKeys,
  kanbanRuntime,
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
> = KanbanApi<Column, Card, HTMLAttributes<HTMLElement>>

// Cards and columns slide into place before the page is painted, from where they stood.
const useIsomorphicLayoutEffect = typeof document === 'undefined' ? () => {} : useLayoutEffect

/** The board without components. Spread the attributes on your own elements. */
export function useKanban<Column extends KanbanColumnData, Card extends KanbanCardData>(
  options: UseKanbanOptions<Column, Card>,
): UseKanbanReturn<Column, Card> {
  const { onValueChange, onCollapsedChange, ...rest } = options
  const id = `${useId()}-kanban`
  const texts = useTexts()
  const controlled = useControlled(rest.value, [])
  const [own, setOwn] = useState(rest.defaultValue)
  const folded = useControlled(rest.collapsed, [])
  const [ownFolded, setOwnFolded] = useState<ItemValue[] | undefined>(rest.defaultCollapsed)
  const [drag, setDrag] = useState<KanbanDrag | null>(null)
  const [pending, setPending] = useState<string[]>([])
  const [announcement, announce] = useState('')
  const [labelled, setLabelled] = useState(false)
  const runtime = useRef<KanbanRuntime | null>(null)
  if (!runtime.current) runtime.current = createKanbanRuntime()
  runtime.current.labelled = setLabelled
  const api = connectKanban<Column, Card, HTMLAttributes<HTMLElement>>(
    {
      id,
      value: controlled ?? own,
      collapsed: folded ?? ownFolded,
      drag,
      pending,
      announcement,
      options: rest,
      texts,
      labelled,
    },
    {
      setDrag,
      commit: (value, move) => {
        setOwn(value)
        onValueChange?.(value, {
          columns: kanbanBoard(
            Array.isArray(rest.columns) ? rest.columns : [],
            Array.isArray(rest.cards) ? rest.cards : [],
            value,
          ),
          move: move ?? null,
        })
      },
      setCollapsed: (keys) => {
        setOwnFolded(keys)
        onCollapsedChange?.(keys as Column['value'][])
      },
      setPending,
      announce,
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

export type KanbanRootProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = OptionsOrApi<UseKanbanOptions<Column, Card>, UseKanbanReturn<Column, Card>> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseKanbanOptions | 'api'>

const rootKeys: Record<keyof UseKanbanOptions, true> = {
  ...kanbanOptionKeys,
  onValueChange: true,
  onCollapsedChange: true,
}

/**
 * Holds the state. Renders a `<div>` with what a screen reader is told and the place where the
 * dragged copy goes; without children, the board itself.
 */
export const KanbanRoot: <Column extends KanbanColumnData, Card extends KanbanCardData>(
  props: KanbanRootProps<Column, Card>,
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

/** A column as the simple form draws it: its header, then its cards. */
function DefaultColumn({
  view,
  renderCard,
}: {
  view: KanbanColumnView
  renderCard?: ((card: KanbanCardData) => ReactNode) | undefined
}) {
  const { column, cards } = view
  return (
    <KanbanColumn column={column}>
      <KanbanColumnHeader>
        <KanbanColumnHandle />
        <KanbanColumnTitle>{column.label}</KanbanColumnTitle>
        <KanbanColumnCount />
        <KanbanColumnToggle />
      </KanbanColumnHeader>
      <KanbanColumnContent>
        {cards.map((card) => (
          <KanbanCard key={String(card.value)} card={card}>
            <KanbanCardHandle />
            {renderCard ? renderCard(card) : card.label}
          </KanbanCard>
        ))}
      </KanbanColumnContent>
    </KanbanColumn>
  )
}

export type KanbanContentProps = PartProps<'div'>

/** The columns: a `<div>`. Without children, each column with its header and its cards. */
export const KanbanContent: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'KanbanContent',
  (props, ref) => {
    const api = useKanbanContext('KanbanContent')
    return renderPart(
      'div',
      props,
      { ...api.getContentProps() },
      ref,
      api.columns.map((view) => <DefaultColumn key={String(view.column.value)} view={view} />),
    )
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

export type KanbanColumnContentProps = PartProps<'ul'>

/** The cards of a column: a `<ul>`, hidden while the column is collapsed. */
export const KanbanColumnContent: PartComponent<'ul'> = /* @__PURE__ */ definePart<'ul'>(
  'KanbanColumnContent',
  (props, ref) => {
    const api = useKanbanContext('KanbanColumnContent')
    const column = useColumn('KanbanColumnContent')
    return renderPart('ul', props, { ...api.getColumnContentProps({ column }) }, ref)
  },
)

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

export type KanbanProps<
  Column extends KanbanColumnData = KanbanColumnData,
  Card extends KanbanCardData = KanbanCardData,
> = KanbanRootProps<Column, Card> & {
  /** The name of the board, shown above it. */
  label?: ReactNode
  /** Content of a card, after its handle. Default: its text. */
  renderCard?: ((card: Card) => ReactNode) | undefined
}

/** The columns of the simple form. */
function KanbanColumns({ renderCard }: { renderCard?: ((card: never) => ReactNode) | undefined }) {
  const api = useKanbanContext('Kanban')
  return (
    <KanbanContent>
      {api.columns.map((view) => (
        <DefaultColumn
          key={String(view.column.value)}
          view={view}
          renderCard={renderCard as ((card: KanbanCardData) => ReactNode) | undefined}
        />
      ))}
    </KanbanContent>
  )
}

/**
 * A whole board in one element.
 *
 * @example
 * ```tsx
 * <Kanban label="Sprint" columns={stages} cards={tasks} value={board} onValueChange={setBoard} />
 * ```
 */
export function Kanban<Column extends KanbanColumnData, Card extends KanbanCardData>({
  label,
  renderCard,
  ...root
}: KanbanProps<Column, Card>): ReactNode {
  return (
    <KanbanRoot {...(root as KanbanRootProps<Column, Card>)}>
      {isShown(label) && <KanbanLabel>{label}</KanbanLabel>}
      <KanbanColumns renderCard={renderCard as ((card: never) => ReactNode) | undefined} />
    </KanbanRoot>
  )
}
