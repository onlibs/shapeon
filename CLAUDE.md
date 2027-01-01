# Working on Shapeon

How Claude (or any coding agent) works in this repository. These rules live here, in git, so a fresh clone on any computer works the same way. Machine-local notes never replace them. When a rule changes, change it here in the same pull request.

Code, commits, pull requests and docs are in English. The maintainer writes in Uzbek; answer in simple Uzbek (Latin script).

## Setup

- Node 22.22.3 (`nvm use 22.22.3`) and pnpm. Run `nvm use` in every shell that runs pnpm.
- `pnpm install`, then `pnpm build` once: the API report and the size check read the built packages.
- The playground runs the packages from source. Its test pages are `playground/react.html` and `playground/vue.html`, with plain test styles. The kit's look is on `playground/kit.html`, a Vue page.

## Branches and pull requests

- One branch per task, off the current `dev`: `git fetch origin && git switch -c <type>/<task> origin/dev`.
- Pull requests target `dev`, never `main`. Never push to `dev` or `main`.
- When a piece of work is done and checked, commit, push and open the pull request without asking. Merging is the maintainer's job: never merge.
- Do clearly needed follow-ups without asking, such as what a review found or the next planned piece. Still ask before deleting data, about money or accounts, and for choices only the maintainer can make, such as names.
- Push over HTTPS and log to a file, so the exit code is not lost:
  `git push -u https://github.com/onlibs/shapeon.git <branch> > push.log 2>&1; echo $?`.
  Then `git fetch origin && git branch -u origin/<branch>`. An SSH push can be cut off while the pre-push hook runs. On macOS, wrap long runs in `caffeinate -dimsu`: WebKit tests cannot click while the display sleeps.
- Never use `--no-verify`.
- This repository has no CodeRabbit. After the pull request is open and its checks pass, end the report with "merge sizda".

### What never goes into a commit, a pull request or a comment

- **AI attribution:** no `Co-Authored-By` trailer naming an AI, no "Generated with" line, no mention of an AI as author.
- **Secrets and infrastructure:** no tokens, passwords or keys; no internal addresses, hostnames or server paths; no personal data. Describe the fact instead of quoting it.
- **Other projects:** Shapeon is a general, public library. Docs, code and plans never mention another project or company.

Before every commit and `gh pr create` or `gh pr edit`, scan the exact message or body for these.

## Before calling work done

1. List the edge cases first: empty, `null` and `undefined`; 0, negative and huge values; paste, IME and autofill; values from the server; loading, double clicks and errors. Handle each one.
2. **Security first.** Treat every input from outside as hostile: typed and pasted text, files, URLs, texts of a language, server data. Use no unsanitised HTML, let no `javascript:` links through, prevent prototype pollution, and bound the work a huge input can cause. Parsers get fuzz tests.
3. Run the gate:
   - `pnpm check`: lint, exports, types, unit tests, build, API report check, size.
   - `pnpm --filter "./docs" build` and `pnpm --filter "./docs" typecheck`.
   - `pnpm biome check --write <changed files>`, docs files included. A docs-only push does not run lint, but CI does.
4. After a public API change, run `pnpm build && node scripts/api-report.mjs` and commit `api/*.d.ts`.
5. **Size limits.** When a limit in `.size-limit.json` fails for a real reason, raise it to the measured size, rounded up to 0.01 kB. Say how much each entry grew in the pull request.
6. **Independent review.** For any change with logic in it, have a separate reviewer read the diff, given the task and the diff only, not your reasoning. Fix the real findings. Decline the wrong ones with a reason in the pull request.
7. **Prove each fix with a mutation.** Break the code on purpose: the test must fail on the mutation and pass with the fix. Put the mutations in the pull request.

## Tests

- **Locally, only the specs the change touches.** Run them from `playground/` with `pnpm exec playwright test tests/<spec>.ts`. After a fix, run only the failed tests (`--last-failed`). Do not run unrelated specs or the whole suite locally.
- **The full browser suite runs in GitHub CI,** split into parallel shards. The pull request's checks are the proof. On a CI failure, download that shard's trace, fix it, push, and re-run only the failed job.
- A full local run (`SHAPEON_PUSH_TESTS=full`) is only for doubts about macOS: CI runs WebKit on Linux.
- **Never edit `packages/*`, or run a mutation script, while a local e2e run is going.** The playground runs the packages from source, so Vite pushes the change into the pages under test: a Vue page mounts twice, and other pages reload. Unrelated tests then fail.
- Unit tests: `pnpm vitest run <file> -t <name>`.

## Failures journal

- Every failure of a test, check or push goes into `FAILURES.md`, even when a rerun passes. New entries go right after the section heading.
- Each entry has a status: Fixed, Cause found, Cause not found, or Environment. "Flaky" is not a cause: find the exact, proven one.
- Before rerunning a failed Playwright run, copy its logs and `playground/test-results` to `../.shapeon-failures/<date>-<name>/`, outside the repository. A rerun deletes the traces.
- Commit the journal with the branch of the work the failure came up in.

## How the library is built

- **Decisions** are numbered rules in `DESIGN.md`. Add a rule when a change decides something new.
- **The roadmap** is `docs/roadmap.md`, and **versioning** is `VERSIONING.md`: 0.x may change, and 1.x does not break its API.
- **Own code first:** as few outside dependencies as possible. Measure any new one and write down the tradeoff.
- **Everything replaceable:** every text, icon, loading state and empty state.
- **Texts:** every text comes from the texts provider, in English, Uzbek and Russian. Dates and numbers never depend on the browser's `Intl` data for those languages.
- **One core, thin adapters:** the framework-free core is in `packages/core`, with adapters for React and Vue. React and Vue render the same DOM, and `parity.spec.ts` checks it.
- **Each new component** brings:
  - its docs page, with `since: <minor>.0` in the frontmatter (the build fails without it);
  - a configurator schema where it helps;
  - tests in core and in both adapters;
  - kit styles;
  - a changeset.
  A big feature on an older component gets `<New since="…" />` on its section heading.
- New components ship only in a minor version.
