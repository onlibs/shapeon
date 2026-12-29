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
  type CascadeSelectOptions,
  cascadeActive,
  cascadeItems,
  cascadeMachineProps,
  cascadeSelectOptionKeys,
  connectCascadeSelect,
  createCascadeLoader,
  inField,
  missingRoot,
  popoverMachine,
  revealCascade,
  splitFocusAttrs,
  splitProps,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { type PopupContentOptions, usePopup } from './internal/popup'
import { useTexts } from './internal/texts'

export type {
  CascadeColumn,
  CascadeItem,
  CascadeItemProps,
  CascadeMatch,
  CascadeSelectApi,
  CascadeSelectOptions,
}

export interface UseCascadeSelectOptions<Item extends CascadeItem = CascadeItem>
  extends CascadeSelectOptions<Item> {
  /** Called with the path chosen, from the top, and its items; `null` when it is emptied. */
  onValueChange?: ((value: Item['value'][] | null, details: { items: Item[] }) => void) | undefined
  /** Called when the levels open or close. */
  onOpenChange?: ((open: boolean) => void) | undefined
}

export type UseCascadeSelectReturn<Item extends CascadeItem = CascadeItem> = CascadeSelectApi<
  Item,
  HTMLAttributes<HTMLElement>
>

/** A text typed in the search waits this long for the next key before a server is asked. */
const searchDelay = 200

