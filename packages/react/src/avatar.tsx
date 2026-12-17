/**
 * The picture of a person, or their initials.
 *
 * @packageDocumentation
 */

import {
  type AvatarApi,
  type AvatarOptions,
  type AvatarResult,
  type AvatarStatus,
  avatarOptionKeys,
  avatarStatus,
  checkPicture,
  connectAvatar,
  missingRoot,
  nextResult,
  splitProps,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/react'
import {
  createContext,
  type ImgHTMLAttributes,
  type ReactNode,
  type RefCallback,
  useCallback,
  useContext,
  useState,
} from 'react'
import { isShown } from './internal/input'
import { definePart, type PartComponent, type PartProps, renderPart } from './internal/part'
import { useMergedRef } from './internal/popup'

export type { AvatarOptions, AvatarStatus }

type ImageProps = ImgHTMLAttributes<HTMLImageElement> & { ref: RefCallback<HTMLImageElement> }

/** State and attributes of an avatar, for your own markup. */
export interface UseAvatarReturn
  extends Omit<AvatarApi<ImgHTMLAttributes<HTMLElement>>, 'getImageProps'> {
  /** For the `<img>`. Draw it unless the status is `error`. */
  getImageProps(): ImageProps
}

/** The avatar without components: spread the attributes on your own elements. */
export function useAvatar(options: AvatarOptions): UseAvatarReturn {
  const { src } = options
  const [result, setResult] = useState<AvatarResult>()
  const update = (next: AvatarResult) => setResult((old) => nextResult(old, next))
  const ref = useCallback(
    (image: HTMLImageElement | null) => {
      if (image)
        checkPicture(image, (loaded) => setResult((old) => nextResult(old, { src, loaded })))
    },
    [src],
  )
  const api = connectAvatar<ImgHTMLAttributes<HTMLElement>>(
    options,
    avatarStatus(src, result),
    update,
    normalizeProps,
  )
  return { ...api, getImageProps: () => ({ ...api.getImageProps(), ref }) as ImageProps }
}

const AvatarContext = /* @__PURE__ */ createContext<UseAvatarReturn | null>(null)

function useAvatarContext(part: string): UseAvatarReturn {
  const context = useContext(AvatarContext)
  if (!context) throw missingRoot(part, 'AvatarRoot')
  return context
}

export type AvatarRootProps = PartProps<'span', AvatarOptions>

/** Holds the state. Renders a `<span>` around the picture or the initials. */
export const AvatarRoot: PartComponent<'span', AvatarOptions> = /* @__PURE__ */ definePart<
  'span',
  AvatarOptions
>('AvatarRoot', (props, ref) => {
  const [options, rest] = splitProps<AvatarOptions>(props, avatarOptionKeys)
  const avatar = useAvatar(options)
  return (
    <AvatarContext.Provider value={avatar}>
      {renderPart(
        'span',
        rest,
        { ...avatar.getRootProps() },
        ref,
        <>
          <AvatarImage />
          <AvatarFallback />
        </>,
      )}
    </AvatarContext.Provider>
  )
})

export type AvatarImageProps = PartProps<'img'>

/** The picture. Not drawn when there is none or it does not load. */
export const AvatarImage: PartComponent<'img'> = /* @__PURE__ */ definePart<'img'>(
  'AvatarImage',
  (props, ref) => {
    const avatar = useAvatarContext('AvatarImage')
    const { ref: own, ...attrs } = avatar.getImageProps()
    const merged = useMergedRef(ref, own as RefCallback<unknown>)
    return avatar.status === 'error' ? null : renderPart('img', props, attrs, merged)
  },
)

export type AvatarFallbackProps = PartProps<'span'>

/** What is drawn in the place of the picture. Without children it is the initials. */
export const AvatarFallback: PartComponent<'span'> = /* @__PURE__ */ definePart<'span'>(
  'AvatarFallback',
  (props, ref) => {
    const avatar = useAvatarContext('AvatarFallback')
    return avatar.status === 'error'
      ? renderPart('span', props, { ...avatar.getFallbackProps() }, ref, avatar.initials)
      : null
  },
)

export interface AvatarSimpleOptions extends AvatarOptions {
  /** Drawn in the place of the picture. Default: the initials of `name`. */
  fallback?: ReactNode
  /** Attributes of the `<img>`, such as `loading` or `srcSet`. */
  imageProps?: Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'alt'> | undefined
}

export type AvatarProps = Omit<PartProps<'span', AvatarSimpleOptions>, 'children'>

/**
 * A whole avatar in one element.
 *
 * @example
 * ```tsx
 * <Avatar src={user.photo} name="Ali Valiyev" />
 * ```
 */
export const Avatar: (props: AvatarProps) => ReactNode = /* @__PURE__ */ definePart(
  'Avatar',
  (props, ref) => {
    const { fallback, imageProps, ...root } = props as unknown as AvatarProps
    return (
      <AvatarRoot {...root} ref={ref as never}>
        <AvatarImage {...imageProps} />
        <AvatarFallback>{isShown(fallback) ? fallback : undefined}</AvatarFallback>
      </AvatarRoot>
    )
  },
) as never
