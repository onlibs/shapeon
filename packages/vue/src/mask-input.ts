/**
 * A text in a fixed shape, like a phone or a card number. The form gets only what was typed.
 *
 * @packageDocumentation
 */

import {
  type MaskInputOptions as CoreMaskInputOptions,
  connectMaskInput,
  formatMask,
  inField,
  type MaskInputApi,
  maskValue,
  readMask,
  restoreMaskCaret,
  trackGroupReset,
  writeMaskText,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  inject,
  type MaybeRefOrGetter,
  nextTick,
  onBeforeUnmount,
  onMounted,
  shallowRef,
  toValue,
  useId,
  watch,
} from 'vue'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { controlProps } from './internal/input'
import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { MaskInputApi }

/** Attributes are spelled the HTML way, as everywhere in Vue. */
export interface MaskInputOptions extends Omit<CoreMaskInputOptions, 'readOnly'> {
  readonly?: boolean | undefined
}

export interface UseMaskInputOptions extends MaskInputOptions {
  /** Called with the typed characters on every change; `complete` when every place is filled. */
  onValueChange?:
    | ((value: string, details: { text: string; complete: boolean }) => void)
    | undefined
}

/** State and attributes of a mask input, for your own markup. */
export type UseMaskInputReturn = ComputedRef<MaskInputApi<HTMLAttributes>>

/** The mask input without components: bind the attributes to your own inputs with `v-bind`. */
export function useMaskInput(options: MaybeRefOrGetter<UseMaskInputOptions>): UseMaskInputReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const control = () => field?.api.value.control
  const mask = computed(() => readMask(toValue(options).mask))
  const controlled = useControlled(() => toValue(options).value, null)
  const own = shallowRef(maskValue(mask.value, toValue(options).defaultValue))
  const value = computed(() =>
    controlled.value === undefined ? own.value : maskValue(mask.value, controlled.value),
  )
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  let first = toValue(options).value
  watch(
    () => toValue(options).value,
    (given) => {
      if (first === undefined) first = given
    },
  )
  const settings = () => {
    const { onValueChange: _, readonly, ...rest } = toValue(options)
    return inField({ ...rest, readOnly: readonly, id: rest.id ?? id }, control())
  }
  const rootId = () => control()?.controlId ?? (settings().id as string)
  const change = (next: string) => {
    own.value = next
    toValue(options).onValueChange?.(next, {
      text: formatMask(mask.value, next),
      complete: next.length === mask.value.at.length,
    })
    void nextTick().then(() => {
      // A change that the app refused renders nothing: its text goes back here.
      writeMaskText(rootId(), mask.value, value.value)
      // After a text that the app changed, the caret goes back where it was typed.
      restoreMaskCaret(rootId(), caret)
    })
  }
  const draft = shallowRef<string>()
  const caret = { current: null as number | null }
  const keeper = {
    get draft() {
      return draft.value
    },
    setDraft: (text: string | undefined) => {
      draft.value = text
    },
    caret,
  }
  const api = computed(() =>
    connectMaskInput<HTMLAttributes>(
      mask.value,
      settings(),
      value.value,
      change,
      normalizeProps,
      control(),
      keeper,
    ),
  )
  let stop: (() => void) | undefined
  onMounted(() => {
    stop = trackGroupReset(
      () => ({
        rootId: rootId(),
        form: toValue(options).form,
        onReset: () => {
          const { defaultValue } = toValue(options)
          const target = maskValue(mask.value, defaultValue !== undefined ? defaultValue : first)
          writeMaskText(rootId(), mask.value, target)
          if (target !== value.value) change(target)
        },
      }),
      { current: false },
    )
  })
  onBeforeUnmount(() => stop?.())
  return madeIn(api, field, () => toValue(options))
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

export interface MaskInputComponentOptions
  extends Omit<MaskInputOptions, 'value'>,
    GivenApi<UseMaskInputReturn> {
  /** The typed characters, for `v-model`; `null` is empty. */
  modelValue?: string | null | undefined
  'onUpdate:modelValue'?:
    | ((value: string, details: { text: string; complete: boolean }) => void)
    | undefined
}

export type MaskInputProps = PartProps<
  'input',
  OptionsOrApi<MaskInputComponentOptions, UseMaskInputReturn>
>

/**
 * A text input in the shape of its mask, with the hidden input that sends what was typed. A text
 * that does not fill the mask stops the form, as the `pattern` of a plain input does.
 *
 * @example
 * ```vue
 * <MaskInput v-model="phone" mask="+998 (##) ###-##-##" name="phone" />
 * ```
 */
export const MaskInput: PartComponent<
  'input',
  OptionsOrApi<MaskInputComponentOptions, UseMaskInputReturn>
> = /* @__PURE__ */ define(
  'MaskInput',
  {
    api: anyProp,
    ...controlProps,
    mask: anyProp,
    modelValue: anyProp,
    modelModifiers: anyProp,
    defaultValue: anyProp,
    placeholder: anyProp,
  },
  ['update:modelValue'],
  (props, { attrs, emit }) => {
    const api = useGiven('MaskInput', props, () =>
      useMaskInput(() => {
        const { as: _as, api: _api, modelValue, modelModifiers: _modifiers, ...options } = props
        return {
          ...(options as unknown as MaskInputOptions),
          value: modelValue as string | null | undefined,
          onValueChange: (value, details) => emit('update:modelValue', value, details),
        }
      }),
    )
    return () => [
      renderPart('input', props.as, attrs, raw(api.value.getInputProps())),
      h('input', raw(api.value.getHiddenInputProps())),
    ]
  },
)
