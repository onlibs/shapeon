# @shapeon/kit

A ready look for [Shapeon](https://shapeon.onlibs.dev) components: one CSS file that works with React, Vue and plain HTML, in light and dark mode, with colour themes.

```js
import '@shapeon/kit/kit.css'
```

```html
<html data-shapeon-mode="system" data-shapeon-theme="blue">
```

Every rule is in `@layer shapeon` and inside `:where()`, so your own classes win without `!important`. Change one token, such as `--shapeon-accent`, and the whole kit follows.
