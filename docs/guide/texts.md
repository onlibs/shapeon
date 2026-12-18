---
description: Put every component in Uzbek, Russian or your own words from one place. Dates, numbers and sizes follow the language, the same in every browser and on the server.
---

# Texts and languages

Components say some words on their own: the names of buttons (`Open calendar`), messages for screen readers (`No results`), the reasons for a refused file. They are in English until you give a language, once, for the whole app.

<Demo name="texts-basic" />

::: code-group

<<< @/snippets/texts-basic.tsx [React]

<<< @/snippets/texts-basic.vue [Vue]

:::

## One language for the whole app

Put `ShapeonProvider` around the app with a language: `uz` (Uzbek, Latin script), `ru` (Russian) or `en` (English, the default).

::: code-group

```tsx [React]
import { ShapeonProvider, uz } from '@shapeon/react/texts'

<ShapeonProvider texts={uz}>
  <App />
</ShapeonProvider>
```

```vue [Vue]
<script setup lang="ts">
import { ShapeonProvider, uz } from '@shapeon/vue/texts'
</script>

<template>
  <ShapeonProvider :texts="uz">
    <RouterView />
  </ShapeonProvider>
</template>
```

:::

A language also sets `locale`: how dates, numbers and file sizes are written. `locale` on the provider changes only that, such as `uz` words with `ru-RU` dates and numbers. `locale` alone gives no words: for Uzbek dates in every browser, give `texts={uz}`.

## Some words of your own

Give only the words you want changed; the others stay. They go over the language above them, so a provider inside another changes only part of a page.

::: code-group

```tsx [React]
<ShapeonProvider texts={uz}>
  <ShapeonProvider texts={{ fileUpload: { choose: () => 'rasm tanlang' } }}>
    <PhotoForm />
  </ShapeonProvider>
</ShapeonProvider>
```

```vue [Vue]
<ShapeonProvider :texts="uz">
  <ShapeonProvider :texts="{ fileUpload: { choose: () => 'rasm tanlang' } }">
    <PhotoForm />
  </ShapeonProvider>
</ShapeonProvider>
```

:::

A prop of one component wins over both, as before: `triggerLabel`, `emptyLabel`, `previousLabel` and the like. Use props for words of one place, and the provider for words of the app.

Words with a number in them are functions, so each language can say them its own way: `results: (count) => ...` gives `1 результат`, `2 результата`, `5 результатов` in Russian. The type `Texts` lists every word, with what it is for.

## Dates in every browser

Browsers do not know every language equally. Chromium, the engine of Chrome, Edge and Yandex Browser, has no Uzbek dates: it writes the months as `M12` and the days in English. Russian is written `пт` in one browser and `Пт` in another. A server can write a date unlike the browser, and the page then changes when it loads.

So the `uz` and `ru` languages carry their own calendar: the names of the months and days, the heading of a month and the shape of a typed day. A date picker in these languages is the same in every browser and on the server:

| | `uz` | `ru` |
|---|---|---|
| A typed day | `18.12.2026` | `18.12.2026` |
| An empty input | `kk.oo.yyyy` | `дд.мм.гггг` |
| A month | `Dekabr 2026` | `Декабрь 2026` |
| The week starts on | Monday (`Du`) | Monday (`Пн`) |

Your own language can carry a calendar too, in `datePicker.words`. Without one, the browser's `Intl` names the months and days, which works well for languages that every browser knows, such as English or German.

A date picker with its own `locale` of another language, such as `locale="de"` inside Uzbek words, takes German dates from the browser and keeps the Uzbek words for its buttons.

## Numbers in every browser

Chromium writes Uzbek numbers as English ones, `1,234.5`, and can read `1234,5` as 12345. So the `uz` and `ru` languages carry their own numbers too (`number`): the decimal comma, a space between thousands, the percent and the names of money and sizes. A NumberInput with a format and a file size are written and read by Shapeon with them:

| | `uz` | `ru` |
|---|---|---|
| A sum | `1 234 567,50 so‘m` | `1 234 567,50 сум` |
| A percent | `12,5%` | `12,5 %` |
| A size | `1,5 MB` | `1,5 МБ` |

Typed `1234,5` and `1234.5` are both 1234.5. A text that could mean two numbers, such as `1,234.5`, is not read at all. A component with a `locale` of another language takes its numbers from the browser.

## Without a framework

The languages are plain objects in `@shapeon/core` (`en`, `uz`, `ru`), with `withTexts(base, words)` to put words over a language. A future adapter for another framework takes them as they are.
