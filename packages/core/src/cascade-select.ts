/**
 * A choice in a tree, level by level: a region, then its district, then its mahalla. Own code: the
 * engine's cascade select is a beta, with no search and no children loaded when they are needed.
 * Its popup is the engine's popover, as the list of a time input is.
 */

import {
  connect as connectPopoverEngine,
  type Props as PopoverProps,
  type Service as PopoverService,
} from '@zag-js/popover'
import {
  type Attrs,
  type Defined,
  flag,
  type Normalize,
  partsOf,
  plain,
  visuallyHidden,
} from './attrs'
import { type ControlOptions, controlOptionKeys } from './control'
import type { ItemValue } from './items'
import { keepOpenForToasts } from './outside'
import { pointerMoved } from './pointer'
import { type Placement, placed, positionerStyle } from './popup'
import type { Texts } from './texts'

/** An item of the tree: a choice, and the items one level under it. */
export interface CascadeItem<Value extends ItemValue = ItemValue> {
  value: Value
  label: string
  disabled?: boolean | undefined
  /** The items one level down. Without them, and without `branch`, it is a last item. */
  children?: readonly CascadeItem<Value>[] | undefined
  /** Its items come from `loadChildren` when it opens. */
  branch?: boolean | undefined
}

/** What the engine knows of the items that load under a path. */
export type CascadeLoad<Item extends CascadeItem = CascadeItem> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; items: readonly Item[] }

/** The loads, by the key of their path. */
export type CascadeLoads<Item extends CascadeItem = CascadeItem> = ReadonlyMap<
  string,
  CascadeLoad<Item>
>

/** The items one level under a path, or why there are none yet. */
export type CascadeLevel<Item extends CascadeItem = CascadeItem> =
  | { status: 'ready'; items: readonly Item[] }
  | { status: 'loading' | 'error' | 'unloaded' }

/** A level that is open: the path of the item it belongs to (none for the top), and its items. */
export interface CascadeColumn<Item extends CascadeItem = CascadeItem> {
  path: Item['value'][]
  level: CascadeLevel<Item>
}

/** An item a search found: its path, the items along it, and where the text is in its label. */
export interface CascadeMatch<Item extends CascadeItem = CascadeItem> {
  path: Item['value'][]
  items: Item[]
  /** Where the text found starts and ends in the label; equal when it cannot be marked. */
  from: number
  to: number
}

/** The key of a path among the loads: its values as texts, apart. */
export const cascadeKey = (path: readonly ItemValue[]): string => JSON.stringify(path.map(String))

const same = (a: ItemValue, b: ItemValue) => String(a) === String(b)

const loaded = <Item extends CascadeItem>(load: CascadeLoad<Item> | undefined) =>
  load?.status === 'ready' ? load.items : undefined

/** The items one level under an item: its own, or those loaded for its path. */
const under = <Item extends CascadeItem>(
  item: Item,
  path: readonly ItemValue[],
  loads: CascadeLoads<Item>,
): readonly Item[] | undefined =>
  (item.children as readonly Item[] | undefined) ??
  (item.branch ? loaded(loads.get(cascadeKey(path))) : undefined)

/** The items along a path, from the top; `undefined` when a value is not where the path says. */
export function cascadeItems<Item extends CascadeItem>(
  items: readonly Item[],
  path: readonly ItemValue[],
  loads: CascadeLoads<Item>,
): Item[] | undefined {
  const found: Item[] = []
  let level: readonly Item[] | undefined = items
  for (let at = 0; at < path.length; at++) {
    const item: Item | undefined = level?.find((each) => same(each.value, path[at] as ItemValue))
    if (!item) return undefined
    found.push(item)
    level = under(item, path.slice(0, at + 1), loads)
  }
  return found
}

/**
 * Whether an item is a last one: it has no items under it, or its items loaded and there are
 * none. A branch whose items have not loaded is not.
 */
export function cascadeLast<Item extends CascadeItem>(
  item: Item,
  path: readonly ItemValue[],
  loads: CascadeLoads<Item>,
): boolean {
  if (item.children) return item.children.length === 0
  if (!item.branch) return true
  return loaded(loads.get(cascadeKey(path)))?.length === 0
}

/** The items one level under a path; `undefined` for a last item, or no such path. */
export function cascadeLevel<Item extends CascadeItem>(
  items: readonly Item[],
  path: readonly ItemValue[],
  loads: CascadeLoads<Item>,
): CascadeLevel<Item> | undefined {
  if (!path.length) return { status: 'ready', items }
  const item = cascadeItems(items, path, loads)?.[path.length - 1]
  if (!item) return undefined
  if (item.children) return { status: 'ready', items: item.children as readonly Item[] }
  if (!item.branch) return undefined
  return loads.get(cascadeKey(path)) ?? { status: 'unloaded' }
}

/** Whether a path can be the value: every item on it is there and enabled, and the last is one. */
export function cascadeSelectable<Item extends CascadeItem>(
  items: readonly Item[],
  path: readonly ItemValue[],
  loads: CascadeLoads<Item>,
  anyLevel = false,
): boolean {
  if (!path.length) return false
  const along = cascadeItems(items, path, loads)
  if (!along || along.some((item) => item.disabled)) return false
  return anyLevel || cascadeLast(along[along.length - 1] as Item, path, loads)
}

