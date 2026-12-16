import { type ComputedRef, computed } from 'vue'

/**
 * `undefined` means "not controlled" until the app has given a value once; after that
 * it means "empty". So `ref<string>()` works with `v-model`, and setting it back to
 * `undefined` clears the component instead of bringing an old value back.
 */
export function useControlled<T, Empty>(
  value: () => T | undefined,
  empty: Empty,
): ComputedRef<T | Empty | undefined> {
  let controlled = false
  return computed(() => {
    const current = value()
    if (current !== undefined) controlled = true
    return current === undefined && controlled ? empty : current
  })
}
