# SvelteKit App Starter

A signed-in app shell (sidebar, header, theme switcher, and login page) with SvelteKit, Svelte, TypeScript, Tailwind CSS, neutral shadcn-svelte UI primitives, ESLint, Prettier, Vitest, and Playwright. Async components and remote functions are enabled; their usage conventions and examples live in `agent-docs/`. These settings remain in place during dependency refreshes and can be updated manually as the features evolve. Postgres is accessed through Drizzle, and better-auth provides Google sign-in. Hosting is not configured yet.

## Local setup

Requires Docker. The app's display name is set in `src/lib/app-name.ts`.

1. Run `bun install`, then copy `.env.example` to `.env` and fill it in. The file explains each value.
2. In Google Cloud Console, create a **Web application** OAuth client with the redirect URI `http://localhost:5173/api/auth/callback/google`, and put its ID and secret in `.env`.
3. Start and migrate the database, then run the app:

```sh
bun run db:up
bun run db:migrate
bun run dev
```

Open the app at `http://localhost:5173`; sign-in does not work from another hostname or port.

After editing `src/lib/server/db/schema.ts`, run `bun run db:generate`, review the SQL in `drizzle/`, and run `bun run db:migrate`. `bun run db:studio` opens a data browser.

<!-- starter-only -->

## Create a project

Use stable Bun 1.3.14 or newer, Node 22.13 or newer, Git, and Docker with Compose. Prefer a currently supported Node LTS release. The creator checks the minimum runtime versions; future dependency upgrades may require newer runtimes.

With Docker running, from this directory:

```sh
bun run create-project ../my-app
```

The destination must be new, outside the starter, and use at most 50 lowercase letters, numbers, and hyphens. The script copies source and tooling, and excludes Git history, dependencies, build output, environment files other than `.env.example`, task records, and the creator itself.

The directory name sets the package name, display name (`my-app` becomes "My App"), Compose project, and database names. Each project also gets its own Postgres port, derived from its name, so several can run at once. If two projects ever pick the same port, change it in `compose.yaml`, `.env.example`, `.env`, and `tests/test-env.ts`.

The script then updates dependencies, downloads Chromium, starts the project's Postgres container, runs validation, and initializes a local Git repository on `main`. It creates no commit or remote and never pushes. Network access is needed for the downloads. The container keeps running; stop it with `docker compose down`.

Afterwards, follow [Local setup](#local-setup) in the new project, starting with `.env`. The home page deliberately remains a generic placeholder, and Notes is a removable example; see [Example feature](agent-docs/feature-pattern.md#example-feature). Customize its title, description, and content when starting the app.

When moving or renaming anything that contains the starter's name, database, or port, update `identityFiles` in `scripts/create-project.mjs`.

<!-- /starter-only -->

## Refresh dependencies

With Docker running:

```sh
bun run refresh
```

This updates direct dependencies to their latest releases (including new majors), except TypeScript, records the Bun version used, rejects prerelease version ranges, installs the test browser, starts the local database, and validates. Set `TEST_DATABASE_URL` to test against another Postgres server instead of Docker; the database name must end in `_test`, and it is recreated on every run. The registry's `latest` tag is the update target; it is not a guarantee of compatibility or stability. Review peer-dependency warnings and release migration notes. Transitive packages remain subject to their parents' dependency ranges.

An unsuccessful refresh exits with an error and leaves the files available for fixes. Resolve migration or runtime requirements and rerun `bun run validate`. After a successful refresh, review and commit `package.json` and `bun.lock` together. Keep the lockfile as the reproducible baseline; ordinary `bun install` is not the refresh workflow.

A package update does not update copied UI component source, project configuration, or agent skills. Review those separately when upstream conventions change.

## Validation

```sh
bun install --frozen-lockfile
bunx playwright install chromium
bun run validate
```

Validation needs the local database running (`bun run db:up`). Browser tests recreate a separate `sveltekit_app_starter_test` database and never touch development data.

Validation runs type checking, formatting/lint checks, unit tests, and a browser smoke test against a production build. The home-page smoke test verifies the response, title, heading, and browser errors; update it when you customize the page.

`bun run build` builds separately. Choose a deployment adapter when you choose hosting; adapter-auto is retained as the starting point.

## Current compatibility constraint

TypeScript stays within `^6.0.3`: TypeScript 7.0.2 removes the `ts.sys` API used by the current SvelteKit configuration loader. The refresh script updates TypeScript within its declared range and excludes it from major upgrades. Once SvelteKit and the lint/check tooling support TypeScript 7, remove that exception in `scripts/refresh.mjs` and validate the upgrade. Other packages still target `latest`.
