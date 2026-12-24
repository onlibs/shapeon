---
description: A password input with a button that shows it as text. Works in a Field and a form like an Input, names its button in the language of the texts, and hides the password again when the form is sent or reset.
---

# PasswordInput

A password input with a button that shows it as text.

<Demo name="password-input-basic" />

::: code-group

<<< @/snippets/password-input-basic.tsx [React]

<<< @/snippets/password-input-basic.vue [Vue]

:::

## When to use

Use `PasswordInput` wherever a password is typed: signing in, making a new one, confirming an action. Seeing what was typed helps on a phone and with long passwords; the button lets people check it without typing it twice.

## Examples

### The simple form

The simple `PasswordInput` is written as its `<input>`: `name`, `value`, `defaultValue`, `onValueChange` (`v-model` in Vue), `required`, `minLength` and the other attributes go to the input, as with an [Input](./input). Its name comes from a `Field`; outside one, give it an `aria-label`.

`autoComplete` is `current-password` unless you give `new-password`, for a password that is being made: password managers then offer to fill it in, or to make one up.

### Showing it from code

`visible` and `onVisibleChange` (`v-model:visible` in Vue) control whether it shows as text; `defaultVisible` sets it at first.

### Your own button

In the parts, `PasswordInputToggle` is the button. Left empty, the kit draws an eye, crossed out while the password shows; give it your own icon as its content. Its name comes from the texts, so an icon needs nothing more.

::: code-group

```tsx [React]
<PasswordInputRoot>
  <PasswordInputInput name="password" />
  <PasswordInputToggle>
    <EyeIcon />
  </PasswordInputToggle>
</PasswordInputRoot>
```

```vue [Vue]
<PasswordInputRoot>
  <PasswordInputInput name="password" />
  <PasswordInputToggle>
    <EyeIcon />
  </PasswordInputToggle>
</PasswordInputRoot>
```

:::

### Safety

- The password is hidden again when its form is sent or reset, so it does not stay on the screen.
- It has `spellcheck="false"`: a browser that checks spelling online does not get the text while it shows. It has no capital at its start and no corrections either.
- Showing it only changes the `type` of the input: the value stays in the input, as typed.

## Accessibility

| Key | Does |
|---|---|
| <kbd>Tab</kbd> | From the input to its button. |
| <kbd>Enter</kbd>, <kbd>Space</kbd> | On the button: shows or hides the password; focus stays on the button. |

The button is named "Show password" or "Hide password" in the language of the texts (`uz`: "Parolni ko‘rsatish", "Parolni yashirish"; `ru`: "Показать пароль", "Скрыть пароль") and points at the input with `aria-controls`. A click with the pointer leaves the focus in the input, so typing goes on.

## Styling

| Part | Element | States |
|---|---|---|
| `password-input-root` | `<div>` | `data-state="visible"` / `"hidden"`, `data-disabled` |
| `password-input-input` | `<input>`, also `input` | `data-state`, `data-invalid`, `data-disabled` |
| `password-input-toggle` | `<button>` | `data-state` |

## API

<!--@include: ../.generated/password-input.md-->
