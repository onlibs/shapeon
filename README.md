# Shapeon

Headless, accessible UI components on one framework-free core. Adapters for React and Vue today render the same behaviour and the same DOM; more frameworks can follow on the same core.

> 0.x. Nothing is on npm yet, and everything may change before 1.0.

Docs: https://shapeon.onlibs.dev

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
pnpm --filter docs dev   # the docs at http://localhost:5184
```

Design: [DESIGN.md](DESIGN.md). Versions: [VERSIONING.md](VERSIONING.md).
