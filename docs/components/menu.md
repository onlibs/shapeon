---
description: A list of actions behind a button, with groups, checkbox and radio items, and menus inside menus. The simple form is the button itself, so it works in server components.
---

<script setup>
import { Button } from '@shapeon/vue/button'
import { Menu } from '@shapeon/vue/menu'
import { actions } from '../configurators/items'
import { menu } from '../configurators/menu'
import FreshPreview from '../configurators/FreshPreview.vue'
</script>

# Menu

A list of actions behind a button.

<Demo name="menu-basic" />

::: code-group

<<< @/snippets/menu-basic.tsx [React]

<<< @/snippets/menu-basic.vue [Vue]

:::

## When to use

Use `Menu` for actions on something: rename, copy, delete. To choose a value for a form, use [Select](./select). For a short hint, use [Tooltip](./tooltip).

## Examples

### Try the options

Choose where the list opens, and copy the code: only what differs from the defaults is written.

<Configurator :schema="menu" v-slot="{ props }">
  <FreshPreview :of="Menu" :as="Button" :items="actions" v-bind="props">Actions</FreshPreview>
</Configurator>

### The simple form

The simple `Menu` is the button itself: give `as={Button}` and its content, and there is no second button inside. `items` are actions with `value`, `label`, `disabled` and an `onSelect` of their own; the menu's `onSelect` gets the chosen value after it.

### Groups, checkboxes and radios

With the parts, a menu can have groups with a label, separators, items that toggle (`MenuCheckboxItem`) and items that pick one value (`MenuRadioGroup` and `MenuRadioItem`). Those keep the menu open after a choice.

::: code-group

```tsx [React]
<MenuRoot>
  <MenuTrigger as={Button}>View</MenuTrigger>
  <MenuContent>
    <MenuGroup>
      <MenuGroupLabel>Show</MenuGroupLabel>
      <MenuCheckboxItem checked={grid} onCheckedChange={setGrid}>Grid</MenuCheckboxItem>
    </MenuGroup>
    <MenuSeparator />
    <MenuRadioGroup value={size} onValueChange={setSize}>
      <MenuRadioItem value="small">Small</MenuRadioItem>
      <MenuRadioItem value="large">Large</MenuRadioItem>
    </MenuRadioGroup>
  </MenuContent>
</MenuRoot>
```

```vue [Vue]
<MenuRoot>
  <MenuTrigger :as="Button">View</MenuTrigger>
  <MenuContent>
    <MenuGroup>
      <MenuGroupLabel>Show</MenuGroupLabel>
      <MenuCheckboxItem v-model="grid">Grid</MenuCheckboxItem>
    </MenuGroup>
    <MenuSeparator />
    <MenuRadioGroup v-model="size">
      <MenuRadioItem value="small">Small</MenuRadioItem>
      <MenuRadioItem value="large">Large</MenuRadioItem>
    </MenuRadioGroup>
  </MenuContent>
</MenuRoot>
```

:::

### A menu inside a menu

A `MenuRoot` placed inside `MenuContent` becomes a menu inside it: its `MenuTrigger` is an item of the outer menu.

### On a right click

`MenuContextTrigger` opens the menu on a right click, or a long press, at the pointer.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Enter</kbd>, <kbd>Space</kbd>, <kbd>↓</kbd> | On the button: opens the menu at its first item. |
| <kbd>↑</kbd> | On the button: opens the menu at its last item. |
| <kbd>↓</kbd>, <kbd>↑</kbd> | Moves through the items. |
| <kbd>Home</kbd>, <kbd>End</kbd> | Goes to the first or last item. |
| Letters | Goes to the item whose label starts with them. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | Chooses the item. |
| <kbd>→</kbd>, <kbd>←</kbd> | Opens or closes a menu inside a menu. |
| <kbd>Esc</kbd> | Closes the menu; focus goes back to the button. |

The list is a `menu` of `menuitem`s; disabled items are skipped.

## Styling

| Part | Element | States |
|---|---|---|
| `menu-trigger` | `<button>`, or an item for a menu inside a menu | `data-state="open"` / `"closed"` |
| `menu-context-trigger` | `<div>` | |
| `menu-positioner` | `<div>` | |
| `menu-content` | `<div>` | `data-state`, `data-placement` |
| `menu-item` | `<div>`; also the checkbox and radio items | `data-highlighted`, `data-disabled`; `data-state="checked"` / `"unchecked"` on checkbox and radio items |
| `menu-item-indicator` | `<span>` | `data-state` |
| `menu-group`, `menu-group-label` | `<div>` | |
| `menu-separator` | `<div>` | |

## API

<!--@include: ../.generated/menu.md-->
