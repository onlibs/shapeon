/**
 * A list put in order by hand: dragged with a mouse, a finger or a pen, or moved with the keys.
 *
 * @packageDocumentation
 */

import {
  connectSortableList,
  createSortableListRuntime,
  type GroupReset,
  type ItemData,
  type ItemValue,
  missingRoot,
  type SortableDrag,
  type SortableItemProps,
  type SortableListApi,
  type SortableListChange,
  type SortableListOptions,
  type SortableListRuntime,
  type SortableMove,
  sortableListItems,
  sortableListOptionKeys,
  sortableListRuntime,
  splitProps,
  stopSortableList,
  trackGroupReset,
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
export type UseSortableListReturn<Item extends ItemData = ItemData> = SortableListApi<
  Item,
  HTMLAttributes<HTMLElement>
>

// Items slide into place before the page is painted, from where they stood.
const useIsomorphicLayoutEffect = typeof document === 'undefined' ? () => {} : useLayoutEffect

/** The sortable list without components. Spread the attributes on your own elements. */
export function useSortableList<Item extends ItemData>(
  options: UseSortableListOptions<Item>,
): UseSortableListReturn<Item> {
  const { onValueChange, ...rest } = options
  const id = `${useId()}-sortable`
  const texts = useTexts()
  const controlled = useControlled(rest.value, [])
  const [own, setOwn] = useState(rest.defaultValue)
  // The first order that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  const [drag, setDrag] = useState<SortableDrag | null>(null)
  const [announcement, announce] = useState('')
  const [labelled, setLabelled] = useState(false)
  const runtime = useRef<SortableListRuntime | null>(null)
  if (!runtime.current) runtime.current = createSortableListRuntime()
  runtime.current.labelled = setLabelled
  const api = connectSortableList<Item, HTMLAttributes<HTMLElement>>(
    {
      id,
      value: (controlled ?? own) as Item['value'][] | undefined,
      drag,
      announcement,
      options: rest,
      texts,
      labelled,
    },
    {
      setDrag,
      commit: (order, move) => {
        setOwn(order)
        onValueChange?.(order, {
          items: sortableListItems(Array.isArray(rest.items) ? rest.items : [], order),
          move: move ?? null,
        })
      },
      announce,
    },
    runtime.current,
    normalizeProps,
  )
  useIsomorphicLayoutEffect(() => api.settle())
  useEffect(() => {
    const own = runtime.current
    return () => {
      if (own) stopSortableList(own)
    }
  }, [])
  // A form reset puts back the order at first.
  const group: GroupReset = {
    rootId: id,
    form: rest.form,
    onReset: () => {
      if (runtime.current) stopSortableList(runtime.current)
      setDrag(null)
      const order = rest.defaultValue ?? first
      api.setValue(Array.isArray(order) ? [...(order as Item['value'][])] : [])
    },
  }
  const live = useRef(group)
  const resetting = useRef(false)
  useEffect(() => {
    live.current = group
  })
  useEffect(() => trackGroupReset(() => live.current, resetting), [])
  return madeIn(api, undefined, options)
}

const SortableListContext = /* @__PURE__ */ createContext<UseSortableListReturn | null>(null)
const SortableItemContext = /* @__PURE__ */ createContext<ItemData | null>(null)

function useSortableListContext(part: string): UseSortableListReturn {
  const context = useContext(SortableListContext)
  if (!context) throw missingRoot(part, 'SortableListRoot')
  return context
}

export type SortableListRootProps<Item extends ItemData = ItemData> = OptionsOrApi<
  UseSortableListOptions<Item>,
  UseSortableListReturn<Item>
> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseSortableListOptions | 'api'>

const rootKeys: Record<keyof UseSortableListOptions, true> = {
  ...sortableListOptionKeys,
  onValueChange: true,
}

/**
 * Holds the state. Renders a `<div>` with what a screen reader is told, the place where the
 * dragged copy goes, and the values of a form; without children, the list itself.
 */
export const SortableListRoot: <Item extends ItemData>(
  props: SortableListRootProps<Item>,
) => ReactNode = /* @__PURE__ */ definePart('SortableListRoot', (props, ref) => {
  const { api: given, children, ...own } = props as SortableListRootProps & { children?: ReactNode }
  const [options, rest] = splitProps<UseSortableListOptions>(own, rootKeys)
  const api = useGiven('SortableListRoot', given, useSortableList, options) as UseSortableListReturn
  return (
    <SortableListContext.Provider value={api}>
      {renderPart(
        'div',
        rest,
        { ...api.getRootProps() },
        ref,
        <>
          {children ?? <SortableListContent />}
          <div {...api.getInstructionsProps()}>{api.instructions}</div>
          <div {...api.getStatusProps()}>{api.announcement}</div>
          <div {...api.getOverlayProps()} />
          {api.formValues.map((one) => (
            <input key={one} {...(api.getHiddenInputProps(one) as object)} />
          ))}
        </>,
      )}
    </SortableListContext.Provider>
  )
}) as never

export type SortableListLabelProps = PartProps<'div'>

/** The name of the list. */
export const SortableListLabel: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'SortableListLabel',
  (props, ref) => {
    const api = useSortableListContext('SortableListLabel')
    const setLabelled = sortableListRuntime(api)?.labelled
    useEffect(() => {
      setLabelled?.(true)
      return () => setLabelled?.(false)
    }, [setLabelled])
    return renderPart('div', props, { ...api.getLabelProps() }, ref)
  },
)

