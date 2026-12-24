/**
 * The steps of a longer task, such as a checkout: where you are, what is done, what is ahead.
 *
 * @packageDocumentation
 */

import {
  clampStep,
  connectSteps,
  missingRoot,
  type StepState,
  type StepsApi,
  type StepsOptions,
  visuallyHidden,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  provide,
  shallowRef,
  toValue,
  useId,
  type VNodeChild,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { shownSlot } from './internal/input'
import {
  anyProp,
  type Constructor,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { StepState, StepsApi, StepsOptions }

export interface UseStepsOptions extends StepsOptions {
  /** How many steps there are. */
  count: number
  onStepChange?: ((step: number) => void) | undefined
}

/** State and attributes of steps, for your own markup. */
export type UseStepsReturn = ComputedRef<StepsApi<HTMLAttributes>>

/** The steps without components: bind the attributes to your own elements with `v-bind`. */
export function useSteps(options: MaybeRefOrGetter<UseStepsOptions>): UseStepsReturn {
  const id = useId()
  const controlled = useControlled(() => toValue(options).step, 0)
  const own = shallowRef(clampStep(toValue(options).defaultStep, toValue(options).count))
  const texts = useTexts()
  const api = computed(() => {
    const { onStepChange, ...rest } = toValue(options)
    return connectSteps<HTMLAttributes>(
      id,
      { ...rest, step: controlled.value ?? own.value },
      (step) => {
        own.value = step
        onStepChange?.(step)
      },
      texts.value,
      normalizeProps,
    )
  })
  // Fewer steps than the one kept: every step is done, and the app hears so.
  watch(
    () => [controlled.value ?? own.value, api.value.step] as const,
    ([kept, shown]) => {
      if (kept === shown) return
      own.value = shown
      toValue(options).onStepChange?.(shown)
    },
    { immediate: true },
  )
  return madeIn(api, null, () => toValue(options))
}

const stepsKey: InjectionKey<UseStepsReturn> = /* @__PURE__ */ Symbol('shapeon-steps')
const indexKey: InjectionKey<() => number> = /* @__PURE__ */ Symbol('shapeon-steps-index')

function useStepsContext(part: string): UseStepsReturn {
  const steps = inject(stepsKey, null)
  if (!steps) throw missingRoot(part, 'StepsRoot')
  return steps
}

function useIndex(part: string): () => number {
  const index = inject(indexKey, null)
  if (!index) throw missingRoot(part, 'StepsItem')
  return index
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  count: { type: Number, default: undefined },
  modelValue: { type: Number, default: undefined },
  defaultStep: { type: Number, default: undefined },
  linear: optionalBoolean,
  orientation: anyProp,
  dir: anyProp,
}

export interface StepsRootOptions extends Omit<StepsOptions, 'step'>, GivenApi<UseStepsReturn> {
  /** How many steps there are. Not needed with an `api`. */
  count?: number | undefined
  /** The open step, from 0, for `v-model`. */
  modelValue?: number | undefined
  'onUpdate:modelValue'?: ((step: number) => void) | undefined
}

export type StepsRootProps = PartProps<'div', StepsRootOptions>

/** Holds the state. Renders a `<div>`. Needs `count`, or the `api` of `useSteps`. */
export const StepsRoot: PartComponent<'div', StepsRootOptions> = /* @__PURE__ */ define(
  'StepsRoot',
  rootProps,
  ['update:modelValue'],
  (props, { attrs, slots, emit }) => {
    const api = useGiven('StepsRoot', props, () =>
      useSteps(() => {
        const { as: _as, api: _api, modelValue, count, ...options } = props
        return {
          ...(options as StepsOptions),
          count: count as number,
          step: modelValue as number | undefined,
          onStepChange: (step) => emit('update:modelValue', step),
        }
      }),
    )
    provide(stepsKey, api)
    return () => renderPart('div', props.as, attrs, raw(api.value.getRootProps()), slots.default)
  },
)

/** Defines a part that needs only its attributes from the steps. */
function defineStepsPart<Tag extends string>(
  name: string,
  tag: Tag,
  getProps: (api: StepsApi<HTMLAttributes>) => HTMLAttributes,
): PartComponent<Tag extends 'ol' ? 'ol' : Tag extends 'span' ? 'span' : 'div'> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const api = useStepsContext(name)
    return () => renderPart(tag, props.as, attrs, raw(getProps(api.value)), slots.default)
  })
}

