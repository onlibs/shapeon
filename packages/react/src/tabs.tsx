/**
 * Several panels in one place, one of them open.
 *
 * @packageDocumentation
 */

import {
  connectTabs,
  type ItemData,
  type ItemValue,
  missingRoot,
  openTab,
  splitProps,
  type TabsApi,
  type TabsMemory,
  type TabsOptions,
  tabsMachine,
  tabsMachineProps,
  tabsOptionKeys,
  warn,
} from '@shapeon/core'
import { normalizeProps, useMachine } from '@zag-js/react'
import {
  type ComponentPropsWithRef,
  createContext,
  type HTMLAttributes,
  type ReactNode,
  useContext,
  useEffect,
  useId,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { type GivenApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { ItemValue, TabsApi, TabsOptions }

export interface UseTabsOptions<Value extends ItemValue = ItemValue> extends TabsOptions<Value> {
  /** Called with the value of the tab that opens. */
  onValueChange?: ((value: Value) => void) | undefined
}

/** State and attributes of tabs, for your own markup. */
export type UseTabsReturn = TabsApi<HTMLAttributes<HTMLElement>>

/** The tabs without components: spread the attributes on your own elements. */
export function useTabs<Value extends ItemValue>(options: UseTabsOptions<Value>): UseTabsReturn {
  const { onValueChange, ...rest } = options
  const missing = rest.value === undefined && rest.defaultValue === undefined
  rest.value = useControlled(rest.value, null)
  const [memory] = useState<TabsMemory>({ value: null })
  const service = useMachine(
    tabsMachine,
    tabsMachineProps(useId(), rest, memory, (value) => onValueChange?.(value as Value)),
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: only the first render counts.
  useEffect(() => {
    if (missing) warn('Tabs: set `value` or `defaultValue`, or no panel is open at first.')
  }, [])
  return connectTabs(service, rest, memory, normalizeProps)
}

const TabsContext = /* @__PURE__ */ createContext<UseTabsReturn | null>(null)

function useTabsContext(part: string): UseTabsReturn {
  const context = useContext(TabsContext)
  if (!context) throw missingRoot(part, 'TabsRoot')
  return context
}

export type TabsRootProps<Value extends ItemValue = ItemValue> = UseTabsOptions<Value> &
  GivenApi<UseTabsReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseTabsOptions | 'api'>

const rootKeys: Record<keyof UseTabsOptions, true> = { ...tabsOptionKeys, onValueChange: true }

/** Holds the state. Renders a `<div>` around the tabs and the panels. */
export const TabsRoot: <Value extends ItemValue>(props: TabsRootProps<Value>) => ReactNode =
  /* @__PURE__ */ definePart('TabsRoot', (props, ref) => {
    const { api: given, ...own } = props
    const [options, rest] = splitProps<UseTabsOptions>(own, rootKeys)
    const tabs = useGiven('TabsRoot', given, useTabs, options)
    return (
      <TabsContext.Provider value={tabs}>
        {renderPart('div', rest, { ...tabs.getRootProps() }, ref)}
      </TabsContext.Provider>
    )
  }) as never

export type TabsListProps = PartProps<'div'>

/** The row of tabs. Give it an `aria-label`. */
export const TabsList: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'TabsList',
  (props, ref) => renderPart('div', props, { ...useTabsContext('TabsList').getListProps() }, ref),
)

export interface TabsTriggerOptions {
  /** Which panel it opens. */
  value: ItemValue
  /** The tab cannot be opened; the keyboard skips it. */
  disabled?: boolean | undefined
}

export type TabsTriggerProps = PartProps<'button', TabsTriggerOptions>

/** One tab. */
export const TabsTrigger: PartComponent<'button', TabsTriggerOptions> = /* @__PURE__ */ definePart<
  'button',
  TabsTriggerOptions
>('TabsTrigger', ({ value, disabled, ...props }, ref) => {
  const tabs = useTabsContext('TabsTrigger')
  const own = tabs.getTriggerProps({ value, disabled } as TabsTriggerOptions)
  return renderPart('button', props, { ...own }, ref)
})

export interface TabsContentOptions {
  /** The value of its tab. */
  value: ItemValue
  /**
   * Keeps the panel on the page while another one is open, hidden. What is typed in it stays,
   * and search engines see it. Default false: only the open panel is drawn.
   */
  keepMounted?: boolean | undefined
}

export type TabsContentProps = PartProps<'div', TabsContentOptions>

/** One panel. */
export const TabsContent: PartComponent<'div', TabsContentOptions> = /* @__PURE__ */ definePart<
  'div',
  TabsContentOptions
>('TabsContent', ({ value, keepMounted, ...props }, ref) => {
  const tabs = useTabsContext('TabsContent')
  const open = tabs.value !== null && String(tabs.value) === String(value)
  if (!keepMounted && !open) return null
  return renderPart('div', props, { ...tabs.getContentProps(value as ItemValue) }, ref)
})

/** A tab with its panel. Extra fields come back in `renderItem` and `renderContent`. */
export interface TabItem<Value extends ItemValue = ItemValue> extends ItemData<Value> {
  content?: ReactNode
}

export type TabsProps<Item extends TabItem = TabItem> = UseTabsOptions<Item['value']> &
  GivenApi<UseTabsReturn> & {
    /** The tabs: `value`, `label`, `disabled`, and the `content` of their panel. */
    items: readonly Item[]
    /** Content of a tab. Default: its `label`. */
    renderItem?: ((item: Item) => ReactNode) | undefined
    /** Content of a panel. Default: its `content`. */
    renderContent?: ((item: Item) => ReactNode) | undefined
    /** Keeps every panel on the page, hidden while another one is open. Default false. */
    keepMounted?: boolean | undefined
  } & Omit<ComponentPropsWithRef<'div'>, keyof UseTabsOptions | 'children'>

/**
 * Whole tabs in one element. Without `value` and `defaultValue` the first tab is open. Give it
 * an `aria-label`: it goes to the row of tabs.
 *
 * @example
 * ```tsx
 * <Tabs
 *   aria-label="Account"
 *   items={[
 *     { value: 'profile', label: 'Profile', content: <Profile /> },
 *     { value: 'security', label: 'Security', content: <Security /> },
 *   ]}
 * />
 * ```
 */
export function Tabs<Item extends TabItem>({
  items,
  renderItem,
  renderContent,
  keepMounted,
  value,
  defaultValue,
  onValueChange,
  'aria-label': label,
  'aria-labelledby': labelledBy,
  ...root
}: TabsProps<Item>): ReactNode {
  const controlled = useControlled(value, null)
  const [own, setOwn] = useState<ItemValue | null | undefined>(defaultValue)
  return (
    <TabsRoot
      {...(root as TabsRootProps)}
      // With an `api`, its hook has the value.
      {...(!root.api && {
        value: openTab(items, controlled === undefined ? own : controlled),
        onValueChange: (next: ItemValue) => {
          setOwn(next)
          onValueChange?.(next as Item['value'])
        },
      })}
    >
      <TabsList aria-label={label} aria-labelledby={labelledBy}>
        {items.map((item) => (
          <TabsTrigger key={item.value} value={item.value} disabled={item.disabled}>
            {renderItem ? renderItem(item) : item.label}
          </TabsTrigger>
        ))}
      </TabsList>
      {items.map((item) => (
        <TabsContent key={item.value} value={item.value} keepMounted={keepMounted}>
          {renderContent ? renderContent(item) : item.content}
        </TabsContent>
      ))}
    </TabsRoot>
  )
}
