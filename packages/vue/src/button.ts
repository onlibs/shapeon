/**
 * A button that cannot be pressed twice while it works.
 *
 * @packageDocumentation
 */

import { type ButtonOptions, buttonAttrs } from '@shapeon/core'
import {
  define,
  optionalBoolean,
  type PartComponent,
  type PartProps,
  renderPart,
} from './internal/part'

export type { ButtonOptions }
export type ButtonProps = PartProps<'button', ButtonOptions>

/**
 * Renders `<button type="button">`: inside a form it submits only with `type="submit"`.
 *
 * @example
 * ```vue
 * <Button type="submit" :loading="saving">Save</Button>
 * <Button :as="RouterLink" to="/docs">Docs</Button>
 * ```
 */
export const Button: PartComponent<'button', ButtonOptions> = /* @__PURE__ */ define(
  'Button',
  { disabled: optionalBoolean, loading: optionalBoolean },
  [],
  (props, { attrs, slots }) =>
    () => {
      const native = props.as === undefined || props.as === 'button'
      return renderPart(
        'button',
        props.as,
        native ? { type: 'button', ...attrs } : attrs,
        buttonAttrs(props as ButtonOptions, native),
        slots.default,
      )
    },
)
