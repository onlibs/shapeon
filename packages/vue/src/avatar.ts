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
  avatarStatus,
  checkPicture,
  connectAvatar,
  missingRoot,
  nextResult,
} from '@shapeon/core'
import { normalizeProps } from '@zag-js/vue'
import {
  type ComputedRef,
  computed,
  type HTMLAttributes,
  h,
  type ImgHTMLAttributes,
  type InjectionKey,
  inject,
  type MaybeRefOrGetter,
  provide,
  shallowRef,
  toValue,
  type VNode,
  type VNodeChild,
} from 'vue'
import { shownSlot } from './internal/input'
import { anyProp, define, type PartComponent, type PartProps, renderPart } from './internal/part'

export type { AvatarOptions, AvatarStatus }

/** State and attributes of an avatar, for your own markup. */
export type UseAvatarReturn = ComputedRef<
  Omit<AvatarApi<HTMLAttributes>, 'getImageProps'> & {
    /** For the `<img>`. Draw it unless the status is `error`. */
    getImageProps(): ImgHTMLAttributes
  }
>

/** The avatar without components: bind the attributes to your own elements with `v-bind`. */
export function useAvatar(options: MaybeRefOrGetter<AvatarOptions>): UseAvatarReturn {
  const result = shallowRef<AvatarResult>()
  const update = (next: AvatarResult) => {
    result.value = nextResult(result.value, next)
  }
  return computed(() => {
    const current = toValue(options)
    const { src } = current
    const api = connectAvatar<HTMLAttributes>(
      current,
      avatarStatus(src, result.value),
      update,
      normalizeProps,
    )
    return {
      ...api,
      getImageProps: () => ({
        ...(api.getImageProps() as ImgHTMLAttributes),
        // Here and not with a ref, which would take the place of the app's own.
        onVnodeMounted: ({ el }: VNode) => {
          if (el instanceof HTMLImageElement) checkPicture(el, (loaded) => update({ src, loaded }))
        },
      }),
    }
  })
}

const avatarKey: InjectionKey<UseAvatarReturn> = /* @__PURE__ */ Symbol('shapeon-avatar')

function useAvatarContext(part: string): UseAvatarReturn {
  const avatar = inject(avatarKey, null)
  if (!avatar) throw missingRoot(part, 'AvatarRoot')
  return avatar
}

/** Attributes without their type: parts only pass them on. */
const raw = (attrs: HTMLAttributes) => attrs as Record<string, unknown>

const rootProps = { src: anyProp, name: anyProp, alt: anyProp }

export type AvatarRootProps = PartProps<'span', AvatarOptions>

/** Holds the state. Renders a `<span>` around the picture or the initials. */
export const AvatarRoot: PartComponent<'span', AvatarOptions> = /* @__PURE__ */ define(
  'AvatarRoot',
  rootProps,
  [],
  (props, { attrs, slots }) => {
    const avatar = useAvatar(() => props as AvatarOptions)
    provide(avatarKey, avatar)
    return () =>
      renderPart(
        'span',
        props.as,
        attrs,
        raw(avatar.value.getRootProps()),
        slots.default ?? (() => [h(AvatarImage), h(AvatarFallback)]),
      )
  },
)

export type AvatarImageProps = PartProps<'img'>

/** The picture. Not drawn when there is none or it does not load. */
export const AvatarImage: PartComponent<'img'> = /* @__PURE__ */ define(
  'AvatarImage',
  {},
  [],
  (props, { attrs }) => {
    const avatar = useAvatarContext('AvatarImage')
    return () =>
      avatar.value.status === 'error'
        ? null
        : renderPart('img', props.as, attrs, raw(avatar.value.getImageProps()))
  },
)

export type AvatarFallbackProps = PartProps<'span'>

/** What is drawn in the place of the picture. Without a slot it is the initials. */
export const AvatarFallback: PartComponent<'span'> = /* @__PURE__ */ define(
  'AvatarFallback',
  {},
  [],
  (props, { attrs, slots }) => {
    const avatar = useAvatarContext('AvatarFallback')
    return () =>
      avatar.value.status === 'error'
        ? renderPart(
            'span',
            props.as,
            attrs,
            raw(avatar.value.getFallbackProps()),
            slots.default ?? (() => avatar.value.initials),
          )
        : null
  },
)

export interface AvatarSimpleOptions extends AvatarOptions {
  /** Drawn in the place of the picture. Default: the initials of `name`. */
  fallback?: string | undefined
  /** Attributes of the `<img>`, such as `loading` or `srcset`. */
  imageProps?: Omit<ImgHTMLAttributes, 'src' | 'alt'> | undefined
}

export type AvatarProps = PartProps<'span', AvatarSimpleOptions>

export interface AvatarSlots {
  /** Drawn in the place of the picture. Default: the initials of `name`. */
  fallback?: (() => VNodeChild) | undefined
}

/**
 * A whole avatar in one element.
 *
 * @example
 * ```vue
 * <Avatar :src="user.photo" name="Ali Valiyev" />
 * ```
 */
export const Avatar: PartComponent<'span', AvatarSimpleOptions, AvatarSlots> =
  /* @__PURE__ */ define(
    'Avatar',
    { ...rootProps, fallback: anyProp, imageProps: anyProp },
    [],
    (props, { attrs, slots }) =>
      () => {
        const { fallback, imageProps, ...root } = props as unknown as AvatarProps
        const content = shownSlot(slots.fallback, fallback)
        return h(AvatarRoot, { ...root, ...attrs } as never, {
          default: () => [
            h(AvatarImage, imageProps as never),
            h(AvatarFallback, null, content && { default: content }),
          ],
        })
      },
  )
