# rmu-mfe-tactical-board

Micro frontend of RMU Engine for the visual board of a tactical game: a map with the tokens of the actors and the scenery.

## Overview

rmu-mfe-tactical-board draws a tactical game on a canvas, for tables that do not play with miniatures. The game master edits and saves the layout: the size of the board, the positions of the tokens and the scenery. Whoever acts in the game moves tokens, declares actions from an action bar over the map and resolves them, with everything measured in feet. The other participants see the board read-only, and what anyone does shows up for the rest by itself.

It is a Webpack Module Federation remote with no page of its own. [rmu-mfe-shell](https://github.com/labcabrera/rmu-mfe-shell) signs the user in, loads it at runtime and mounts it under `/tactical-board/games/:gameId`. The combat dashboard of [rmu-mfe-tactical](https://github.com/labcabrera/rmu-mfe-tactical) links to it, and the board loads from that project the screens that declare and resolve actions. The layout is stored by [rmu-api-tactical-board](https://github.com/labcabrera/rmu-api-tactical-board).

![System context](docs/diagrams/c4-context.svg)

Source of the diagram: [docs/diagrams/c4-context.puml](docs/diagrams/c4-context.puml). The project is part of [RMU Engine](https://github.com/labcabrera/rmu-platform).

The repository also holds a standalone prototype with simulated data, in `prototype/`, used to explore how actions are declared and resolved from the board. Only the dev server serves it.

## Getting started

Prerequisites:

- Node.js 24 (`nvm use`) and pnpm 10 through corepack (`corepack enable`).
- A checkout of [rmu-react-shared-lib](https://github.com/labcabrera/rmu-react-shared-lib) next to this one. The library is not published to a registry: `package.json` takes it from `../rmu-react-shared-lib`.
- Docker, to run the rest of RMU Engine from [rmu-platform](https://github.com/labcabrera/rmu-platform).

```bash
make link-shared-lib   # builds the library and installs the dependencies
make build             # production bundle in dist/
```

After a change in the library, build it again (`pnpm run build` in its checkout): this project picks it up through the link.

## Local development

`make help` lists every target. The Makefile only wraps pnpm, Docker and git.

The board is always seen inside the shell, through the gateway of rmu-platform at http://localhost. Start the stack there (`make up`), then choose how this remote is served:

| How | Commands |
| --- | --- |
| Dev server with hot reload | `cp .env.example .env`, `make start` here and `make mfe-dev s=tactical-board` in rmu-platform, which stops the container so the gateway routes `/mfe/tactical-board/` to port 8086. `make mfe-container s=tactical-board` goes back to the container. |
| Container built from this checkout | `make up-local p=rmu-mfe-tactical-board` in rmu-platform, which builds the image with the tag `local` and starts the stack with it. |

Open a tactical game at http://localhost and use **Create board** or **Open board** in its combat dashboard. The port of the dev server shows the prototype, not the board: open http://localhost:8086 for it. Its canvas and editor texts come from the translations of rmu-mfe-assets; without them it shows the keys.

`make docker-build` builds the image `labcabrera/rmu-mfe-tactical-board:local` on its own.

Visible text goes through `t()`: the linter rejects literal strings. The translations are in [rmu-mfe-assets](https://github.com/labcabrera/rmu-mfe-assets), in `locales/tactical-board_{en,es}.json`. The panel of the prototype is outside `src/` and keeps literal English text.

Behaviour changes follow the OpenSpec workflow of `openspec/`, described in [AGENTS.md](AGENTS.md). Commits follow Conventional Commits, checked by commitlint on commit.

## Configuration

No address is compiled into the bundle: the application reads its settings at runtime from `env-config.js`. Inside the shell, the configuration of the shell applies. The variables are described in [docs/architecture/configuration.md](docs/architecture/configuration.md), and `.env.example` has the local values.

## Testing

The rules of the board are pure modules with unit tests, run with Vitest. Components and API calls are covered by the static checks.

```bash
pnpm run lint        # ESLint, including untranslated text
pnpm run typecheck   # type check
pnpm test            # unit tests
make build           # the bundle builds
```

See [docs/development/testing.md](docs/development/testing.md).

## Documentation

Architecture, configuration, security, testing and deployment: [docs/](docs/index.md). What the board does is described in [docs/functional/tactical-board.md](docs/functional/tactical-board.md). Releases and images are described in [docs/deployment/deployment.md](docs/deployment/deployment.md).
