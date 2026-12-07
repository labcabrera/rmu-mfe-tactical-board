# Architecture

This document describes how rmu-mfe-tactical-board is built: its architectural style, components, technology and dependencies. It is intended for developers and architects working on or reviewing the project.

## Overview

rmu-mfe-tactical-board is the part of the RMU Engine web application that shows a tactical game on a map. It draws the board of the game on a canvas, with one token for each actor and the scenery around them, for tables that do not play with miniatures. The game master edits and saves the layout. Whoever acts in the game moves tokens, declares actions and resolves them from the board. What the board does is described in [The tactical board](../functional/tactical-board.md).

The board is optional. The game itself, its rounds and its actions belong to rmu-api-tactical and are played in the combat dashboard of rmu-mfe-tactical, which links to the board. The board adds where everything is: the layout is stored by rmu-api-tactical-board. Distances are in feet, the unit of the rules.

It is a micro frontend: it has no page of its own. The host application, rmu-mfe-shell, signs the user in, loads this project at runtime and mounts it under the `/tactical-board` route.

The repository also holds a standalone prototype with simulated data, in `prototype/`. It is used to explore how actions are declared and resolved from a board. Only the dev server serves it: it is not part of the production bundle.

## Architectural style

The project is a Module Federation remote. Webpack builds it as the container `tacticalBoard`, with the entry file `tactical-board-app.js`, which exposes one module, `./TacticalBoardApp`: the React application of `src/App.tsx`. The shell declares the remote and renders that module inside its own layout and router. The application has one route, `/games/:gameId`, so the board of a game is at `/tactical-board/games/:gameId`.

React, React DOM, React Router, MUI, Emotion, the OIDC client, i18next and React Query are shared singletons: the remote uses the copies the shell has loaded, so their versions must stay compatible with those of the shell.

The remote is also a consumer of another remote. The screens that declare and resolve actions are not copied here: rmu-mfe-tactical exposes them as one module, `tactical/BoardCombat`, with the round header, the action palette and the resolution dialog of its combat dashboard, and the board loads it at runtime. Inside the shell the container `tactical` is usually loaded already and is used as it is. Otherwise the board loads `tactical-app.js` from the address in `RMU_MFE_TACTICAL_PUBLIC_PATH`. Module Federation does not check the contract of that module at build time: its props are declared by hand in `src/types/remotes.d.ts` and must be kept in step with rmu-mfe-tactical. When the module cannot be loaded, the board keeps showing the layout and disables what needs it.

Rule resolution stays in the APIs. The code of the board holds only what it needs to draw and to decide what to offer: geometry, the camera, the first deployment, and availability rules that mirror those of the combat dashboard. Those rules are pure modules, each with its unit tests, and the API has the last word when an action is declared.

Changes made by other users arrive through two server-sent event streams, one of the game and one of its board. A notice carries no data: the board reads again through REST what the notice touches.

Inside the remote the code is organized by concern, one folder of `src/` each:

| Path | Contents |
| --- | --- |
| `src/App.tsx` | Root of the remote: its routes inside the shell. |
| `src/pages/` | The board page, which loads the game and creates the first layout, and the session, which holds the view, the editor and the save. |
| `src/board/` | Canvas, camera, geometry, scenery catalog, editor panel, view options and the deployment by sides. Shared with the prototype: it holds no demo data and no API call. |
| `src/actions/` | Action bar of the selected actor, its phase timeline and the action icons drawn on the canvas. |
| `src/round/` | What the board reads of the round: actors, initiatives, actions and profiles. |
| `src/movement/` | Movement on the board: the panel, the states of a movement and the calls that declare and place it. |
| `src/combat/` | Loader of `tactical/BoardCombat` and what the layout adds to an attack: distances, targets and lines. |
| `src/live/` | Addresses of the event streams and what a burst of notices asks to read again. |
| `src/api/` | Client and types of rmu-api-tactical-board. |
| `src/types/remotes.d.ts` | Contract of the module consumed from rmu-mfe-tactical. |
| `prototype/` | Standalone demo: mock game client, simulated round and movement. |
| `openspec/` | Specifications of the board and the prototype, and the changes that produced them. |

