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

For AI coding assistants there are the docs in one file, an MCP server and a skill with the rules of Shapeon. In Claude Code (2.1.275 or newer), the plugin brings the skill and the server:

```sh
/plugin install shapeon --marketplace onlibs/shapeon
```

For other assistants: [Working with AI](https://shapeon.onlibs.dev/guide/ai).

## Work on it

```sh
pnpm install   # also turns on the tests before each push (.githooks/pre-push)
pnpm dev       # http://localhost:5180: React and Vue side by side
pnpm check     # lint, types, unit tests, build, API report, sizes
pnpm e2e       # Chromium, Firefox, WebKit, and React 18
pnpm e2e:ssr   # built Next.js and Nuxt apps
pnpm pack:smoke   # after pnpm build: the packages as npm gets them, installed and loaded in Node
pnpm --filter docs dev   # the docs at http://localhost:5185
```

Before each push, `git push` runs `pnpm check` and the docs build; a push of docs alone runs the docs build. `SHAPEON_PUSH_TESTS=full git push` also runs the browser tests and the server rendering tests here, `SHAPEON_PUSH_TESTS=quiet git push` the same gently (two browsers at a time, at the lowest priority) for a busy computer, and `git push --no-verify` nothing. With the browser tests, on a Mac the computer and its display stay awake while they run, and a push from a locked screen stops at once (WebKit cannot click then). CI runs `pnpm check`, the docs build and the browser tests (Chromium, Firefox, WebKit, React 18, and the built Next.js and Nuxt apps) on every pull request, the browser tests in parallel parts. To run only the tests that failed last time: `pnpm --filter playground e2e:failed` (`e2e:failed:react18` when the React 18 run was the last).

A release is a pull request into `dev` that raises the version (`pnpm changeset version`); once it is merged, the Release workflow publishes it to npm without a token, makes its GitHub release, moves `main` to it and builds the docs from `main`. `main` is always the last version on npm, and so is the site; `dev` is where the work goes. VERSIONING.md says how.

Design: [DESIGN.md](DESIGN.md). Versions: [VERSIONING.md](VERSIONING.md). Security: [SECURITY.md](SECURITY.md).