/** The cascade select without components: spread the attributes on your own elements. */
export function useCascadeSelect<Item extends CascadeItem = CascadeItem>(
  options: UseCascadeSelectOptions<Item>,
): UseCascadeSelectReturn<Item> {
  const { onValueChange, onOpenChange, ...given } = options
  const field = useContext(FieldContext)?.api.control
  const rest = inField(given, field) as CascadeSelectOptions<Item>
  const texts = useTexts()
  const ownId = useId()
  const id = `${ownId}-cascade`
  const triggerId = field?.controlId ?? rest.id ?? `${id}-trigger`
  const controlled = useControlled(rest.value, null)
  const [own, setOwn] = useState<Item['value'][] | null>(() =>
    rest.defaultValue ? [...rest.defaultValue] : null,
  )
  const value = controlled === undefined ? own : controlled ? [...controlled] : null
  const openControlled = useControlled(rest.open, false)
  const [ownOpen, setOwnOpen] = useState(!!rest.defaultOpen)
  const open = openControlled ?? ownOpen
  const [trail, setTrailState] = useState<Item['value'][]>([])
  const [highlighted, setHighlighted] = useState<Item['value'] | null>(null)
  const [search, setSearch] = useState('')
  const [match, setMatch] = useState(0)
  const [loads, setLoads] = useState<CascadeLoads<Item>>(() => new Map())
  const [found, setFound] = useState<CascadeFound<Item> | undefined>(undefined)
  // The items of the value as last chosen: they name a path from a server's search.
  const [chosen, setChosen] = useState<Item[] | undefined>(undefined)
  // The app's loader as it is now: one given anew at every render is not a new loader.
  const latestLoad = useRef(rest.loadChildren)
  latestLoad.current = rest.loadChildren
  const loader = useRef<ReturnType<typeof createCascadeLoader<Item>> | null>(null)
  if (!loader.current)
    loader.current = createCascadeLoader<Item>(
      (item, context) =>
        latestLoad.current ? latestLoad.current(item, context) : Promise.resolve([]),
      setLoads,
    )
  const setOpen = (next: boolean) => {
    setOwnOpen(next)
    if (!next) {
      setSearch('')
      setFound(undefined)
    }
    if (next !== open) onOpenChange?.(next)
  }
  // A label of its own names it once it is on the page; inside a field, the field's does.
  const [labelled, setLabelled] = useState(false)
  const labelId = field?.labelId ?? (labelled ? `${id}-label` : undefined)
  const service = useMachine(
    popoverMachine,
    cascadeMachineProps(
      id,
      triggerId,
      rest,
      open && !rest.disabled && !rest.readOnly,
      setOpen,
      () => (typeof document === 'undefined' ? null : document.getElementById(`${id}-root`)),
    ),
  )
  const state = {
    id,
    triggerId,
    value,
    open,
    trail,
    highlighted,
    search,
    match,
    loads,
    found,
    chosen,
    options: rest,
    texts,
    labelId,
    describedBy: field?.describedBy,
  }
  const api = connectCascadeSelect<Item, HTMLAttributes<HTMLElement>>(
    state,
    {
      setValue: (next, items) => {
        setOwn(next)
        setChosen(items)
        onValueChange?.(next, { items })
      },
      setOpen,
      setTrail: (next, item) => {
        setTrailState(next)
        setHighlighted(item)
      },
      setHighlighted,
      setSearch,
      setMatch,
      load: (item, path) => void loader.current?.request(item, path),
      retry: (item, path) => void loader.current?.retry(item, path),
    },
    service,
    normalizeProps,
  )
  const items = rest.items
  // A value at first in a part that has not loaded: its levels load one after the other, and the
  // trigger names it once they are there.
  const valueKey = JSON.stringify(value)
  // biome-ignore lint/correctness/useExhaustiveDependencies: the value by its text, not by its list.
  useEffect(() => {
    if (value && rest.loadChildren && !cascadeItems(items, value, loads))
      void loader.current?.reach(items, value)
  }, [valueKey, items])
  // A search on a server: asked once typing stops, the one before called off.
  const searchItems = useRef(rest.searchItems)
  searchItems.current = rest.searchItems
  useEffect(() => {
    const text = search.trim()
    if (!text || !searchItems.current) {
      setFound(undefined)
      return
    }
    const controller = new AbortController()
    setFound({ status: 'loading' })
    const timer = setTimeout(() => {
      searchItems
        .current?.(text, { signal: controller.signal })
        .then((paths) => {
          if (!controller.signal.aborted)
            setFound({ status: 'ready', paths: Array.isArray(paths) ? paths : [] })
        })
        .catch(() => {
          if (!controller.signal.aborted) setFound({ status: 'error' })
        })
    }, searchDelay)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [search])
  // The item the keys are on, in view in its level; the search takes the focus when it opens.
  const active = cascadeActive({ ...state, highlighted: api.columns.length ? highlighted : null })
  useEffect(() => {
    if (open) revealCascade(active.list, active.item)
  }, [open, active.list, active.item])
  useEffect(() => {
    // Without a scroll: the levels are not in their place yet, and the page would jump to them.
    if (open && rest.searchable)
      document.getElementById(`${id}-search`)?.focus({ preventScroll: true })
  }, [open, rest.searchable, id])
  // What is on its way is called off when the select goes.
  useEffect(() => () => loader.current?.cancel(), [])
  // A form reset brings the path at first back.
  const first = useRef(rest.defaultValue)
  const latest = useRef(api)
  latest.current = api
  useEffect(() => {
    const form = (document.getElementById(triggerId) as HTMLButtonElement | null)?.form
    if (!form) return
    const reset = () => setTimeout(() => latest.current.setValue(first.current ?? null))
    form.addEventListener('reset', reset)
    return () => form.removeEventListener('reset', reset)
  }, [triggerId])
  labelSetters.set(api, setLabelled)
  return madeIn(api, field, options)
}

/** How a label part tells its select that it is there, by the api of the select. */
const labelSetters = new WeakMap<object, (labelled: boolean) => void>()

const CascadeSelectContext = /* @__PURE__ */ createContext<UseCascadeSelectReturn | null>(null)

function useCascadeSelectContext(part: string): UseCascadeSelectReturn {
  const context = useContext(CascadeSelectContext)
  if (!context) throw missingRoot(part, 'CascadeSelectRoot')
  return context
}

const rootKeys: Record<keyof UseCascadeSelectOptions, true> = {
  ...cascadeSelectOptionKeys,
  onValueChange: true,
  onOpenChange: true,
}

export type CascadeSelectRootProps = PartProps<
  'div',
  UseCascadeSelectOptions & GivenApi<UseCascadeSelectReturn>
>

/** Holds the state. Renders a `<div>` around the parts, and the native select of a form. */
export const CascadeSelectRoot: PartComponent<
  'div',
  UseCascadeSelectOptions & GivenApi<UseCascadeSelectReturn>
> = /* @__PURE__ */ definePart<'div', UseCascadeSelectOptions & GivenApi<UseCascadeSelectReturn>>(
  'CascadeSelectRoot',
  (props, ref) => {
    const { api: given, children, ...own } = props
    const [options, rest] = splitProps<UseCascadeSelectOptions>(own, rootKeys)
    const api = useGiven('CascadeSelectRoot', given, useCascadeSelect, options)
    return (
      <CascadeSelectContext.Provider value={api}>
        {renderPart(
          'div',
          rest,
          { ...api.getRootProps() },
          ref,
          <>
            {children as ReactNode}
            {/* A new option for each value: WebKit keeps a select it found empty invalid when the
                value of its option changes in place. */}
            <select {...(api.getHiddenSelectProps() as object)}>
              <option key={api.formValue} value={api.formValue}>
                {api.text}
              </option>
            </select>
          </>,
        )}
      </CascadeSelectContext.Provider>
    )
  },
)

export type CascadeSelectLabelProps = PartProps<'label'>

/** Names the select, and points at its trigger. Leave it out inside a `Field`. */
export const CascadeSelectLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'CascadeSelectLabel',
  (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectLabel')
    const setLabelled = labelSetters.get(api)
    useEffect(() => {
      setLabelled?.(true)
      return () => setLabelled?.(false)
    }, [setLabelled])
    return renderPart('label', props, { ...api.getLabelProps() }, ref)
  },
)

