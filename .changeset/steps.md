---
"@shapeon/core": minor
"@shapeon/react": minor
"@shapeon/vue": minor
"@shapeon/kit": minor
---

New: Steps, the steps of a longer task such as a checkout. An ordered list where the open step has `aria-current="step"` and a step that is done says so after its label ("completed", `uz`: "bajarilgan", `ru`: "выполнен"); back and next buttons are named in the language of the texts ("Back" / "Next", `uz`: "Orqaga" / "Keyingi", `ru`: "Назад" / "Далее") and at either end say that they do nothing instead of dropping the focus. Steps are done in order by default; those done can always be opened again, and `linear={false}` opens any. Every content stays on the page, hidden while another step is open, so the fields of a form keep what was typed. `step` / `onStepChange` (`v-model`), `defaultStep`, `orientation`, `completed`, `actions={false}` for your own buttons; a step out of range is brought into it and a fraction is rounded down, so a value from a URL cannot break it. The simple `Steps`, parts, `useSteps`, and kit styles. Shapeon's own code, no new dependency.
