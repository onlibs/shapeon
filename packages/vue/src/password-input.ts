/**
 * A password input with a button that shows it as text. It is hidden again when its form is
 * sent or reset.
 *
 * @packageDocumentation
 */

import {
  connectPasswordInput,
  hideOnFormEnd,
  missingRoot,
  type PasswordInputApi,
  type PasswordInputOptions,
  passwordInputAttrs,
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
  onBeforeUnmount,
  onMounted,
  provide,
  shallowRef,
  toValue,
  useId,
} from 'vue'
import type { InputOptions } from './input'
import { useControlled } from './internal/controlled'
import { fieldKey } from './internal/field-context'
import { type GivenApi, madeIn, useGiven } from './internal/given'
import { defineTextControl } from './internal/input'
import {
  anyProp,
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'
import { useTexts } from './internal/texts'

export type { PasswordInputApi, PasswordInputOptions }

export interface UsePasswordInputOptions extends PasswordInputOptions {
  onVisibleChange?: ((visible: boolean) => void) | undefined
}

/** State and attributes of a password input, for your own markup. */
export type UsePasswordInputReturn = ComputedRef<PasswordInputApi<HTMLAttributes>>

/**
 * The password input without components: bind the attributes to your own elements with `v-bind`.
 * To hide the password when its form is sent, call `hideOnFormEnd` from `@shapeon/core` with
 * the input.
 */
export function usePasswordInput(
  options: MaybeRefOrGetter<UsePasswordInputOptions> = {},
): UsePasswordInputReturn {
  const id = useId()
  const field = inject(fieldKey, null)
  const controlled = useControlled(() => toValue(options).visible, false)
  const own = shallowRef(Boolean(toValue(options).defaultVisible))
  const texts = useTexts()
  const api = computed(() => {
    const { onVisibleChange, ...rest } = toValue(options)
    const control = field?.api.value.control
    return connectPasswordInput<HTMLAttributes>(
      {
        inputId: control?.controlId ?? rest.id ?? `${id}-input`,
        visible: controlled.value ?? own.value,
        disabled: Boolean(rest.disabled ?? control?.disabled),
        texts: texts.value,
      },
      (visible) => {
        own.value = visible
        onVisibleChange?.(visible)
      },
      normalizeProps,
    )
  })
  return madeIn(api, field, () => toValue(options))
}

const passwordInputKey: InjectionKey<UsePasswordInputReturn> =
  /* @__PURE__ */ Symbol('shapeon-password-input')

function usePasswordInputContext(part: string): UsePasswordInputReturn {
  const api = inject(passwordInputKey, null)
  if (!api) throw missingRoot(part, 'PasswordInputRoot')
  return api
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = {
  api: anyProp,
  visible: optionalBoolean,
  defaultVisible: optionalBoolean,
  id: anyProp,
  disabled: optionalBoolean,
}

export interface PasswordInputRootOptions
  extends PasswordInputOptions,
    GivenApi<UsePasswordInputReturn> {
  /** For `v-model:visible`. */
  'onUpdate:visible'?: ((visible: boolean) => void) | undefined
}

export type PasswordInputRootProps = PartProps<'div', PasswordInputRootOptions>

/** Holds the state. Renders a `<div>` around the input and its button. */
export const PasswordInputRoot: PartComponent<'div', PasswordInputRootOptions> =
  /* @__PURE__ */ define(
    'PasswordInputRoot',
    rootProps,
    ['update:visible'],
    (props, { attrs, slots, emit }) => {
      const api = useGiven('PasswordInputRoot', props, () =>
        usePasswordInput(() => {
          const { as: _as, api: _api, ...options } = props
          return {
            ...(options as PasswordInputOptions),
            onVisibleChange: (visible) => emit('update:visible', visible),
          }
        }),
      )
      provide(passwordInputKey, api)
      return () => renderPart('div', props.as, attrs, raw(api.value.getRootProps()), slots.default)
    },
  )

/** The text control of the input, as `<Input>` has it: `v-model`, `defaultValue`, a form reset. */
const PasswordText = /* @__PURE__ */ defineTextControl<PartComponent<'input', InputOptions>>(
  'PasswordInputText',
  'input',
)

export type PasswordInputInputProps = PartProps<'input', InputOptions>

/**
 * The input. Works as an `Input`: `v-model`, `defaultValue`. `autocomplete` is
 * `current-password` unless you give `new-password`, for a password that is being made.
 */
export const PasswordInputInput: PartComponent<'input', InputOptions> = /* @__PURE__ */ define(
  'PasswordInputInput',
  {},
  [],
  (_props, { attrs, slots }) => {
    const api = usePasswordInputContext('PasswordInputInput')
    let element: HTMLInputElement | null = null
    let stop = () => {}
    const setElement = (target: unknown) => {
      element = ((target as { $el?: unknown } | null)?.$el ?? target) as HTMLInputElement | null
    }
    onMounted(() => {
      stop = hideOnFormEnd(element, () => {
        if (api.value.visible) api.value.setVisible(false)
      })
    })
    onBeforeUnmount(() => stop())
    return () =>
      h(
        PasswordText as never,
        {
          ...passwordInputAttrs(
            { autocomplete: 'current-password', ...attrs },
            raw(api.value.getInputProps()),
          ),
          ref: setElement,
        },
        slots,
      )
  },
)

export type PasswordInputToggleProps = PartProps<'button'>

/** Shows the password as text, or hides it. Its name says which. Empty, the kit draws an eye. */
export const PasswordInputToggle: PartComponent<'button'> = /* @__PURE__ */ define(
  'PasswordInputToggle',
  {},
  [],
  (props, { attrs, slots }) => {
    const api = usePasswordInputContext('PasswordInputToggle')
    return () =>
      renderPart('button', props.as, attrs, raw(api.value.getToggleProps()), slots.default)
  },
)

export type PasswordInputProps = PartProps<'input', InputOptions & PasswordInputRootOptions>

/**
 * A whole password input in one element, written as its input: every other attribute goes to
 * the `<input>`. Its name comes from a `Field`; outside one, give it an `aria-label`.
 *
 * @example
 * ```vue
 * <Field label="New password">
 *   <PasswordInput v-model="password" name="password" autocomplete="new-password" />
 * </Field>
 * ```
 */
export const PasswordInput: PartComponent<'input', InputOptions & PasswordInputRootOptions> =
  /* @__PURE__ */ define(
    'PasswordInput',
    { ...rootProps, modelValue: anyProp, modelModifiers: anyProp, defaultValue: anyProp },
    ['update:visible', 'update:modelValue'],
    (props, { attrs, emit }) =>
      () => {
        const { as: _as, modelValue, modelModifiers, defaultValue, ...options } = props
        return h(
          PasswordInputRoot as never,
          { ...options, 'onUpdate:visible': (visible: boolean) => emit('update:visible', visible) },
          {
            default: () => [
              h(PasswordInputInput as never, {
                ...attrs,
                ...(modelValue !== undefined && { modelValue }),
                modelModifiers,
                defaultValue,
                'onUpdate:modelValue': (value: unknown) => emit('update:modelValue', value),
              }),
              h(PasswordInputToggle as never),
            ],
          },
        )
      },
  )
