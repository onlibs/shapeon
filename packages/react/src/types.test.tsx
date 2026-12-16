import type { ComponentProps } from 'react'
import { expectTypeOf, test } from 'vitest'
import { Button, type ButtonProps } from './button'
import { Checkbox } from './checkbox'
import { DialogTrigger } from './dialog'
import { Menu, MenuItem, MenuRadioGroup } from './menu'
import { RadioGroup } from './radio-group'
import { Select } from './select'
import { Tooltip } from './tooltip'

// Checked by `pnpm typecheck`; nothing is rendered.
const items = [{ value: 1, label: 'One', extra: true }]
const literals = [{ value: 'a', label: 'A' } as const, { value: 'b', label: 'B' } as const]

const setBoolean: (value: boolean) => void = () => {}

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
    // A state setter fits as it is, and focus handlers get the input.
    <Checkbox
      key="8"
      onCheckedChange={setBoolean}
      onBlur={(event) => expectTypeOf(event.currentTarget.checked).toBeBoolean()}
      htmlFor="x"
    />,
    <RadioGroup
      key="9"
      items={items}
      onValueChange={(value, { item }) => {
        expectTypeOf(value).toEqualTypeOf<number | null>()
        expectTypeOf(item?.extra).toEqualTypeOf<boolean | undefined>()
      }}
      renderItem={(item) => String(item.extra)}
    />,
    // @ts-expect-error: the value must be one of the items' values.
    <RadioGroup key="10" items={items} value="one" />,
    <Menu
      key="11"
      items={items}
      disabled
      onSelect={(value, { item }) => {
        expectTypeOf(value).toEqualTypeOf<number>()
        expectTypeOf(item.extra).toEqualTypeOf<boolean>()
      }}
      renderItem={(item) => String(item.extra)}
    >
      Menu
    </Menu>,
    <Menu key="12" as={Button} loading items={items} onSelect={(value: number) => value}>
      Menu
    </Menu>,
    <MenuItem key="13" as="a" href="/docs" onSelect={() => {}} />,
    // @ts-expect-error: a `<div>` has no `href`.
    <MenuItem key="14" href="/docs" />,
    <MenuRadioGroup
      key="15"
      value={items[0]?.value ?? null}
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<number>()}
    />,
    <Tooltip key="16" as={Button} loading content="Hint" />,
    // @ts-expect-error: a tooltip says something.
    <Tooltip key="17" />,
  ]
  expectTypeOf(samples).toBeFunction()
  expectTypeOf<ComponentProps<typeof Button>>().toEqualTypeOf<ButtonProps>()
})
