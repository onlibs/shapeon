import type { ComponentProps } from 'react'
import { expectTypeOf, test } from 'vitest'
import { Button, type ButtonProps } from './button'
import { DialogTrigger } from './dialog'
import { Select } from './select'

// Checked by `pnpm typecheck`; nothing is rendered.
const items = [{ value: 1, label: 'One', extra: true }]
const literals = [{ value: 'a', label: 'A' } as const, { value: 'b', label: 'B' } as const]

test('types', () => {
  const samples = () => [
    <Button key="1" onClick={(event) => expectTypeOf(event.currentTarget.form).not.toBeAny()} />,
    <Button key="2" as="a" href="/" onClick={(event) => event.currentTarget.href} />,
    // @ts-expect-error: a button has no href.
    <Button key="3" href="/" />,
    <DialogTrigger key="4" as={Button} loading onClick={(event) => event.preventDefault()} />,
    <Select
      key="5"
      items={items}
      onValueChange={(value, { item }) => {
        expectTypeOf(value).toEqualTypeOf<number | null>()
        expectTypeOf(item?.extra).toEqualTypeOf<boolean | undefined>()
      }}
      renderItem={(item) => String(item.extra)}
    />,
    <Select
      key="6"
      items={literals}
      value="a"
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<'a' | 'b' | null>()}
    />,
    // @ts-expect-error: the value must be one of the items' values.
    <Select key="7" items={items} value="one" />,
  ]
  expectTypeOf(samples).toBeFunction()
  expectTypeOf<ComponentProps<typeof Button>>().toEqualTypeOf<ButtonProps>()
})
