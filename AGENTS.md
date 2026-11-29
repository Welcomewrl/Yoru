## Development

Source conventions (headers, comments, config layering) live in [`CODE_STYLE.md`](CODE_STYLE.md). Run `npm run check:style` before committing.

When starting the dev server, use background mode:

```
astro dev --background
```

Manage the background server with `astro dev stop`, `astro dev status`, and `astro dev logs`.

## Temporary build outputs

- Verification builds must write under `.tmp/build-<task>/` (relative to the repo root) and be deleted when the verification is done.
- Never write scratch builds into `src/`, `public/` or the repo root: the user's dev server watches the project.
- `.tmp/` is git-ignored and (as of the dev-watch fix) ignored by Vite's watcher, so scratch output no longer restarts HMR.

## Git workflow

This repository is a single shared worktree: every team member commits to the current branch (`master`). Follow Conventional Commits and commit **frequently**.

### Message format

```
<type>(<scope>): <subject>

<optional body: why this change is needed>

Refs: tN
```

- `<type>`: `feat` | `fix` | `refactor` | `style` | `docs` | `chore` | `build` | `perf` | `test`.
- `<scope>`: `repo` | `deps` | `config` | `tokens` | `styles` | `layout` | `theme` | `nav` | `home` | `hero` | `post` | `math` | `toc` | `pages` | `inject` | `comments` | `motion` | `qa` | `docs`.
- `<subject>`: English, imperative mood, lowercase start, no trailing period, header (type + scope + subject) ≤ 72 chars.
- Body: explain *why* when the change is not self-evident; wrap lines at ~72 chars.
- Append `Refs: tN` with the AgentTeams task id whenever the commit belongs to a task.

### Granularity

Commit each logical unit, not each file save:

- after finishing one component, one token/material layer, one data-layer function group or one bug fix;
- at the latest before reporting a task as complete — the working tree of your own files must be clean;
- never a single giant commit for a whole task, and never a commit per trivial line edit.

### Shared-worktree rules

- Stage and commit only your own paths: `git add <paths>` then `git commit -m "<msg>" -- <paths>`.
- Never `git add -A` / `git add .` / `git commit -a` / `git reset --hard` / `git checkout -- .` / `git clean`, never amend or rebase another member's commits, never force-push.
- The only exception is the first baseline commit, which may stage the whole tree once.
- If git reports `index.lock`, wait ~2 seconds and retry (max 5 attempts). Never delete the lock file.
- Never commit generated output: `dist/`, `.astro/`, `node_modules/`, `.tmp/`, `.agent-teams/`.
- Do not rename or delete files owned by another task.

### Before committing

- Run `npm run build` (with `ASTRO_TELEMETRY_DISABLED=1`) when the change can affect the build.
- Leave the repository buildable; never knowingly commit a broken build.

## Documentation

Full documentation: https://docs.astro.build

Consult these guides before working on related tasks:

- [Adding pages, dynamic routes, or middleware](https://docs.astro.build/en/guides/routing/)
- [Working with Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Using React, Vue, Svelte, or other framework components](https://docs.astro.build/en/guides/framework-components/)
- [Adding or managing content](https://docs.astro.build/en/guides/content-collections/)
- [Adding styles or using UnoCSS](https://docs.astro.build/en/guides/styling/)
- [UnoCSS configuration and presets](https://unocss.dev/guide/)
- [Supporting multiple languages](https://docs.astro.build/en/guides/internationalization/)