export type StepsListProps = PartProps<'ol'>

/** The list of steps. Named "Steps" in the language of the texts, unless you give `aria-label`. */
export const StepsList: PartComponent<'ol'> = /* @__PURE__ */ defineStepsPart(
  'StepsList',
  'ol',
  (api) => api.getListProps(),
)

export interface StepsItemOptions {
  /** Which step it is, from 0. */
  index: number
}

export type StepsItemProps = PartProps<'li', StepsItemOptions>

/** One step in the list. */
export const StepsItem: PartComponent<'li', StepsItemOptions> = /* @__PURE__ */ define(
  'StepsItem',
  { index: { type: Number, required: true } },
  [],
  (props, { attrs, slots }) => {
    const api = useStepsContext('StepsItem')
    provide(indexKey, () => props.index as number)
    return () =>
      renderPart(
        'li',
        props.as,
        attrs,
        raw(api.value.getItemProps(props.index as number)),
        slots.default,
      )
  },
)

export type StepsTriggerProps = PartProps<'button'>

/**
 * Opens its step: one that is done, or any with `:linear="false"`. Says to screen readers which
 * step is open and which are done.
 */
export const StepsTrigger: PartComponent<'button'> = /* @__PURE__ */ define(
  'StepsTrigger',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useStepsContext('StepsTrigger')
    const index = useIndex('StepsTrigger')
    return () => {
      const status = api.value.statusText(index())
      return renderPart('button', props.as, attrs, raw(api.value.getTriggerProps(index())), () => [
        slots.default?.(),
        status ? h('span', raw(api.value.getStatusProps()), status) : null,
      ])
    }
  },
)

export type StepsIndicatorProps = PartProps<'span'>

/** The mark of a step. Its number, unless you give your own content. */
export const StepsIndicator: PartComponent<'span'> = /* @__PURE__ */ define(
  'StepsIndicator',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useStepsContext('StepsIndicator')
    const index = useIndex('StepsIndicator')
    return () =>
      renderPart('span', props.as, attrs, raw(api.value.getIndicatorProps(index())), () =>
        slots.default ? slots.default() : String(index() + 1),
      )
  },
)

export type StepsLabelProps = PartProps<'span'>

export const StepsLabel: PartComponent<'span'> = /* @__PURE__ */ defineStepsPart(
  'StepsLabel',
  'span',
  (api) => api.getLabelProps(),
)

export type StepsDescriptionProps = PartProps<'span'>

/** Inside a trigger, after the label. Screen readers hear a pause between them. */
export const StepsDescription: PartComponent<'span'> = /* @__PURE__ */ define(
  'StepsDescription',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = useStepsContext('StepsDescription')
    return () =>
      renderPart('span', props.as, attrs, raw(api.value.getDescriptionProps()), () => [
        h('span', { style: visuallyHidden }, ', '),
        slots.default?.(),
      ])
  },
)

export type StepsContentProps = PartProps<'div', StepsItemOptions>

/**
 * What a step shows. Every one stays on the page, hidden while another step is open: the fields
 * of a form keep what was typed in them.
 */
export const StepsContent: PartComponent<'div', StepsItemOptions> = /* @__PURE__ */ define(
  'StepsContent',
  { index: { type: Number, required: true } },
  [],
  (props, { attrs, slots }) => {
    const api = useStepsContext('StepsContent')
    return () =>
      renderPart(
        'div',
        props.as,
        attrs,
        raw(api.value.getContentProps(props.index as number)),
        slots.default,
      )
  },
)

export type StepsCompletedProps = PartProps<'div'>

/** Shows once every step is done. */
export const StepsCompleted: PartComponent<'div'> = /* @__PURE__ */ defineStepsPart(
  'StepsCompleted',
  'div',
  (api) => api.getCompletedProps(),
)

/** A button with words from the texts when it has no content. */
function defineEndButton(name: string, next: boolean): PartComponent<'button'> {
  return define(name, {}, [], (props, { attrs, slots }) => {
    const api = useStepsContext(name)
    const texts = useTexts()
    return () =>
      renderPart(
        'button',
        props.as,
        attrs,
        raw(next ? api.value.getNextProps() : api.value.getPrevProps()),
        () =>
          slots.default ? slots.default() : next ? texts.value.steps.next : texts.value.steps.prev,
      )
  })
}

