import { useState } from 'react'

/**
 * `undefined` means "not controlled" until the app has given a value once; after that
 * it means "empty". So `useState<string>()` works, and setting it back to `undefined`
 * clears the component instead of bringing an old value back.
 */
export function useControlled<T, Empty>(value: T | undefined, empty: Empty): T | Empty | undefined {
  const [controlled, setControlled] = useState(value !== undefined)
  if (value !== undefined && !controlled) setControlled(true)
  return value === undefined && controlled ? empty : value
}
