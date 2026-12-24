---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: PasswordInput, a password input with a button that shows it as text. The simple form is written as its `<input>` and works like an `Input`: in a `Field` (label, hint, error), in a form, with `value` / `onValueChange` or `v-model`; `autoComplete` is `current-password` unless you give `new-password`. The button is named "Show password" / "Hide password" in the language of the texts (`uz`: "Parolni ko‘rsatish", "Parolni yashirish"; `ru`: "Показать пароль", "Скрыть пароль"), points at the input, and leaves the focus in the input after a click. The password is hidden again when its form is sent or reset, and has `spellcheck="false"`, so a browser that checks spelling online does not get it while it shows. `visible` / `onVisibleChange` (`v-model:visible`), parts, `usePasswordInput`, `hideOnFormEnd` for your own markup, and kit styles with an eye icon. No new dependency.
