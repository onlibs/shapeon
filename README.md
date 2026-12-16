# Shapeon

Headless, accessible UI components for React and Vue. One core, the same behaviour and the same DOM in both.

> Prototype. Nothing is published yet, and everything may change.

```tsx
import { Select } from '@shapeon/react/select'

<Select label="City" items={cities} value={city} onValueChange={setCity} />
```

```vue
<Select v-model="city" label="City" :items="cities" />
```

## Work on it

```sh
pnpm install
pnpm dev       # http://localhost:5180: React and Vue side by side
pnpm check     # lint, types, unit tests, build, API report, sizes
pnpm e2e       # Chromium, Firefox, WebKit, and React 18
pnpm e2e:ssr   # built Next.js and Nuxt apps
```

Design: [DESIGN.md](DESIGN.md). Versions: [VERSIONING.md](VERSIONING.md).
