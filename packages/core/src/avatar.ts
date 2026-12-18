import { type Attrs, type Normalize, partsOf } from './attrs'

export interface AvatarOptions {
  /** The address of the picture. Without it, or when it does not load, initials are shown. */
  src?: string | undefined
  /** Whose picture it is: the initials, and the name for screen readers. */
  name?: string | undefined
  /** The name for screen readers, if it is another. Empty when the name is written next to it. */
  alt?: string | undefined
}

export const avatarOptionKeys: Record<keyof AvatarOptions, true> = {
  src: true,
  name: true,
  alt: true,
}

/** The first letters of the first and the last word: `Ali Valiyev` is `AV`. */
export function initialsOf(name: string | undefined): string {
  const letters = (name ?? '')
    .split(/\s+/)
    .map((word) => word.match(/[\p{L}\p{N}]/u)?.[0])
    .filter((letter) => letter !== undefined)
  const last = letters.length > 1 ? letters[letters.length - 1] : ''
  // Not by the language of the reader: the server would write something else.
  return `${letters[0] ?? ''}${last}`.toUpperCase()
}

/** How the picture with the address `src` went. */
export interface AvatarResult {
  src: string | undefined
  loaded: boolean
}

/** Keeps the old result if the new one says the same, so that nothing is drawn again. */
export const nextResult = (old: AvatarResult | undefined, next: AvatarResult): AvatarResult =>
  old?.src === next.src && old?.loaded === next.loaded ? old : next

export type AvatarStatus = 'loading' | 'loaded' | 'error'

/** A result counts only for the address it belongs to: a new one starts again. */
export function avatarStatus(
  src: string | undefined,
  result: AvatarResult | undefined,
): AvatarStatus {
  if (!src) return 'error'
  if (result?.src !== src) return 'loading'
  return result.loaded ? 'loaded' : 'error'
}

/**
 * A picture from the HTML of a server can be done before its events have handlers. Asks how it
 * went. Without sizes of its own an SVG looks like a broken picture, so it is decoded.
 */
export function checkPicture(image: HTMLImageElement, done: (loaded: boolean) => void): void {
  if (!image.complete) return
  if (image.naturalWidth > 0) {
    done(true)
    return
  }
  const { currentSrc } = image
  const answer = (loaded: boolean) => {
    if (image.isConnected && image.currentSrc === currentSrc) done(loaded)
  }
  if (image.decode)
    image.decode().then(
      () => answer(true),
      () => answer(false),
    )
  else done(false)
}

export interface AvatarApi<Props = Attrs> {
  /** Where the image is: `loading`, `loaded` or `error`. */
  status: AvatarStatus
  /** The first letters of the first and last word of `name`. */
  initials: string
  getRootProps(): Props
  getImageProps(): Props
  getFallbackProps(): Props
}

export function connectAvatar<Props = Attrs>(
  options: AvatarOptions,
  status: AvatarStatus,
  onResult: (result: AvatarResult) => void,
  normalize: Normalize,
): AvatarApi<Props> {
  const { src, name } = options
  const alt = options.alt ?? name ?? ''
  const part = partsOf<Props>('avatar', normalize)
  const state = { 'data-state': status }
  return {
    status,
    initials: initialsOf(name),
    getRootProps: () => part('root', state),
    getImageProps: () =>
      part('image', state, {
        src,
        alt,
        onLoad: () => onResult({ src, loaded: true }),
        onError: () => onResult({ src, loaded: false }),
      }),
    // The initials are drawn; what they stand for is said.
    getFallbackProps: () =>
      part('fallback', state, alt ? { role: 'img', 'aria-label': alt } : { 'aria-hidden': true }),
  }
}
