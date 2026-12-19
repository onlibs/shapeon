---
description: The three ways to use a component, how values and change handlers work, items, the as prop, and events.
---

# Core concepts

Every Shapeon component follows the same rules. Learn them once here, and each component page only has to tell you what is its own.

## Three levels, one component

Most of the time one line is enough. When you need your own markup, the same component comes in parts, and under the parts there is a hook.

### 1. The simple form

One element with the usual layout: a label, the control, the list.

<Demo name="select-basic" />

::: code-group

<<< @/snippets/select-basic.tsx [React]

<<< @/snippets/select-basic.vue [Vue]

:::

### 2. The parts

The same select, built from its parts. The order, the markup and the content of each item are yours: here each city shows its region and a check mark.

<Demo name="select-parts" />

::: code-group

<<< @/snippets/select-parts.tsx [React]

<<< @/snippets/select-parts.vue [Vue]

:::

Parts have the same names in every adapter: `SelectRoot`, `SelectTrigger`, `SelectItem`. They are separate exports, not `Select.Root`, because dotted names do not work in React server components.

### 3. The hook

`useSelect` gives you the state and the attributes, and renders nothing. Spread the attributes on your own elements.

::: code-group

<<< @/snippets/select-hook.tsx [React]

<<< @/snippets/select-hook.vue [Vue]

:::

Use this level only when the parts cannot do what you need. You take over what the parts did for you, such as the hidden `<select>` that sends the value with a form.

The hook also works the other two levels from outside: give its return to the component with `api`, and call its actions from anywhere. See [Control from outside](/guide/outside).

## Values

Every control uses the same names:

| What | Prop | Change handler | Vue |
|---|---|---|---|
| The value | `value` / `defaultValue` | `onValueChange` | `v-model` |
| Open or closed | `open` / `defaultOpen` | `onOpenChange` | `v-model:open` |
| A checkbox | `checked` / `defaultChecked` | `onCheckedChange` | `v-model` |

### Controlled and uncontrolled

Give `defaultValue`, and the component keeps the value itself. Give `value` together with `onValueChange`, and your state decides:

::: code-group

```tsx [React]
<Select items={cities} defaultValue={2} />                         // the component keeps it
<Select items={cities} value={city} onValueChange={setCity} />     // your state keeps it
```

```vue [Vue]
<Select :items="cities" :default-value="2" />   <!-- the component keeps it -->
<Select v-model="city" :items="cities" />       <!-- your ref keeps it -->
```

:::

`undefined` at first means "not controlled". Once you have given a value, a later `undefined` means "empty". So a plain `useState()` or `ref()` works without a starting value.

### When your code refuses a change

If `onValueChange` does not change your state, the change does not happen. The screen and the form go back to the value you hold:

::: code-group

```tsx [React]
<Select
  items={cities}
  value={city}
  onValueChange={(next) => {
    if (next !== 4) setCity(next) // Xiva cannot be chosen today
  }}
/>
```

```vue [Vue]
<!-- Xiva cannot be chosen today -->
<Select
  :items="cities"
  :model-value="city"
  @update:model-value="(next) => { if (next !== 4) city = next }"
/>
```

:::

### The handler's arguments

The first argument is always the value itself, so `onValueChange={setCity}` works. More details come second:

::: code-group

```tsx [React]
onValueChange={(value, { item }) => console.log(value, item?.region)}
```

```vue [Vue]
@update:model-value="(value, { item }) => console.log(value, item?.region)"
```

:::

## Items

Every component that chooses from a list takes the same `items`: objects with `value`, `label` and, if needed, `disabled`. Keep any other fields you need; they come back to you in the change handler.

```ts
const cities = [
  { value: 1, label: 'Toshkent', region: 'Toshkent' },
  { value: 4, label: 'Xiva', region: 'Xorazm', disabled: true },
]
```

A number value comes back as a number, not as a string.

## Another element: `as`

`as` renders a part as another element or component, with all of its behaviour:

::: code-group

```tsx [React]
<Button as={Link} href="/docs">Docs</Button>
<DialogTrigger as={Button}>Open</DialogTrigger>
```

```vue [Vue]
<Button :as="RouterLink" to="/docs">Docs</Button>
<DialogTrigger :as="Button">Open</DialogTrigger>
```

:::

The component you pass must render one DOM element and pass its props on to it.

## Your handlers run first

A handler you put on a part runs before the part's own. Call `event.preventDefault()` in it, and the part skips what it would have done:

::: code-group

```tsx [React]
<SelectTrigger
  onKeyDown={(event) => {
    if (event.key === 'ArrowDown') event.preventDefault() // no list on ArrowDown here
  }}
/>
```

```vue [Vue]
<!-- no list on ArrowDown here -->
<SelectTrigger @keydown="(event) => { if (event.key === 'ArrowDown') event.preventDefault() }" />
```

:::

## Where attributes go

On the simple form of a control, `aria-*`, `tabIndex`, `autoFocus`, `onFocus` and `onBlur` go to the element that takes focus. `class`, `style` and `data-*` go to the outer element. `id` belongs to the control, so `<label for>` works.

## Messages from Shapeon

Mistakes in use, such as a part outside its root, throw or warn with a message that starts with `[shapeon]` and says how to fix it.
