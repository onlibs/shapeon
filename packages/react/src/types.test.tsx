import type { ComponentProps } from 'react'
import { expectTypeOf, test } from 'vitest'
import { Alert } from './alert'
import { Breadcrumbs } from './breadcrumbs'
import { Button, type ButtonProps } from './button'
import { Checkbox } from './checkbox'
import { CheckboxGroup } from './checkbox-group'
import { Combobox } from './combobox'
import { DialogTrigger } from './dialog'
import { MaskInput } from './mask-input'
import { Menu, MenuItem, MenuRadioGroup } from './menu'
import { MultiSelect } from './multi-select'
import { NumberInput } from './number-input'
import { Pagination } from './pagination'
import { PinInput } from './pin-input'
import { Progress } from './progress'
import { RadioGroup } from './radio-group'
import { Select } from './select'
import { Tabs } from './tabs'
import { type ToastData, Toaster, toaster } from './toast'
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
    <Toaster key="18">
      {(toast) => {
        expectTypeOf(toast).toEqualTypeOf<ToastData>()
        return toast.title
      }}
    </Toaster>,
    // @ts-expect-error: toasts stand at the top or at the bottom.
    <Toaster key="19" placement="left" />,
    <Alert key="20" type="error" title={<b>Wrong</b>} />,
    // @ts-expect-error: only a toast can be loading.
    <Alert key="21" type="loading" />,
    <Tabs
      key="22"
      items={items}
      value={null}
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<number>()}
      renderContent={(item) => String(item.extra)}
    />,
    // @ts-expect-error: the value must be one of the items' values.
    <Tabs key="23" items={items} value="one" />,
    // @ts-expect-error: it must know how many pages there are.
    <Pagination key="24" />,
    <Breadcrumbs key="25" items={[{ label: 'Home', href: '/' }, { label: 'Here' }]} linkAs="a" />,
    // @ts-expect-error: a step needs a label.
    <Breadcrumbs key="26" items={[{ href: '/' }]} />,
    <Progress key="27" value={null} max={4} aria-label="Loading" />,
    // @ts-expect-error: the value is a number.
    <Progress key="28" value="40" />,
    <CheckboxGroup
      key="29"
      items={items}
      onValueChange={(value, details) => {
        expectTypeOf(value).toEqualTypeOf<number[]>()
        expectTypeOf(details.items[0]?.extra).toEqualTypeOf<boolean | undefined>()
      }}
    />,
    // @ts-expect-error: the values must be the items' values.
    <CheckboxGroup key="30" items={items} value={['one']} />,
    <NumberInput
      key="31"
      value={null}
      onValueChange={(value) => expectTypeOf(value).toEqualTypeOf<number | null>()}
    />,
    // @ts-expect-error: the value is a number, not its text.
    <NumberInput key="32" value="5" />,
    <MaskInput
      key="33"
      mask="##"
      onValueChange={(value, details) => {
        expectTypeOf(value).toEqualTypeOf<string>()
        expectTypeOf(details.complete).toEqualTypeOf<boolean>()
      }}
    />,
    // @ts-expect-error: a mask input needs its mask.
    <MaskInput key="34" />,
    <PinInput
      key="35"
      count={6}
      onValueChange={(value, details) => {
        expectTypeOf(value).toEqualTypeOf<string>()
        expectTypeOf(details.complete).toEqualTypeOf<boolean>()
      }}
    />,
    // @ts-expect-error: one of the three kinds.
    <PinInput key="36" type="hex" />,
    <Combobox
      key="37"
      items={items}
      filter={(item, search) => item.extra && search !== ''}
      onValueChange={(value, { item }) => {
        expectTypeOf(value).toEqualTypeOf<number | null>()
        expectTypeOf(item?.extra).toEqualTypeOf<boolean | undefined>()
      }}
      onSearchChange={(search) => expectTypeOf(search).toEqualTypeOf<string>()}
      renderItem={(item) => String(item.extra)}
    />,
    // @ts-expect-error: the value must be one of the items' values.
    <Combobox key="38" items={items} value="one" />,
    // @ts-expect-error: a filter or false, not true.
    <Combobox key="39" items={items} filter={true} />,
    <MultiSelect
      key="40"
      items={items}
      onValueChange={(value, { items: chosen }) => {
        expectTypeOf(value).toEqualTypeOf<number[]>()
        expectTypeOf(chosen[0]?.extra).toEqualTypeOf<boolean | undefined>()
      }}
      renderItem={(item) => String(item.extra)}
    />,
    // @ts-expect-error: the values must be the items' values.
    <MultiSelect key="41" items={items} value={['one']} />,
    // @ts-expect-error: a list, not one value.
    <MultiSelect key="42" items={items} value={1} />,
  ]
  expectTypeOf(samples).toBeFunction()
  const work = () =>
    toaster.promise(Promise.resolve(1), {
      loading: 'Saving',
      success: (value) => {
        expectTypeOf(value).toEqualTypeOf<number>()
        return { title: <b>{value}</b> }
      },
    })
  expectTypeOf(work).returns.toEqualTypeOf<Promise<number>>()
  expectTypeOf<ComponentProps<typeof Button>>().toEqualTypeOf<ButtonProps>()
})
