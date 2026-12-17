/**
 * A button that cannot be pressed twice while it works.
 *
 * @packageDocumentation
 */

import { type ButtonOptions, buttonAttrs, buttonOptionKeys, splitProps } from '@shapeon/core'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { ButtonOptions }
export type ButtonProps = PartProps<'button', ButtonOptions>

/**
 * Renders `<button type="button">`: inside a form it submits only with `type="submit"`.
 *
 * @example
 * ```tsx
 * <Button type="submit" loading={saving}>Save</Button>
 * <Button as={Link} href="/docs">Docs</Button>
 * ```
 */
export const Button: PartComponent<'button', ButtonOptions> = /* @__PURE__ */ definePart<
  'button',
  ButtonOptions
>('Button', (props, ref) => {
  const [options, rest] = splitProps<ButtonOptions>(props, buttonOptionKeys)
  const native = rest.as === undefined || rest.as === 'button'
  const attrs = native ? { type: 'button', ...rest } : rest
  return renderPart('button', attrs, buttonAttrs(options, native), ref)
})
