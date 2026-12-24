import { type Attrs, flag, type Normalize, partsOf, warn } from './attrs'
import type { Texts } from './texts'

declare const process: { env: { NODE_ENV?: string } }

export interface PasswordInputOptions {
  /** Whether the password shows as text. Set it together with the change handler to control it. */
  visible?: boolean | undefined
  /** Shown as text at first, when `visible` is not set. Default false. */
  defaultVisible?: boolean | undefined
  /** Id of the input, for a `<label for>` somewhere else. Inside a `Field` the field sets it. */
  id?: string | undefined
  /** Takes no input, and the button does nothing. Inside a `Field` the field can set it. */
  disabled?: boolean | undefined
}

export const passwordInputOptionKeys: Record<keyof PasswordInputOptions, true> = {
  visible: true,
  defaultVisible: true,
  id: true,
  disabled: true,
}

/** What a password input shows, as the adapter knows it. */
export interface PasswordInputState {
  /** The id that the input has on the page. */
  inputId: string
  visible: boolean
  disabled: boolean
  texts: Texts
}

export interface PasswordInputApi<Props = Attrs> {
  /** Whether the password shows as text. */
  visible: boolean
  /** Shows the password as text, or hides it. */
  setVisible(visible: boolean): void
  getRootProps(): Props
  getInputProps(): Props
  getToggleProps(): Props
}

export function connectPasswordInput<Props = Attrs>(
  state: PasswordInputState,
  setVisible: (visible: boolean) => void,
  normalize: Normalize,
): PasswordInputApi<Props> {
  const part = partsOf<Props>('password-input', normalize)
  const shown = state.visible ? 'visible' : 'hidden'
  const words = state.texts.passwordInput
  return {
    visible: state.visible,
    setVisible,
    getRootProps: () =>
      part('root', { 'data-state': shown, 'data-disabled': flag(state.disabled) }),
    getInputProps: () =>
      part('input', {
        id: state.inputId,
        type: state.visible ? 'text' : 'password',
        disabled: state.disabled || undefined,
        // A password is not a word: no capital at its start, no spelling marks, no corrections.
        autoCapitalize: 'off',
        autoCorrect: 'off',
        spellCheck: false,
        'data-state': shown,
      }),
    getToggleProps: () =>
      part('toggle', {
        type: 'button',
        'aria-controls': state.inputId,
        'aria-label': state.visible ? words.hide : words.show,
        disabled: state.disabled || undefined,
        'data-state': shown,
        // With the pointer the focus stays in the input, and so does the caret.
        onPointerDown: (event: { button: number; preventDefault(): void }) => {
          if (event.button === 0) event.preventDefault()
        },
        onClick: (event: {
          defaultPrevented?: boolean
          detail?: number
          currentTarget: unknown
        }) => {
          if (event.defaultPrevented || state.disabled) return
          setVisible(!state.visible)
          // After a click, typing goes on in the input; from the keyboard the focus stays here.
          const button = event.currentTarget as Element | null
          if (event.detail) button?.ownerDocument.getElementById(state.inputId)?.focus()
        },
      }),
  }
}

const warnedIds = /* @__PURE__ */ new Set<unknown>()

/**
 * The attributes of the input over the app's. The id is the root's: the button points at the
 * input by it. A `disabled` that the root does not set is the app's.
 */
export function passwordInputAttrs(user: Attrs, own: Attrs): Attrs {
  if (process.env.NODE_ENV !== 'production' && user.id != null && user.id !== own.id) {
    if (!warnedIds.has(user.id))
      warn(
        `id="${user.id}" on the input is ignored: give it to PasswordInputRoot, whose button points at the input.`,
      )
    warnedIds.add(user.id)
  }
  return { ...user, ...own, disabled: own.disabled ?? user.disabled }
}

/**
 * Hides the password when its form is sent or reset, so that it does not stay on the screen.
 * Returns the function that stops it.
 */
export function hideOnFormEnd(input: HTMLInputElement | null, hide: () => void): () => void {
  const form = input?.form
  if (!form) return () => {}
  form.addEventListener('submit', hide)
  form.addEventListener('reset', hide)
  return () => {
    form.removeEventListener('submit', hide)
    form.removeEventListener('reset', hide)
  }
}