export type StepsNextProps = PartProps<'button'>

/** Opens the next step; after the last one, every step is done. "Next" in the language of the texts. */
export const StepsNext: PartComponent<'button'> = /* @__PURE__ */ defineEndButton('StepsNext', true)

export type StepsPrevProps = PartProps<'button'>

/** Opens the step before. "Back" in the language of the texts. */
export const StepsPrev: PartComponent<'button'> = /* @__PURE__ */ defineEndButton(
  'StepsPrev',
  false,
)

/** One step of the simple form. Extra fields come back in the slots. */
export interface StepItem {
  label: string
  description?: string | undefined
  /** What the step shows while it is open. */
  content?: string | (() => VNodeChild) | undefined
}

export type StepsProps<Item extends StepItem = StepItem> = PartProps<
  'div',
  Omit<StepsRootOptions, 'count'> & {
    /** The steps, in order. */
    items: readonly Item[]
    /** What shows once every step is done. */
    completed?: string | undefined
    /** The back and next buttons under the steps. Default true. */
    actions?: boolean | undefined
  }
>

export interface StepsSlots<Item extends StepItem = StepItem> {
  /** What a step shows. Default: its `content`. */
  content?: ((props: { item: Item; index: number }) => VNodeChild) | undefined
  /** What shows once every step is done. Default: `completed`. */
  completed?: (() => VNodeChild) | undefined
}

/**
 * Whole steps in one element: the list, the content of the open step, and the back and next
 * buttons. `aria-label` goes to the list; other attributes, such as `class`, to the root.
 *
 * @example
 * ```vue
 * <Steps v-model="step" :items="[{ label: 'Address' }, { label: 'Payment' }]">
 *   <template #content="{ index }">
 *     <AddressForm v-if="index === 0" />
 *     <PaymentForm v-else />
 *   </template>
 * </Steps>
 * ```
 */
export const Steps: Constructor<{ $props: StepsProps; $slots: StepsSlots }> =
  /* @__PURE__ */ define(
    'Steps',
    {
      ...rootProps,
      items: { type: Array, required: true },
      completed: anyProp,
      actions: { type: Boolean, default: undefined },
    },
    ['update:modelValue'],
    (props, { attrs, slots, emit }) =>
      () => {
        const { as: _as, items, completed, actions, count: _count, ...options } = props
        const { 'aria-label': label, 'aria-labelledby': labelledBy, ...root } = attrs
        const list = items as readonly StepItem[]
        const done = shownSlot(slots.completed, completed)
        return h(
          StepsRoot as never,
          {
            ...options,
            ...root,
            // With an `api`, its hook has the count.
            ...(options.api === undefined && { count: list.length }),
            'onUpdate:modelValue': (step: number) => emit('update:modelValue', step),
          },
          {
            default: () => [
              h(
                StepsList as never,
                { 'aria-label': label, 'aria-labelledby': labelledBy },
                {
                  default: () =>
                    list.map((item, index) =>
                      h(
                        StepsItem as never,
                        { key: index, index },
                        {
                          default: () =>
                            h(StepsTrigger as never, null, {
                              default: () => [
                                h(StepsIndicator as never),
                                h(StepsLabel as never, null, { default: () => item.label }),
                                item.description
                                  ? h(StepsDescription as never, null, {
                                      default: () => item.description,
                                    })
                                  : null,
                              ],
                            }),
                        },
                      ),
                    ),
                },
              ),
              list.map((item, index) =>
                h(
                  StepsContent as never,
                  { key: index, index },
                  {
                    default: () =>
                      slots.content
                        ? slots.content({ item, index })
                        : typeof item.content === 'function'
                          ? item.content()
                          : item.content,
                  },
                ),
              ),
              done ? h(StepsCompleted as never, null, { default: done }) : null,
              actions !== false
                ? h('div', { 'data-shapeon': 'steps-actions' }, [
                    h(StepsPrev as never),
                    h(StepsNext as never),
                  ])
                : null,
            ],
          },
        )
      },
  )