export type CascadeSelectControlProps = PartProps<'div'>

/** Around the trigger and its buttons; the levels stand by it. */
export const CascadeSelectControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CascadeSelectControl',
  (props, ref) =>
    renderPart(
      'div',
      props,
      { ...useCascadeSelectContext('CascadeSelectControl').getControlProps() },
      ref,
    ),
)

export type CascadeSelectTriggerProps = PartProps<'button'>

/** Opens the levels, and names the path chosen. Without children it holds the value text. */
export const CascadeSelectTrigger: PartComponent<'button'> = /* @__PURE__ */ definePart<'button'>(
  'CascadeSelectTrigger',
  (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useCascadeSelectContext('CascadeSelectTrigger').getTriggerProps() },
      ref,
      <CascadeSelectValueText />,
    ),
)

export type CascadeSelectValueTextProps = PartProps<'span'>

/** The labels of the path chosen, or the placeholder. */
export const CascadeSelectValueText: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'CascadeSelectValueText',
  (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectValueText')
    return renderPart(
      'span',
      props,
      { ...api.getValueTextProps() },
      ref,
      api.text || api.placeholder,
    )
  },
)

export type CascadeSelectClearTriggerProps = PartProps<'button'>

/** Empties the choice. Only with `clearable`, while there is one. Empty, the kit draws a cross. */
export const CascadeSelectClearTrigger: PartComponent<'button'> =
  /* @__PURE__ */ definePart<'button'>('CascadeSelectClearTrigger', (props, ref) =>
    renderPart(
      'button',
      props,
      { ...useCascadeSelectContext('CascadeSelectClearTrigger').getClearTriggerProps() },
      ref,
    ),
  )

export type CascadeSelectContentProps = PartProps<'div', PopupContentOptions>

/**
 * The levels. On the page only while open. Without children: the search (with `searchable`),
 * the back button of a narrow screen, and the levels, or the matches of a search.
 */
export const CascadeSelectContent: PartComponent<'div', PopupContentOptions> =
  /* @__PURE__ */ definePart<'div', PopupContentOptions>('CascadeSelectContent', (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectContent')
    return usePopup(api.open, props, ref, api.getPositionerProps, api.getContentProps, () => (
      <>
        {api.searchable && <CascadeSelectSearch />}
        <CascadeSelectBackTrigger />
        {api.searching ? (
          <>
            <CascadeSelectMatchList />
            <CascadeSelectEmpty />
          </>
        ) : (
          <CascadeSelectLevels />
        )}
      </>
    ))
  })

export type CascadeSelectSearchProps = PartProps<'input'>

/** The search field over the levels. Typed in, it shows the matches at every level. */
export const CascadeSelectSearch: PartComponent<'input'> = /* @__PURE__ */ definePart<'input'>(
  'CascadeSelectSearch',
  (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectSearch')
    const { value, onInput, ...own } = api.getSearchProps() as unknown as {
      value: string
      onInput: (event: { currentTarget: { value: string } }) => void
    }
    // React's input is controlled by `onChange`; the engine's handler reads the text the same.
    return renderPart('input', props, { ...own, value, onChange: onInput }, ref)
  },
)

export type CascadeSelectBackTriggerProps = PartProps<'button'>