UI components, the HTTP client, the reader of the event streams, access to the other APIs and translations come from rmu-react-shared-lib. That library is not published to a registry: `package.json` takes it from the sibling checkout, and it is compiled into the bundle of this remote.

## Context

![C4 context](../diagrams/c4-context.svg)

Source: [c4-context.puml](../diagrams/c4-context.puml). The user opens RMU Engine in the shell, which loads this remote. From the browser, the remote loads the combat screens of rmu-mfe-tactical, calls the RMU APIs with the access token of the user and loads images and translations from rmu-mfe-assets.

## Components

![C4 components](../diagrams/c4-component.svg)

Source: [c4-component.puml](../diagrams/c4-component.puml).

| Component | Responsibility |
| --- | --- |
| Remote entry | Exposes the application to the shell as `tacticalBoard/TacticalBoardApp`. |
| Application and routes | Maps `/tactical-board/games/:gameId` to the board page, loaded on demand. |
| Board page and session | Loads the game and its layout, creates the first layout, and holds the view, the editor and the save. |
| Board canvas | Draws the map, the scenery and the tokens. Camera, selection and the layout editor. Shared with the prototype. |
| Actions and round | Action bar, action timeline, marks on the tokens, movement and the distances of an attack. |
| Remote combat loader | Loads `tactical/BoardCombat` at runtime and keeps the board working when it is missing. |
| Live updates | Listens to the event streams of the game and of the board and says what to read again. |
| API clients | Calls of rmu-api-tactical-board and rmu-api-tactical written in this project. |
| Shared library | HTTP client, event stream reader, API clients, UI components and translation helpers, bundled into the remote. |
| Prototype | Standalone demo with simulated data. Served only by the dev server. |

## Technology stack

| Technology | Version | Purpose |
| --- | --- | --- |
| TypeScript | 6 | Language. |
| React | 19 | UI library. |
| MUI | 9 | Component library and theme. |
| Canvas 2D | Browser API | Drawing of the map, the scenery and the tokens. |
| React Router | 7 | Routes inside the remote. |
| React Query | 5 | Shared with the shell and used by the shared library. |
| i18next | 27 | Translations, English and Spanish. |
| Webpack | 5 | Build and Module Federation. |
| SWC | 1 | TypeScript and JSX compilation. |
| Vitest | 5 | Unit tests. |
| pnpm | 10 | Package manager. |
| Node.js | 24 | Build runtime. |
| nginx | 1.27 | Serves the built files in the container image. |

## External dependencies

| Dependency | Type | Purpose | Reference |
| --- | --- | --- | --- |
| rmu-mfe-shell | Host application | Signs the user in, provides the layout, the theme and the runtime configuration, and mounts the remote. | [Deployment](../deployment/deployment.md) |
| rmu-mfe-tactical | Remote module | Exposes `tactical/BoardCombat`: round header, action palette and resolution dialog. Its combat dashboard links to the board. | [Integrations](integrations.md) |
| rmu-react-shared-lib | Library | UI components, HTTP client, event stream reader and API clients. | [Testing](../development/testing.md) |
| rmu-mfe-assets | Static files | Images and translations. | [Configuration](configuration.md) |
| rmu-api-tactical-board, rmu-api-tactical, rmu-api-strategic, rmu-api-npcs | REST APIs and event streams | Layout, game and round, characters and members, NPCs. | [Integrations](integrations.md) |
| Keycloak | Identity provider | Issues the access token, through the shell. | [Security](security.md) |

## Related decisions

How the frontends of RMU Engine are split and served is described in `docs/architecture/frontends.adoc` of rmu-platform. The project has no architectural decision records under `docs/adr/`. Its interface and technology decisions are recorded with the OpenSpec workflow: the current specifications are in `openspec/specs/` and each change, with its proposal and design, in `openspec/changes/`. `AGENTS.md` describes that workflow.
