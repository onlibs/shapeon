/**
 * A text in a fixed shape, like a phone or a card number. The form gets only what was typed.
 *
 * @packageDocumentation
 */

import {
  connectMaskInput,
  formatMask,
  type GroupReset,
  inField,
  type MaskInputApi,
  type MaskInputOptions,
  maskInputOptionKeys,
  maskValue,
  readMask,
  restoreMaskCaret,
  splitProps,
  trackGroupReset,
  writeMaskText,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  type HTMLAttributes,
  useContext,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useControlled } from './internal/controlled'
import { FieldContext } from './internal/field-context'
import { madeIn, type OptionsOrApi, useGiven } from './internal/given'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { MaskInputApi, MaskInputOptions }

const useIsomorphicLayoutEffect = typeof document === 'undefined' ? () => {} : useLayoutEffect

export interface UseMaskInputOptions extends MaskInputOptions {
  /** Called with the typed characters on every change; `complete` when every place is filled. */
  onValueChange?:
    | ((value: string, details: { text: string; complete: boolean }) => void)
    | undefined
}

/** State and attributes of a mask input, for your own markup. */
export type UseMaskInputReturn = MaskInputApi<HTMLAttributes<HTMLElement>>

/** The mask input without components: spread the attributes on your own inputs. */
export function useMaskInput(options: UseMaskInputOptions): UseMaskInputReturn {
  const { onValueChange, ...rest } = options
  const mask = useMemo(() => readMask(rest.mask), [rest.mask])
  const controlled = useControlled(rest.value, null)
  const [own, setOwn] = useState(() => maskValue(mask, rest.defaultValue))
  const value = controlled === undefined ? own : maskValue(mask, controlled)
  // The first value that the app gave: a form reset returns to it, as to defaultValue.
  const [first, setFirst] = useState(rest.value)
  if (first === undefined && rest.value !== undefined) setFirst(rest.value)
  const field = useContext(FieldContext)?.api.control
  const ownId = useId()
  const control = inField({ ...rest, id: rest.id ?? ownId }, field)
  const change = (next: string) => {
    setOwn(next)
    onValueChange?.(next, {
      text: formatMask(mask, next),
      complete: next.length === mask.at.length,
    })
  }
  const [draft, setDraft] = useState<string>()
  const caret = useRef<number | null>(null)
  const api = connectMaskInput(mask, control, value, change, normalizeProps, field, {
    draft,
    setDraft,
    caret,
  })
  const rootId = field?.controlId ?? (control.id as string)
  // After React wrote a text that the app changed, the caret goes back where it was typed.
  useIsomorphicLayoutEffect(() => restoreMaskCaret(rootId, caret))
  const reset: GroupReset = {
    rootId,
    form: rest.form,
    onReset: () => {
      const target = maskValue(mask, rest.defaultValue !== undefined ? rest.defaultValue : first)
      writeMaskText(reset.rootId, mask, target)
      if (target !== value) change(target)
    },
  }
  const live = useRef(reset)
  useEffect(() => {
    live.current = reset
  })
  const resetting = useRef(false)
  useEffect(() => trackGroupReset(() => live.current, resetting), [])
  return madeIn(api, field, options)
}

const rootKeys: Record<keyof UseMaskInputOptions, true> = {
  ...maskInputOptionKeys,
  onValueChange: true,
}

export type MaskInputProps = PartProps<
  'input',
  OptionsOrApi<UseMaskInputOptions, UseMaskInputReturn>
>

/**
 * A text input in the shape of its mask, with the hidden input that sends what was typed. A text
 * that does not fill the mask stops the form, as the `pattern` of a plain input does.
 *
 * @example
 * ```tsx
 * <MaskInput mask="+998 (##) ###-##-##" name="phone" value={phone} onValueChange={setPhone} />
 * ```
 */
export const MaskInput: PartComponent<
  'input',
  OptionsOrApi<UseMaskInputOptions, UseMaskInputReturn>
> = /* @__PURE__ */ definePart<'input', OptionsOrApi<UseMaskInputOptions, UseMaskInputReturn>>(
  'MaskInput',
  (props, ref) => {
    const { api: given, ...own } = props
    const [options, rest] = splitProps<UseMaskInputOptions>(own, rootKeys)
    const api = useGiven('MaskInput', given, useMaskInput, options)
    return (
      <>
        {renderPart('input', rest, { ...api.getInputProps() }, ref)}
        <input {...api.getHiddenInputProps()} />
      </>
    )
  },
)