export type SortableListContentProps = PartProps<'ul'>

/** The list: a `<ul>`. Without children, an item with a handle and its text for each item. */
export const SortableListContent: PartComponent<'ul'> = /* @__PURE__ */ definePart<'ul'>(
  'SortableListContent',
  (props, ref) => {
    const api = useSortableListContext('SortableListContent')
    return renderPart(
      'ul',
      props,
      { ...api.getContentProps() },
      ref,
      api.items.map((item) => (
        <SortableListItem key={String(item.value)} item={item}>
          <SortableListHandle />
          {item.label}
        </SortableListItem>
      )),
    )
  },
)

export type SortableListItemProps = PartProps<'li', SortableItemProps>

/** One item: an `<li>`, dragged from anywhere on it but its own controls. Give it its `item`. */
export const SortableListItem: PartComponent<'li', SortableItemProps> = /* @__PURE__ */ definePart<
  'li',
  SortableItemProps
>('SortableListItem', (props, ref) => {
  const { item, ...rest } = props as SortableItemProps & Record<string, unknown>
  const api = useSortableListContext('SortableListItem')
  return (
    <SortableItemContext.Provider value={item}>
      {renderPart('li', rest, { ...api.getItemProps({ item }) }, ref)}
    </SortableItemContext.Provider>
  )
})

export type SortableListHandleProps = PartProps<'button'>

/** The button that moves its item: dragged at once, or with the keys. Put it in an item. */
export const SortableListHandle: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'SortableListHandle',
  (props, ref) => {
    const api = useSortableListContext('SortableListHandle')
    const item = useContext(SortableItemContext)
    if (!item) throw missingRoot('SortableListHandle', 'SortableListItem')
    return renderPart('button', props, { ...api.getHandleProps({ item }) }, ref)
  },
)

export type SortableListProps<Item extends ItemData = ItemData> = SortableListRootProps<Item> & {
  /** The name of the list, shown above it. */
  label?: ReactNode
  /** Content of an item, after its handle. Default: its text. */
  renderItem?: ((item: Item) => ReactNode) | undefined
}

/** The items of the simple form, each with its handle first. */
function SortableListItems<Item extends ItemData>({
  renderItem,
}: {
  renderItem?: ((item: Item) => ReactNode) | undefined
}) {
  const api = useSortableListContext('SortableList') as unknown as UseSortableListReturn<Item>
  return (
    <SortableListContent>
      {api.items.map((item) => (
        <SortableListItem key={String(item.value)} item={item}>
          <SortableListHandle />
          {renderItem ? renderItem(item) : item.label}
        </SortableListItem>
      ))}
    </SortableListContent>
  )
}

/**
 * A whole sortable list in one element.
 *
 * @example
 * ```tsx
 * <SortableList label="Priorities" items={tasks} value={order} onValueChange={setOrder} />
 * ```
 */
export function SortableList<Item extends ItemData>({
  label,
  renderItem,
  ...root
}: SortableListProps<Item>): ReactNode {
  return (
    <SortableListRoot {...(root as SortableListRootProps<Item>)}>
      {isShown(label) && <SortableListLabel>{label}</SortableListLabel>}
      <SortableListItems renderItem={renderItem} />
    </SortableListRoot>
  )
}