/** Goes back up a level. Shown by the kit where one level shows at a time. */
export const CascadeSelectBackTrigger: PartComponent<'button'> =
  /* @__PURE__ */ definePart<'button'>('CascadeSelectBackTrigger', (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectBackTrigger')
    return renderPart('button', props, { ...api.getBackTriggerProps() }, ref, api.words.back)
  })

export type CascadeSelectLevelsProps = PartProps<'div'>

/** Around the levels, side by side. Without children, every level open. */
export const CascadeSelectLevels: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CascadeSelectLevels',
  (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectLevels')
    return renderPart(
      'div',
      props,
      { ...api.getLevelsProps() },
      ref,
      api.columns.map((column, index) => (
        <CascadeSelectColumn key={JSON.stringify(column.path)} column={index} />
      )),
    )
  },
)

export interface CascadeSelectColumnOptions {
  /** Which level it is, by its place from the top: `0` for the top. */
  column: number
}

export type CascadeSelectColumnProps = PartProps<'div', CascadeSelectColumnOptions>

/** A level: the items under a branch. Without children, its items, or that they load or failed. */
export const CascadeSelectColumn: PartComponent<'div', CascadeSelectColumnOptions> =
  /* @__PURE__ */ definePart<'div', CascadeSelectColumnOptions>(
    'CascadeSelectColumn',
    ({ column, ...props }, ref) => {
      const api = useCascadeSelectContext('CascadeSelectColumn')
      const level = api.columns[column as number]?.level
      return renderPart(
        'div',
        props,
        { ...api.getColumnProps(column as number) },
        ref,
        level?.status === 'ready' && level.items.length ? (
          level.items.map((item) => (
            <CascadeSelectItem key={String(item.value)} column={column as number} item={item} />
          ))
        ) : (
          <>
            <CascadeSelectColumnStatus column={column as number} />
            <CascadeSelectRetryTrigger column={column as number} />
          </>
        ),
      )
    },
  )

export type CascadeSelectColumnStatusProps = PartProps<'div', CascadeSelectColumnOptions>

/** What a level says while it loads, or when it failed. */
export const CascadeSelectColumnStatus: PartComponent<'div', CascadeSelectColumnOptions> =
  /* @__PURE__ */ definePart<'div', CascadeSelectColumnOptions>(
    'CascadeSelectColumnStatus',
    ({ column, ...props }, ref) => {
      const api = useCascadeSelectContext('CascadeSelectColumnStatus')
      const level = api.columns[column as number]?.level
      const words =
        level?.status === 'error'
          ? api.words.error
          : level?.status === 'ready'
            ? api.words.empty
            : api.words.loading
      return renderPart('div', props, { ...api.getColumnStatusProps(column as number) }, ref, words)
    },
  )

export type CascadeSelectRetryTriggerProps = PartProps<'button', CascadeSelectColumnOptions>

/** Loads a level that failed again. */
export const CascadeSelectRetryTrigger: PartComponent<'button', CascadeSelectColumnOptions> =
  /* @__PURE__ */ definePart<'button', CascadeSelectColumnOptions>(
    'CascadeSelectRetryTrigger',
    ({ column, ...props }, ref) => {
      const api = useCascadeSelectContext('CascadeSelectRetryTrigger')
      return renderPart(
        'button',
        props,
        { ...api.getRetryTriggerProps(column as number) },
        ref,
        api.words.retry,
      )
    },
  )

export type CascadeSelectItemOptions = CascadeItemProps

export type CascadeSelectItemProps = PartProps<'div', CascadeSelectItemOptions>

/** An item of a level. Without children: its label, then a sign that it has more, or is chosen. */
export const CascadeSelectItem: PartComponent<'div', CascadeSelectItemOptions> =
  /* @__PURE__ */ definePart<'div', CascadeSelectItemOptions>(
    'CascadeSelectItem',
    ({ column, item, ...props }, ref) => {
      const api = useCascadeSelectContext('CascadeSelectItem')
      const at = { column, item } as CascadeItemProps
      // Only a branch has the words: a last item's text is its label alone.
      const more = api.getItemMoreProps(at) as { hidden?: boolean }
      return renderPart(
        'div',
        props,
        { ...api.getItemProps(at) },
        ref,
        <>
          {/* The words of a branch in its text: its name reads "Tashkent, more inside". */}
          <span {...(api.getItemTextProps(at) as object)}>
            {at.item.label}
            {!more.hidden && <span {...more}>{api.more}</span>}
          </span>
          <span {...(api.getItemIndicatorProps(at) as object)} />
        </>,
      )
    },
  )

