<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/public/logo-horizontal-dark.svg">
  <img src="docs/public/logo-horizontal.svg" alt="Shapeon" width="360">
</picture>

# Shapeon

Headless, accessible UI components on one framework-free core. Adapters for React and Vue today render the same behaviour and the same DOM; more frameworks can follow on the same core.

> 0.x, on npm as `@shapeon/react` and `@shapeon/vue`. The API may change before 1.0.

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
pnpm install   # also turns on the tests before each push (.githooks/pre-push)
pnpm dev       # http://localhost:5180: React and Vue side by side
pnpm check     # lint, types, unit tests, build, API report, sizes
pnpm e2e       # Chromium, Firefox, WebKit, and React 18
pnpm e2e:ssr   # built Next.js and Nuxt apps
pnpm pack:smoke   # after pnpm build: the packages as npm gets them, installed and loaded in Node
pnpm --filter docs dev   # the docs at http://localhost:5184
```

Before each push, `git push` runs `pnpm check`, the docs build, the browser tests and the server rendering tests; a push of docs alone runs the docs build. `SHAPEON_PUSH_TESTS=quiet git push` runs the same tests gently (two browsers at a time, at the lowest priority) for a busy computer, and `git push --no-verify` nothing. On a Mac the computer and its display stay awake while they run, and a push from a locked screen stops at once (WebKit cannot click then). GitHub closes an SSH push that waits more than about five minutes for them: push over HTTPS, as the hook says. CI runs `pnpm check` on every push to a pull request, and the browser tests by hand or with the label `all browsers`.

A release is a pull request into `dev` that raises the version (`pnpm changeset version`); once it is merged, the Release workflow publishes it to npm without a token, makes its GitHub release, moves `main` to it and builds the docs from `main`. `main` is always the last version on npm, and so is the site; `dev` is where the work goes. VERSIONING.md says how.

Design: [DESIGN.md](DESIGN.md). Versions: [VERSIONING.md](VERSIONING.md). Security: [SECURITY.md](SECURITY.md).
