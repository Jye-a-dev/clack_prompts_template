# AGENTS.md

Production-ready TypeScript CLI template using `@clack/prompts`, `node:util` `parseArgs`, `zod`, and `tsup`.

## Architecture & Rules

- **Entry & Routing**: `src/main.ts` parses global flags with `node:util` `parseArgs`, handles `SIGINT` (exit `130`), invalid CLI usage (exit `2`), and dispatches to `src/commands/<name>/command.ts`.
- **Command Hybrid**: Each command in `src/commands/<name>/` is split into `command.ts` (CLI args + prompts + output), `schemas.ts` (Zod validation), and `services.ts` (pure business logic).
- **No `process.exit()` in Services**: `services.ts` must never call `process.exit()`; throw typed errors and let `src/main.ts` map them to exit codes.
- **Streams & Piping**: All `@clack/prompts` and `spinner()` calls MUST target `output: process.stderr`. `process.stdout` is reserved strictly for primary output (`--json`, completion scripts).
- **Non-Interactive & CI**: Bypass prompts automatically when `--yes`, `--no-input`, `--json`, or `CI=true` is active.
- **Colors**: Respect `NO_COLOR=1` and non-TTY streams via `src/lib/printer.ts`.
- **Config Precedence**: `CLI flags > OS env / .env > .clackclirc.json / config.json > defaults` (validated fail-fast in `src/config/env.ts`).

## Quality Gates

- `npm run type-check` (`tsc --noEmit`, `strict: true`, `noUncheckedIndexedAccess: true`)
- `npm run lint` (ESLint v9 flat config)
- `npm run format` (Prettier)
- `npm run build` (`tsup` ESM bundle with `#!/usr/bin/env node`)
- `npm test` (Vitest integration tests against built `dist/main.js`)
- Conventional Commits enforced via `husky` + `commitlint`.
