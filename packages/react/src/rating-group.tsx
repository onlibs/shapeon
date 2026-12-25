/**
 * A rating with stars, chosen with the pointer or the arrow keys.
 *
 * @packageDocumentation
 */

import {
  connectRatingGroup,
  focusRatingStar,
  keepInCount,
  missingRoot,
  numberWordsFor,
  type RatingGroupApi,
  type RatingGroupItemState,
  type RatingGroupOptions,
  type RatingGroupWords,
  ratingGroupMachine,
  ratingGroupMachineProps,
  ratingGroupOptionKeys,
  splitProps,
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
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useTexts } from './internal/texts'

export type { RatingGroupApi, RatingGroupItemState, RatingGroupOptions }

export interface UseRatingGroupOptions extends RatingGroupOptions {
  /**
   * Called with the new rating. `null` when there is none any more: the arrow keys went below the
   * first star, or a form was reset.
   */
  onValueChange?: ((value: number | null) => void) | undefined
}

/** State and attributes of a rating, for your own markup. */
export type UseRatingGroupReturn = RatingGroupApi<HTMLAttributes<HTMLElement>>

/** The rating without components: spread the attributes on your own elements. */
export function useRatingGroup(options: UseRatingGroupOptions = {}): UseRatingGroupReturn {
  const { onValueChange, ...rest } = options
  rest.value = useControlled(rest.value, null)
  const texts = useTexts()
  const words: RatingGroupWords = {
    locale: texts.locale,
    item: texts.ratingGroup.item,
    number: numberWordsFor(texts, texts.locale),
  }
  const field = useContext(FieldContext)?.api.control
  const service = useMachine(
    ratingGroupMachine,
    ratingGroupMachineProps(useId(), rest, words, (value) => onValueChange?.(value), field),
  )
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the number of stars changes.
  useEffect(() => keepInCount(service, rest.count), [rest.count])
  const rating = connectRatingGroup(service, rest, words, normalizeProps, field)
  // biome-ignore lint/correctness/useExhaustiveDependencies: only when the rating changes.
  useEffect(() => focusRatingStar(service), [rating.value])
  return madeIn(rating, field, options)
}

const RatingGroupContext = /* @__PURE__ */ createContext<UseRatingGroupReturn | null>(null)
/** False in a whole `RatingGroup` with no label of its own and no `Field`: the stars point at none. */
const LabelContext = /* @__PURE__ */ createContext(true)

function useRatingGroupContext(part: string): UseRatingGroupReturn {
  const context = useContext(RatingGroupContext)
  if (!context) throw missingRoot(part, 'RatingGroupRoot')
  return context
}

export type RatingGroupRootProps = OptionsOrApi<UseRatingGroupOptions, UseRatingGroupReturn> &
  Omit<ComponentPropsWithRef<'div'>, keyof UseRatingGroupOptions | 'api'>

const rootKeys: Record<keyof UseRatingGroupOptions, true> = {
  ...ratingGroupOptionKeys,
  onValueChange: true,
}

/** Holds the state. Renders a `<div>`; without children it shows the stars. */
export const RatingGroupRoot: (props: RatingGroupRootProps) => ReactNode =
  /* @__PURE__ */ definePart('RatingGroupRoot', (props, ref) => {
    const { api: given, ...own } = props as RatingGroupRootProps
    const [options, rest] = splitProps<UseRatingGroupOptions>(own, rootKeys)
    const rating = useGiven('RatingGroupRoot', given, useRatingGroup, options)
    const { autoFocus, ...attrs } = rest as { autoFocus?: boolean }
    // Only at first, as in React itself. The root is no element that can have focus.
    // biome-ignore lint/correctness/useExhaustiveDependencies: see above.
    useEffect(() => {
      if (autoFocus) rating.focus()
    }, [])
    return (
      <RatingGroupContext.Provider value={rating}>
        {renderPart('div', attrs, { ...rating.getRootProps() }, ref, <RatingGroupControl />)}
      </RatingGroupContext.Provider>
    )
  }) as never

export type RatingGroupLabelProps = PartProps<'label'>

/** A label of its own, outside a `Field`: a click on it moves the focus to the stars. */
export const RatingGroupLabel: PartComponent<'label'> = /* @__PURE__ */ definePart<'label'>(
  'RatingGroupLabel',
  (props, ref) =>
    renderPart(
      'label',
      props,
      { ...useRatingGroupContext('RatingGroupLabel').getLabelProps() },
      ref,
    ),
)

export type RatingGroupControlProps = PartProps<'div'>

/** Around the stars, with the input that the form sends. Without children it shows every star. */
export const RatingGroupControl: PartComponent<'div'> = /* @__PURE__ */ definePart<'div'>(
  'RatingGroupControl',
  ({ children, ...props }, ref) => {
    const rating = useRatingGroupContext('RatingGroupControl')
    const own: Record<string, unknown> = { ...rating.getControlProps() }
    if (!useContext(LabelContext)) delete own['aria-labelledby']
    return renderPart(
      'div',
      props,
      own,
      ref,
      <>
        <input {...rating.getInputProps()} />
        {children ?? rating.items.map((index) => <RatingGroupItem key={index} index={index} />)}
      </>,
    )
  },
)

export interface RatingGroupItemOptions {
  /** Which star, from 1. */
  index: number
}

export type RatingGroupItemProps = PartProps<'span', RatingGroupItemOptions>

/**
 * One star. Empty, the kit draws it; draw your own with `data-highlighted`, and `data-half` for a
 * half.
 */
export const RatingGroupItem: PartComponent<'span', RatingGroupItemOptions> =
  /* @__PURE__ */ definePart<'span', RatingGroupItemOptions>(
    'RatingGroupItem',
    ({ index, ...props }, ref) =>
      renderPart(
        'span',
        props,
        { ...useRatingGroupContext('RatingGroupItem').getItemProps(index as number) },
        ref,
      ),
  )

export type RatingGroupProps = RatingGroupRootProps & {
  /** Leave it out inside a `Field`, which has its own; without either, give `aria-label`. */
  label?: ReactNode
}

/**
 * A whole rating in one element.
 *
 * @example
 * ```tsx
 * <RatingGroup label="Your rating" value={rating} onValueChange={setRating} />
 * ```
 */
export const RatingGroup: (props: RatingGroupProps) => ReactNode = /* @__PURE__ */ definePart(
  'RatingGroup',
  (props, ref) => {
    const {
      label,
      'aria-label': name,
      'aria-labelledby': labelledBy,
      ...root
    } = props as RatingGroupProps
    const field = useContext(FieldContext)
    return (
      <RatingGroupRoot ref={ref as never} {...(root as RatingGroupRootProps)}>
        {isShown(label) && <RatingGroupLabel>{label}</RatingGroupLabel>}
        <LabelContext.Provider value={isShown(label) || field !== null}>
          <RatingGroupControl aria-label={name} aria-labelledby={labelledBy} />
        </LabelContext.Provider>
      </RatingGroupRoot>
    )
  },
) as never