export type CascadeSelectMatchListProps = PartProps<'div'>

/** The matches of a search, each with its path. */
export const CascadeSelectMatchList: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CascadeSelectMatchList',
  (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectMatchList')
    return renderPart(
      'div',
      props,
      { ...api.getMatchListProps() },
      ref,
      api.matches.map((found, index) => (
        <CascadeSelectMatch key={JSON.stringify(found.path)} index={index} />
      )),
    )
  },
)

export interface CascadeSelectMatchOptions {
  /** Which match it is, by its place. */
  index: number
}

export type CascadeSelectMatchProps = PartProps<'div', CascadeSelectMatchOptions>

/** A match of a search: the labels of its path, the text found in a `<mark>`. */
export const CascadeSelectMatch: PartComponent<'div', CascadeSelectMatchOptions> =
  /* @__PURE__ */ definePart<'div', CascadeSelectMatchOptions>(
    'CascadeSelectMatch',
    ({ index, ...props }, ref) => {
      const api = useCascadeSelectContext('CascadeSelectMatch')
      const found = api.matches[index as number]
      return renderPart(
        'div',
        props,
        { ...api.getMatchProps(index as number) },
        ref,
        // In one text: the parts of a match are no items of the row, with space between them.
        found ? (
          <span
            {...(api.getItemTextProps({
              column: -1,
              item: found.items[found.items.length - 1] as CascadeItem,
            }) as object)}
          >
            <MatchText api={api} found={found} />
          </span>
        ) : null,
      )
    },
  )

/** The path of a match, with the text found marked in its last label. */
function MatchText({ api, found }: { api: UseCascadeSelectReturn; found: CascadeMatch }) {
  const label = found.items[found.items.length - 1]?.label ?? ''
  const before = api.format(found.items.slice(0, -1))
  const head = before ? `${before}${api.separator}` : ''
  return (
    <>
      {head}
      {found.to > found.from ? (
        <>
          {label.slice(0, found.from)}
          <mark>{label.slice(found.from, found.to)}</mark>
          {label.slice(found.to)}
        </>
      ) : (
        label
      )}
    </>
  )
}

export type CascadeSelectEmptyProps = PartProps<'div'>

/** What a search says while a server looks, when it failed, or found nothing. */
export const CascadeSelectEmpty: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'CascadeSelectEmpty',
  (props, ref) => {
    const api = useCascadeSelectContext('CascadeSelectEmpty')
    const words =
      api.matchesStatus === 'loading'
        ? api.words.loading
        : api.matchesStatus === 'error'
          ? api.words.error
          : api.words.empty
    return renderPart('div', props, { ...api.getEmptyProps() }, ref, words)
  },
)

export type CascadeSelectProps<Item extends CascadeItem = CascadeItem> = PartProps<
  'div',
  UseCascadeSelectOptions<Item> & GivenApi<UseCascadeSelectReturn<Item>>
> & {
  /** Leave it out inside a `Field`, which has its own. */
  label?: ReactNode
}

/**
 * A whole cascade select in one element. ARIA attributes, `tabIndex`, `autoFocus` and focus
 * handlers go to the trigger, the rest to the element around it.
 *
 * @example
 * ```tsx
 * <CascadeSelect label="Address" items={regions} value={place} onValueChange={setPlace} />
 * ```
 */
export function CascadeSelect<Item extends CascadeItem>({
  label,
  ...root
}: CascadeSelectProps<Item>): ReactNode {
  const [focus, rest] = splitFocusAttrs(root)
  const clearable = (rest as { clearable?: boolean }).clearable
  const trigger = <CascadeSelectTrigger {...focus} />
  return (
    <CascadeSelectRoot {...(rest as unknown as CascadeSelectRootProps)}>
      {isShown(label) && <CascadeSelectLabel>{label}</CascadeSelectLabel>}
      {clearable ? (
        <CascadeSelectControl>
          {trigger}
          <CascadeSelectClearTrigger />
        </CascadeSelectControl>
      ) : (
        <CascadeSelectControl>{trigger}</CascadeSelectControl>
      )}
      <CascadeSelectContent />
    </CascadeSelectRoot>
  )
}