/** The levels open along a trail of branches: the top, then the items of each branch on it. */
export function cascadeColumns<Item extends CascadeItem>(
  items: readonly Item[],
  trail: readonly ItemValue[],
  loads: CascadeLoads<Item>,
): CascadeColumn<Item>[] {
  const columns: CascadeColumn<Item>[] = [{ path: [], level: { status: 'ready', items } }]
  for (let at = 1; at <= trail.length; at++) {
    const path = trail.slice(0, at) as Item['value'][]
    const level = cascadeLevel(items, path, loads)
    if (!level) break
    columns.push({ path, level })
  }
  return columns
}

/** A text as a search compares it: no case, and one shape of the Uzbek apostrophe (ʻ ' ‘ ’ `). */
export const foldText = (text: string): string =>
  text
    .normalize('NFC')
    .toLowerCase()
    .replace(/[ʻʼ'‘’`]/g, "'")

/**
 * The items whose label has the text, with their paths: those that can be the value, in the order
 * of the tree, among the items the engine knows (the app's, and those loaded).
 */
export function cascadeSearch<Item extends CascadeItem>(
  items: readonly Item[],
  loads: CascadeLoads<Item>,
  text: string,
  anyLevel = false,
  limit = 50,
): CascadeMatch<Item>[] {
  const needle = foldText(text.trim())
  const found: CascadeMatch<Item>[] = []
  if (!needle) return found
  const walk = (level: readonly Item[], path: Item['value'][], along: Item[]) => {
    for (const item of level) {
      if (found.length >= limit) return
      if (item.disabled) continue
      const at = [...path, item.value]
      const chain = [...along, item]
      const folded = foldText(item.label)
      const index = folded.indexOf(needle)
      if (index >= 0 && (anyLevel || cascadeLast(item, at, loads))) {
        // A label that folds to another length cannot be marked where the text is.
        const marked = folded.length === item.label.length
        found.push({
          path: at,
          items: chain,
          from: marked ? index : 0,
          to: marked ? index + needle.length : 0,
        })
      }
      const next = under(item, at, loads)
      if (next) walk(next, at, chain)
    }
  }
  walk(items, [], [])
  return found
}

/** Where the keys go when a level opens: the value's item in it, else the first enabled one. */
export function cascadeFirst<Item extends CascadeItem>(
  level: CascadeLevel<Item>,
  near?: ItemValue | null,
): Item['value'] | null {
  if (level.status !== 'ready') return null
  const enabled = level.items.filter((item) => !item.disabled)
  const kept = near == null ? undefined : enabled.find((item) => same(item.value, near))
  return (kept ?? enabled[0])?.value ?? null
}

/**
 * Loads the items of branches when they open: one at a time, as the user moves on; one that is
 * left is called off, and an answer that comes late is not taken. A level that failed loads again
 * on `retry`. `onChange` gets every new state of the loads.
 */
export interface CascadeLoader<Item extends CascadeItem = CascadeItem> {
  readonly loads: CascadeLoads<Item>
  /** Loads the items of the branch at a path, unless they are there or on their way. */
  request(item: Item, path: readonly ItemValue[]): Promise<void>
  /** Loads it again, after an error. */
  retry(item: Item, path: readonly ItemValue[]): Promise<void>
  /** Loads the levels of a path one after the other, as far as they go: for a value at first. */
  reach(items: readonly Item[], path: readonly ItemValue[]): Promise<void>
  /** Calls off what is on its way. */
  cancel(): void
}

export function createCascadeLoader<Item extends CascadeItem>(
  load: ((item: Item, context: { signal: AbortSignal }) => Promise<readonly Item[]>) | undefined,
  onChange: (loads: CascadeLoads<Item>) => void,
): CascadeLoader<Item> {
  let loads: CascadeLoads<Item> = new Map()
  // The level the user opened last: one at a time, the one left is called off.
  let current: { key: string; controller: AbortController } | undefined
  // The levels of a value at first: they go on whatever the user opens meanwhile.
  const reaching = new Set<AbortController>()
  const set = (key: string, entry: CascadeLoad<Item> | undefined) => {
    const next = new Map(loads)
    if (entry) next.set(key, entry)
    else next.delete(key)
    loads = next
    onChange(loads)
  }
  const fetchLevel = async (item: Item, path: readonly ItemValue[], own: boolean) => {
    if (!load || item.children || !item.branch) return
    const key = cascadeKey(path)
    if (own && current && current.key !== key) {
      // The one left is not loading any more: opened again, it asks again.
      current.controller.abort()
      if (loads.get(current.key)?.status === 'loading') set(current.key, undefined)
    }
    const controller = new AbortController()
    if (own) current = { key, controller }
    else reaching.add(controller)
    set(key, { status: 'loading' })
    try {
      const found = await load(item, { signal: controller.signal })
      if (controller.signal.aborted) return
      set(key, { status: 'ready', items: Array.isArray(found) ? found : [] })
    } catch {
      if (controller.signal.aborted) return
      set(key, { status: 'error' })
    } finally {
      if (current?.controller === controller) current = undefined
      reaching.delete(controller)
    }
  }
  return {
    get loads() {
      return loads
    },
    // A level that failed waits for `retry`, and one on its way is not asked for twice.
    request: async (item, path) => {
      if (!loads.has(cascadeKey(path))) await fetchLevel(item, path, true)
    },
    retry: (item, path) => fetchLevel(item, path, true),
    reach: async (items, path) => {
      for (let at = 1; at < path.length; at++) {
        const prefix = path.slice(0, at)
        const item = cascadeItems(items, prefix, loads)?.[at - 1]
        if (!item) return
        if (item.branch && !item.children && !loads.has(cascadeKey(prefix)))
          await fetchLevel(item, prefix, false)
        if (loads.get(cascadeKey(prefix))?.status !== 'ready' && item.branch && !item.children)
          return
      }
    },
    cancel: () => {
      const stopped = [...reaching]
      if (current) stopped.push(current.controller)
      for (const controller of stopped) controller.abort()
      reaching.clear()
      current = undefined
      // What was on its way is not loading any more: asked for again, it loads.
      for (const [key, entry] of loads) if (entry.status === 'loading') set(key, undefined)
    },
  }
}

export interface CascadeSelectOptions<Item extends CascadeItem = CascadeItem>
  extends ControlOptions {
  /** The items of the top level, with the items under them. */
  items: readonly Item[]
  /** The path chosen, from the top: `['tashkent', 'chilanzar']`; `null` for none. */
  value?: readonly Item['value'][] | null | undefined
  /** The path at first, when `value` is not set. A form reset returns to it. */
  defaultValue?: readonly Item['value'][] | null | undefined
  /** Any item can be chosen, not only a last one. */
  anyLevel?: boolean | undefined
  /** Between the labels of the path, in the trigger and in a search's matches. Default ` / `. */
  separator?: string | undefined
  /** Shown while nothing is chosen. Default: the provider's texts, else `Choose`. */
  placeholder?: string | undefined
  /** A search field over the levels, which finds items at every level with their paths. */
  searchable?: boolean | undefined
  /** The items of a `branch` item, when it opens. */
  loadChildren?:
    | ((item: Item, context: { signal: AbortSignal }) => Promise<readonly Item[]>)
    | undefined
  /** Matches from a server instead: the paths of items, from the top, for a typed text. */
  searchItems?:
    | ((text: string, context: { signal: AbortSignal }) => Promise<readonly (readonly Item[])[]>)
    | undefined
  /** Whether the levels are open. Set it together with `onOpenChange` to control it. */
  open?: boolean | undefined
  /** Open at first, when `open` is not set. */
  defaultOpen?: boolean | undefined
  /** Where the levels stand. Default `bottom-start`. */
  placement?: Placement | undefined
  /** Space between the trigger and the levels, in pixels. Default 8. */
  offset?: number | undefined
  /** A button that empties the choice, while there is one. */
  clearable?: boolean | undefined
}

export const cascadeSelectOptionKeys: Record<keyof CascadeSelectOptions, true> = {
  ...controlOptionKeys,
  items: true,
  value: true,
  defaultValue: true,
  anyLevel: true,
  separator: true,
  placeholder: true,
  searchable: true,
  loadChildren: true,
  searchItems: true,
  open: true,
  defaultOpen: true,
  placement: true,
  offset: true,
  clearable: true,
}

/** What a server search gave, as the adapter keeps it. */
export type CascadeFound<Item extends CascadeItem = CascadeItem> =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; paths: readonly (readonly Item[])[] }

/** What a cascade select shows, as the adapter keeps it. */
export interface CascadeSelectState<Item extends CascadeItem = CascadeItem> {
  /** A name for the ids of the parts. */
  id: string
  /** The id that the trigger has on the page: the field's, so its label names it. */
  triggerId: string
  value: Item['value'][] | null
  open: boolean
  /** The branches whose levels are open, from the top. */
  trail: Item['value'][]
  /** The value of the item the keys are on, in the last level open. */
  highlighted: Item['value'] | null
  /** The text of the search. */
  search: string
  /** The match the keys are on, by its place. */
  match: number
  loads: CascadeLoads<Item>
  /** The matches of `searchItems` for the text; none while the search is local. */
  found?: CascadeFound<Item> | undefined
  /** The items of the value as it was last chosen: they name a path that is not in the tree, from a server's search. */
  chosen?: Item[] | undefined
  options: CascadeSelectOptions<Item>
  texts: Texts
  /** The id of the label that names it: the field's, or its own. */
  labelId?: string | undefined
  /** Ids of the field's description and error, for `aria-describedby`. */
  describedBy?: string | undefined
}

/** How the adapter changes what it keeps, and loads. */
export interface CascadeSelectActions<Item extends CascadeItem = CascadeItem> {
  setValue(value: Item['value'][] | null, items: Item[]): void
  setOpen(open: boolean): void
  /** The levels open and the item the keys are on, together. */
  setTrail(trail: Item['value'][], highlighted: Item['value'] | null): void
  setHighlighted(value: Item['value'] | null): void
  setSearch(text: string): void
  setMatch(index: number): void
  /** Loads the items of a branch that opens, unless they are there or on their way. */
  load(item: Item, path: Item['value'][]): void
  /** Loads them again, after an error. */
  retry(item: Item, path: Item['value'][]): void
}

/** What an item part needs: the level it is in, by its place among the levels, and the item. */
export interface CascadeItemProps<Item extends CascadeItem = CascadeItem> {
  /** The level it is in, by its place from the top: `0` for the top. */
  column: number
  /** The item it stands for. */
  item: Item
}

export interface CascadeSelectApi<Item extends CascadeItem = CascadeItem, Props = Attrs> {
  /** The path chosen, from the top; `null` for none. */
  value: Item['value'][] | null
  /** The items along it. */
  items: Item[]
  /** Its labels, with the separator between them; empty for none. */
  text: string
  /** What the form gets: the last value of the path, as a text; empty for none. */
  formValue: string
  /** Whether the levels are open. */
  open: boolean
  /** The levels open, from the top. */
  columns: CascadeColumn<Item>[]
  /** Whether a search text is typed: the matches show instead of the levels. */
  searching: boolean
  /** The matches of the search. */
  matches: CascadeMatch<Item>[]
  /** Whether the matches of `searchItems` are on their way, or failed. */
  matchesStatus: 'ready' | 'loading' | 'error'
  /** What a branch says after its label, for screen readers: `, more inside`. */
  more: string
  /** Whether a search field shows over the levels. */
  searchable: boolean
  /** Between the labels of a path. */
  separator: string
  /** What the trigger shows while nothing is chosen. */
  placeholder: string
  /** The words of its parts, in the language of the texts. */
  words: Texts['cascadeSelect']
  /** Sets the path, `null` for none: one that cannot be chosen is not taken. */
  setValue(value: readonly Item['value'][] | null): void
  /** Empties the choice. */
  clear(): void
  /** Opens the levels where the value is, or closes them. */
  setOpen(open: boolean): void
  /** Moves the focus to the trigger. */
  focus(): void
  /** The labels of a path, with the separator between them. */
  format(items: readonly Item[]): string
  getRootProps(): Props
  getLabelProps(): Props
  getControlProps(): Props
  getTriggerProps(): Props
  getValueTextProps(): Props
  getClearTriggerProps(): Props
  getPositionerProps(): Props
  getContentProps(): Props
  getSearchProps(): Props
  getBackTriggerProps(): Props
  /** Around the levels, which stand side by side in it. */
  getLevelsProps(): Props
  getColumnProps(column: number): Props
  /** What a level that is not ready says: it loads, or failed. */
  getColumnStatusProps(column: number): Props
  getRetryTriggerProps(column: number): Props
  getItemProps(props: CascadeItemProps<Item>): Props
  getItemTextProps(props: CascadeItemProps<Item>): Props
  getItemIndicatorProps(props: CascadeItemProps<Item>): Props
  /** The words a branch says after its label, for screen readers: `api.more`. */
  getItemMoreProps(props: CascadeItemProps<Item>): Props
  /** The list of a search's matches. */
  getMatchListProps(): Props
  getMatchProps(index: number): Props
  /** What a search says when it finds nothing, or while it looks. */
  getEmptyProps(): Props
  /** The native select that sends the last value of the path with a form, and asks for one. */
  getHiddenSelectProps(): Props
}

/** Engine props of the popup: it stands by the trigger, and the focus stays where it is. */
export function cascadeMachineProps(
  id: string,
  triggerId: string,
  options: Pick<CascadeSelectOptions, 'placement' | 'offset'>,
  open: boolean,
  onOpenChange: (open: boolean) => void,
  root: () => Element | null,
): Defined<PopoverProps> {
  return {
    id: `${id}-popup`,
    ids: { content: `${id}-content`, trigger: triggerId },
    open,
    modal: false,
    autoFocus: false,
    portalled: true,
    positioning: { placement: options.placement ?? 'bottom-start', gutter: options.offset ?? 8 },
    onOpenChange: (details) => onOpenChange(details.open),
    // The trigger belongs to the levels: a press there opens or closes them, as it says.
    onInteractOutside: (event) => {
      const target = event.detail.originalEvent.target as Node | null
      if (target && root()?.contains(target)) event.preventDefault()
      keepOpenForToasts(event)
    },
    // The engine takes `undefined` as "not set"; its types do not say so.
  } as Defined<PopoverProps>
}

const columnId = (id: string, column: number) => `${id}-level-${column}`
/** What was typed on a trigger for the typeahead, and when: kept between renders, by the trigger. */
const typeaheads = new WeakMap<object, { text: string; at: number }>()
/** Letters typed closer than this apart make one text. */
const typeaheadPause = 700

/** Whether the items of a server's match can be the value: all enabled, and the last a last one. */
const usableMatch = (path: readonly CascadeItem[], anyLevel: boolean) => {
  const end = path[path.length - 1]
  return (
    !!end &&
    !path.some((item) => item.disabled) &&
    (anyLevel || (!end.branch && !end.children?.length))
  )
}
const optionId = (id: string, column: number, index: number) => `${id}-${column}-${index}`
const matchId = (id: string, index: number) => `${id}-match-${index}`

/** Shows an item in its level, scrolling the level only: the page stays where it is. */
export function revealCascade(listId: string, itemId: string | undefined, frames = 10): void {
  if (!itemId || typeof document === 'undefined') return
  const item = document.getElementById(itemId)
  const list = document.getElementById(listId)
  if (!item || !list) return
  const content = list.closest('[data-scope="popover"][data-part="content"]') as HTMLElement | null
  if (content && !placed(content) && frames > 0) {
    requestAnimationFrame(() => revealCascade(listId, itemId, frames - 1))
    return
  }
  const top = item.offsetTop - (item.offsetParent === list ? 0 : list.offsetTop + list.clientTop)
  const bottom = top + item.offsetHeight
  if (top < list.scrollTop) list.scrollTop = top
  else if (bottom > list.scrollTop + list.clientHeight) list.scrollTop = bottom - list.clientHeight
}

/** The id of the item the keys are on, for `aria-activedescendant`, and its list's. */
export function cascadeActive<Item extends CascadeItem>(
  state: CascadeSelectState<Item>,
): { list: string; item: string | undefined } {
  const id = state.id
  if (state.options.searchable && state.search.trim())
    return { list: `${id}-matches`, item: matchId(id, state.match) }
  const columns = cascadeColumns(state.options.items, state.trail, state.loads)
  const last = columns.length - 1
  const level = columns[last]?.level
  const index =
    level?.status === 'ready' && state.highlighted != null
      ? level.items.findIndex((item) => same(item.value, state.highlighted as ItemValue))
      : -1
  return { list: columnId(id, last), item: index >= 0 ? optionId(id, last, index) : undefined }
}

export function connectCascadeSelect<Item extends CascadeItem = CascadeItem, Props = Attrs>(
  state: CascadeSelectState<Item>,
  actions: CascadeSelectActions<Item>,
  popover: PopoverService | undefined,
  normalize: Normalize,
): CascadeSelectApi<Item, Props> {
  const part = partsOf<Props>('cascade-select', normalize)
  const { options, texts, id } = state
  const words = texts.cascadeSelect
  const items = Array.isArray(options.items) ? options.items : []
  const separator = options.separator ?? ' / '
  const anyLevel = !!options.anyLevel
  const locked = !!options.disabled || !!options.readOnly
  const pop = popover ? connectPopoverEngine(popover, plain) : undefined
  const value = state.value
  /** The items chosen last, while they are the value's: for a path a server's search gave. */
  const kept =
    value &&
    state.chosen?.length === value.length &&
    state.chosen.every((item, at) => same(item.value, value[at] as ItemValue))
      ? state.chosen
      : undefined
  // The value counts while it is a path that can be chosen: the tree's, or a server's match.
  // Another one, from the app, is shown and sent as none.
  const valid =
    !!value &&
    (cascadeSelectable(items, value, state.loads, anyLevel) ||
      (!!kept && usableMatch(kept, anyLevel)))
  const along = valid && value ? (cascadeItems(items, value, state.loads) ?? kept ?? []) : []
  const format = (path: readonly Item[]) => path.map((item) => item.label).join(separator)
  const columns = cascadeColumns(items, state.trail, state.loads)
  const last = columns.length - 1
  const lastLevel = columns[last]?.level ?? { status: 'unloaded' as const }
  // The branches whose levels are open: a trail the items no longer have ends where they do.
  const trail = columns[last]?.path ?? []
  const searching = !!options.searchable && !!state.search.trim()
  const matches: CascadeMatch<Item>[] = !searching
    ? []
    : options.searchItems
      ? state.found?.status === 'ready'
        ? state.found.paths
            .map((path) => [...path])
            .filter((path) => usableMatch(path, anyLevel))
            .map((path) => ({ path: path.map((item) => item.value), items: path, from: 0, to: 0 }))
        : []
      : cascadeSearch(items, state.loads, state.search, anyLevel)
  const matchesStatus =
    !searching || !options.searchItems ? 'ready' : (state.found?.status ?? 'loading')
  // The match the keys are on, while there is one.
  const match = Math.min(state.match, matches.length - 1)
  const shown = state.open && !locked
  // The item the keys are on: the one kept, while it is in the last level open, else the first.
  const highlighted =
    lastLevel.status === 'ready' &&
    state.highlighted != null &&
    lastLevel.items.some(
      (item) => !item.disabled && same(item.value, state.highlighted as ItemValue),
    )
      ? state.highlighted
      : cascadeFirst(lastLevel)
  const trigger = () =>
    typeof document === 'undefined' ? null : document.getElementById(state.triggerId)
  const searchField = () =>
    typeof document === 'undefined'
      ? null
      : (document.getElementById(`${id}-search`) as HTMLInputElement | null)

  /** Takes a path of the tree, or the items of a server's match, which the tree may not have. */
  const take = (path: Item['value'][], close: boolean, given?: Item[]) => {
    const found = given ?? cascadeItems(items, path, state.loads)
    const usable = given
      ? usableMatch(given, anyLevel)
      : cascadeSelectable(items, path, state.loads, anyLevel)
    if (!found || !usable) return
    actions.setValue(path, found)
    if (close) {
      actions.setOpen(false)
      actions.setSearch('')
      trigger()?.focus()
    }
  }
  /** Opens the level of a branch, loading its items if they are not there. */
  const openBranch = (path: Item['value'][]) => {
    const item = cascadeItems(items, path, state.loads)?.[path.length - 1]
    if (!item || item.disabled || cascadeLast(item, path, state.loads)) return false
    const level = cascadeLevel(items, path, state.loads)
    if (level?.status === 'unloaded') actions.load(item, path)
    actions.setTrail(path, level ? cascadeFirst(level) : null)
    return true
  }
  /** The item the keys are on, chosen: a last one closes; a branch opens, and with `anyLevel` is taken. */
  const choose = (path: Item['value'][]) => {
    const item = cascadeItems(items, path, state.loads)?.[path.length - 1]
    if (!item || item.disabled) return
    if (cascadeLast(item, path, state.loads)) {
      take(path, true)
      return
    }
    if (anyLevel) take(path, false)
    openBranch(path)
  }
  const back = () => {
    if (!trail.length) return false
    actions.setTrail(trail.slice(0, -1), trail[trail.length - 1] ?? null)
    return true
  }
  const move = (delta: number | 'first' | 'last') => {
    if (lastLevel.status !== 'ready') return
    const enabled = lastLevel.items.filter((item) => !item.disabled)
    if (!enabled.length) return
    const at = enabled.findIndex((item) => highlighted != null && same(item.value, highlighted))
    const next =
      delta === 'first'
        ? 0
        : delta === 'last'
          ? enabled.length - 1
          : at < 0
            ? 0
            : Math.min(Math.max(at + delta, 0), enabled.length - 1)
    actions.setHighlighted(enabled[next]?.value ?? null)
  }
  const moveMatch = (delta: number | 'first' | 'last') => {
    if (!matches.length) return
    const next =
      delta === 'first'
        ? 0
        : delta === 'last'
          ? matches.length - 1
          : Math.min(Math.max(match + delta, 0), matches.length - 1)
    actions.setMatch(next)
  }
  /** Opens the levels where the value is, with the keys on its last item. */
  const open = () => {
    if (locked) return
    const value = state.value ?? []
    const trail = value.slice(0, -1)
    const level = cascadeLevel(items, trail, state.loads)
    actions.setTrail(
      trail,
      value.length ? (value[value.length - 1] ?? null) : level ? cascadeFirst(level) : null,
    )
    actions.setSearch('')
    actions.setOpen(true)
  }
  /** A letter typed on the trigger: the next item of the level whose label starts with what is typed. */
  const typeahead = (key: string, on: object) => {
    if (lastLevel.status !== 'ready') return
    const now = Date.now()
    const before = typeaheads.get(on)
    const typed = before && now - before.at <= typeaheadPause ? before.text + key : key
    typeaheads.set(on, { text: typed, at: now })
    const needle = foldText(typed)
    const enabled = lastLevel.items.filter((item) => !item.disabled)
    const at = enabled.findIndex((item) => highlighted != null && same(item.value, highlighted))
    const order = [...enabled.slice(at + 1), ...enabled.slice(0, at + 1)]
    const found =
      (typed.length > 1 ? enabled : order).find((item) =>
        foldText(item.label).startsWith(needle),
      ) ?? order.find((item) => foldText(item.label).startsWith(foldText(key)))
    if (found) actions.setHighlighted(found.value)
  }
  const rtl = options.dir === 'rtl'
  const onKeyDown = (event: {
    key: string
    altKey?: boolean
    ctrlKey?: boolean
    metaKey?: boolean
    defaultPrevented?: boolean
    currentTarget: { value?: string } & EventTarget
    nativeEvent?: { isComposing?: boolean }
    isComposing?: boolean
    preventDefault(): void
  }) => {
    if (event.defaultPrevented || (event.nativeEvent ?? event).isComposing || locked) return
    const inSearch = event.currentTarget === searchField()
    if (!shown) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(event.key) && !inSearch) {
        event.preventDefault()
        open()
      }
      return
    }
    if (searching) {
      const keys: Record<string, () => void> = {
        ArrowDown: () => moveMatch(1),
        ArrowUp: () => moveMatch(-1),
        Enter: () => {
          const found = matches[match]
          // A server's match is taken with its own items: the tree may not have them.
          if (found) take(found.path, true, options.searchItems ? found.items : undefined)
        },
      }
      const run = keys[event.key]
      if (run) {
        event.preventDefault()
        run()
      }
      return
    }
    const forward = rtl ? 'ArrowLeft' : 'ArrowRight'
    const backward = rtl ? 'ArrowRight' : 'ArrowLeft'
    const path = highlighted == null ? undefined : [...trail, highlighted]
    const keys: Record<string, () => void> = {
      ArrowDown: () => move(1),
      ArrowUp: () => move(-1),
      Home: () => move('first'),
      End: () => move('last'),
      [forward]: () => {
        if (path) openBranch(path)
      },
      [backward]: () => {
        back()
      },
      Enter: () => {
        if (path) choose(path)
      },
    }
    // In the search field Space types, and Home and End move the caret.
    if (!inSearch) keys[' '] = keys.Enter as () => void
    else {
      delete keys.Home
      delete keys.End
    }
    // A space in the middle of a typed label types on: "Yangi Hayot".
    const typing = typeaheads.get(event.currentTarget)
    const typingOn = !!typing && Date.now() - typing.at <= typeaheadPause
    const run = event.key === ' ' && typingOn ? undefined : keys[event.key]
    if (run) {
      event.preventDefault()
      run()
      return
    }
    if (
      !inSearch &&
      event.key.length === 1 &&
      (event.key !== ' ' || typingOn) &&
      !event.ctrlKey &&
      !event.metaKey &&
      !event.altKey
    ) {
      event.preventDefault()
      typeahead(event.key, event.currentTarget)
    }
  }
  const active = cascadeActive({ ...state, trail, highlighted })
  // In a search, the match the keys are on, while there is one.
  const activeItem = searching ? (match >= 0 ? matchId(id, match) : undefined) : active.item
  const itemAt = ({ column, item }: CascadeItemProps<Item>) => {
    const owner = columns[column]
    const level = owner?.level
    const index =
      level?.status === 'ready' ? level.items.findIndex((each) => same(each.value, item.value)) : -1
    const path = [...(owner?.path ?? []), item.value]
    return { owner, index, path }
  }
  const chosen = (path: readonly ItemValue[]) =>
    !!state.value &&
    path.length <= state.value.length &&
    path.every((value, at) => same(value, state.value?.[at] as ItemValue))
  /** What a level is: ready, loading, failed, not asked for yet, or loaded with nothing in it. */
  const status = (column: number) => {
    const level = columns[column]?.level
    if (!level) return 'ready'
    return level.status === 'ready' && !level.items.length ? 'empty' : level.status
  }
  const invalid = !!options.invalid

  return {
    value,
    items: along,
    text: format(along),
    // A value that is no path the select knows sends nothing, and leaves `required` asking.
    formValue:
      value?.length && along.length === value.length ? String(value[value.length - 1]) : '',
    open: shown,
    columns,
    searching,
    matches,
    matchesStatus,
    more: `, ${words.more}`,
    searchable: !!options.searchable,
    separator,
    placeholder: options.placeholder ?? words.placeholder,
    words,
    format,
    setValue: (next) => {
      if (next === null) {
        actions.setValue(null, [])
        return
      }
      const path = [...next]
      const found = cascadeItems(items, path, state.loads)
      if (found && cascadeSelectable(items, path, state.loads, anyLevel))
        actions.setValue(path, found)
    },
    clear: () => actions.setValue(null, []),
    setOpen: (next) => (next ? open() : actions.setOpen(false)),
    focus: () => trigger()?.focus(),
    getRootProps: () =>
      part('root', {
        id: `${id}-root`,
        dir: options.dir,
        'data-disabled': flag(options.disabled),
        'data-readonly': flag(options.readOnly),
        'data-invalid': flag(invalid),
        'data-state': shown ? 'open' : 'closed',
      }),
    getLabelProps: () =>
      part('label', {
        id: state.labelId ?? `${id}-label`,
        htmlFor: state.triggerId,
        'data-disabled': flag(options.disabled),
        'data-invalid': flag(invalid),
      }),
    getControlProps: () =>
      part('control', pop ? (pop.getAnchorProps() as Attrs) : {}, {
        'data-disabled': flag(options.disabled),
        'data-invalid': flag(invalid),
        'data-state': shown ? 'open' : 'closed',
      }),
    getTriggerProps: () =>
      part('trigger', {
        id: state.triggerId,
        type: 'button',
        role: 'combobox',
        'aria-haspopup': 'listbox',
        'aria-expanded': shown,
        'aria-controls': shown ? active.list : undefined,
        'aria-activedescendant': shown && !options.searchable ? activeItem : undefined,
        'aria-labelledby': state.labelId,
        'aria-describedby': state.describedBy,
        'aria-invalid': invalid || undefined,
        'aria-required': options.required || undefined,
        'aria-readonly': options.readOnly || undefined,
        disabled: options.disabled || undefined,
        dir: options.dir,
        'data-placeholder-shown': flag(!along.length),
        'data-state': shown ? 'open' : 'closed',
        'data-invalid': flag(invalid),
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (event.defaultPrevented || locked) return
          if (shown) actions.setOpen(false)
          else open()
        },
        onKeyDown,
      }),
    getValueTextProps: () =>
      part('value-text', {
        'data-placeholder-shown': flag(!along.length),
      }),
    getClearTriggerProps: () =>
      part('clear-trigger', {
        type: 'button',
        'aria-label': words.clear,
        hidden: !options.clearable || locked || !along.length || undefined,
        onPointerDown: (event: { button: number; preventDefault(): void }) => {
          if (event.button === 0) event.preventDefault()
        },
        onClick: (event: { defaultPrevented?: boolean }) => {
          if (event.defaultPrevented || locked) return
          actions.setValue(null, [])
          trigger()?.focus()
        },
      }),
    getPositionerProps: () => {
      const attrs = (pop?.getPositionerProps() ?? {}) as Attrs
      return part('positioner', attrs, positionerStyle(attrs))
    },
    getContentProps: () =>
      part('content', (pop?.getContentProps() ?? {}) as Attrs, {
        // The levels and the search are named each; the popup is a group of them.
        role: 'group',
        'aria-labelledby': state.labelId,
        tabIndex: -1,
        'data-searching': flag(searching),
      }),
    getSearchProps: () =>
      part('search', {
        id: `${id}-search`,
        type: 'search',
        role: 'combobox',
        'aria-label': words.search,
        'aria-autocomplete': 'list',
        'aria-expanded': shown,
        'aria-controls': active.list,
        'aria-activedescendant': shown ? activeItem : undefined,
        autoComplete: 'off',
        spellCheck: false,
        placeholder: words.search,
        dir: options.dir,
        value: state.search,
        onInput: (event: { currentTarget: { value: string } }) => {
          actions.setSearch(event.currentTarget.value)
          actions.setMatch(0)
        },
        onKeyDown,
      }),
    getBackTriggerProps: () =>
      part('back-trigger', {
        type: 'button',
        hidden: !trail.length || searching || undefined,
        // With the pointer the focus stays where the keys are.
        onPointerDown: (event: { button: number; preventDefault(): void }) => {
          if (event.button === 0) event.preventDefault()
        },
        onClick: () => back(),
      }),
    getLevelsProps: () =>
      part('levels', {
        hidden: searching || undefined,
        'data-levels': columns.length,
      }),
    getColumnProps: (column) => {
      const owner = columns[column]
      const parent = owner?.path.length
        ? cascadeItems(items, owner.path, state.loads)?.[owner.path.length - 1]
        : undefined
      const level = owner?.level.status
      // A list of options while it has some; a level that loads, failed, or is empty is a group
      // that says so.
      const listed = owner?.level.status === 'ready' && owner.level.items.length > 0
      return part('column', {
        id: columnId(id, column),
        role: listed ? 'listbox' : 'group',
        'aria-labelledby': parent ? undefined : state.labelId,
        'aria-label': parent?.label,
        'aria-busy': level === 'loading' || undefined,
        'data-depth': column,
        // The last level, where the keys are: alone on a narrow screen.
        'data-active': flag(column === last),
        'data-state': level,
      })
    },
    getColumnStatusProps: (column) =>
      part('column-status', {
        role: status(column) === 'error' ? 'alert' : 'status',
        hidden: !['loading', 'error', 'empty'].includes(status(column)) || undefined,
        'data-state': status(column),
      }),
    getRetryTriggerProps: (column) => {
      const owner = columns[column]
      return part('retry-trigger', {
        type: 'button',
        hidden: status(column) !== 'error' || undefined,
        onPointerDown: (event: { button: number; preventDefault(): void }) => {
          if (event.button === 0) event.preventDefault()
        },
        onClick: () => {
          if (!owner) return
          const item = cascadeItems(items, owner.path, state.loads)?.[owner.path.length - 1]
          if (item) actions.retry(item, owner.path)
        },
      })
    },
    getItemProps: (props) => {
      const { owner, index, path } = itemAt(props)
      const { column, item } = props
      const isLast = cascadeLast(item, path, state.loads)
      const onTrail =
        column < last && owner !== undefined && same(trail[column] as ItemValue, item.value)
      const isHighlighted = column === last && highlighted != null && same(item.value, highlighted)
      return part('item', {
        id: index >= 0 ? optionId(id, column, index) : undefined,
        role: 'option',
        'aria-selected': chosen(path),
        'aria-disabled': item.disabled || undefined,
        'data-value': String(item.value),
        'data-depth': column,
        'data-state': chosen(path) ? 'checked' : 'unchecked',
        'data-highlighted': flag(isHighlighted),
        'data-open': flag(onTrail),
        'data-has-children': flag(!isLast),
        'data-disabled': flag(item.disabled),
        // The focus stays on the trigger, or in the search.
        onPointerDown: (event: { preventDefault(): void }) => event.preventDefault(),
        // Only a pointer that moves takes the highlight: not a level scrolling under one at rest.
        onPointerMove: (event: {
          pointerType?: string
          movementX?: number
          movementY?: number
        }) => {
          if (!pointerMoved(event)) return
          if (column === last && !item.disabled && !isHighlighted)
            actions.setHighlighted(item.value)
        },
        onClick: () => {
          if (item.disabled) return
          if (!isLast) {
            // A branch of an earlier level opens in place of what was open after it.
            if (anyLevel) take(path, false)
            openBranch(path)
            return
          }
          take(path, true)
        },
      })
    },
    getItemTextProps: () => part('item-text', {}),
    getItemIndicatorProps: (props) => {
      const { path } = itemAt(props)
      return part('item-indicator', {
        'aria-hidden': true,
        'data-has-children': flag(!cascadeLast(props.item, path, state.loads)),
        'data-state': chosen(path) ? 'checked' : 'unchecked',
      })
    },
    getItemMoreProps: (props) => {
      const { path } = itemAt(props)
      // A branch says it has more, after its label: "Tashkent, more inside".
      return part('item-more', {
        style: visuallyHidden,
        hidden: cascadeLast(props.item, path, state.loads) || undefined,
      })
    },
    getMatchListProps: () =>
      part('match-list', {
        id: `${id}-matches`,
        role: 'listbox',
        'aria-label': words.search,
        'aria-busy': matchesStatus === 'loading' || undefined,
        hidden: !searching || undefined,
      }),
    getMatchProps: (index) => {
      const found = matches[index]
      return part('item', {
        id: matchId(id, index),
        role: 'option',
        'aria-selected': !!found && chosen(found.path) && found.path.length === value?.length,
        'data-match': '',
        'data-highlighted': flag(index === match),
        'data-state': found && chosen(found.path) ? 'checked' : 'unchecked',
        onPointerDown: (event: { preventDefault(): void }) => event.preventDefault(),
        onPointerMove: (event: {
          pointerType?: string
          movementX?: number
          movementY?: number
        }) => {
          if (!pointerMoved(event)) return
          if (index !== match) actions.setMatch(index)
        },
        onClick: () => {
          if (found) take(found.path, true, options.searchItems ? found.items : undefined)
        },
      })
    },
    getEmptyProps: () =>
      part('empty', {
        role: 'status',
        hidden: !searching || (matches.length > 0 && matchesStatus === 'ready') || undefined,
        'data-state': matchesStatus,
      }),
    getHiddenSelectProps: () =>
      part('hidden-select', {
        name: options.name,
        form: options.form,
        required: options.required || undefined,
        disabled: options.disabled || undefined,
        tabIndex: -1,
        'aria-hidden': true,
        style: visuallyHidden,
        // The browser points at it when a value is asked for: the focus goes to the trigger.
        onFocus: () => trigger()?.focus(),
      }),
  }
}
