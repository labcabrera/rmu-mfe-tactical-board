# Testing

This document describes how rmu-mfe-tactical-board is verified and how to run its checks. It is intended for developers working on the project.

## Strategy

The logic of the board is kept in pure modules, apart from the components that draw it, and those modules have unit tests: geometry, the camera, the scenery, the first deployment, the states of a movement, the distances of an attack, the round, the availability rules of the action bar, the action timeline and what a notice of the event streams asks to read again. The tests run in Node, without a browser.

Components, the canvas and the calls to the APIs have no automated tests. They are covered by the linter and the type checker, and behaviour is checked by hand in the browser, through the gateway of rmu-platform, with the dev server taking the place of the container. The HTTP client, the reader of the event streams and the components taken from rmu-react-shared-lib are tested in that library.

The contract of the module loaded from rmu-mfe-tactical is not checked by any tool: `src/types/remotes.d.ts` is written by hand, so a change in that module is verified in the browser.

## Test types

| Type | Scope | Location | Tooling |
| --- | --- | --- | --- |
| Static analysis | Lint rules, including that every visible text is translated | `src/` | ESLint |
| Type check | The whole source and the prototype, against the types of the shared library | `src/`, `prototype/` | TypeScript |
| Unit | The pure rule modules of the board | `src/**/*.test.ts`, beside the module each one tests | Vitest |

## Running the tests

| Command | What it runs |
| --- | --- |
| `pnpm run lint` | ESLint over `src`. It must report no errors. |
| `pnpm run typecheck` | `tsc --noEmit`. |
| `pnpm test` | The unit tests, once. |
| `pnpm exec vitest run <file>` | One test file. Add `-t "<name>"` for one test. |
| `pnpm run build` | The production bundle. |

The CI workflow runs the four of them: lint, type check, tests and build. The Makefile has no target for the checks.

`pnpm test` prints a warning about the format of `vitest.config.ts`, which is loaded as CommonJS. The tests run all the same.

## Test data

The tests build their data inline, as small objects in each test file. There is no `testdata/` directory and no fixture file. Manual checks use the data of the local stack of rmu-platform. The prototype has its own simulated game, in `prototype/mockGameClient.ts`.

## Quality criteria

The build fails on any lint error, on a type error, on a failing test and when the bundle does not build. Lint warnings do not fail it. No coverage threshold applies, and coverage is not measured.
