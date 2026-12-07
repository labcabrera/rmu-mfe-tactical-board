# RMU Tactical Board

The visual board of a tactical game of [RMU Engine](https://github.com/labcabrera/rmu-platform): a canvas with the tokens of the actors and the scenery, for tables that do not play with miniatures. It is a Module Federation remote (`tacticalBoard`, `./TacticalBoardApp`) that the shell mounts under `/tactical-board/games/:gameId`. The combat dashboard of `rmu-mfe-tactical` links to it.

The layout (board size, token positions and scenery) is stored by [`rmu-api-tactical-board`](https://github.com/labcabrera/rmu-api-tactical-board). The first time the game master opens the board of a game, every actor is deployed by sides and saved. The game master edits and saves the layout; the other participants see it read-only.

Above the map is the round header of the combat dashboard, rendered by `tactical/BoardCombat`: the round, the phase stepper, the order of the actors (name or initiative) and the buttons that roll the initiatives and start the next phase or round. Movement and combat are played on the board (workspace specs 106 and 107): selecting a token shows its action bar over the lower edge of the map (workspace spec 110), one icon button for each thing it can declare: a grey button says in its tooltip why it cannot, and a button with an action declared carries its state and opens it while it is not over. **Move** takes a click on the destination; an attack is declared without a target, which is chosen with a click on a token when the attack is opened. The availability rules of the bar mirror the palette of the combat dashboard (`src/actions/action-bar.ts`); keep them in step. Actions are resolved in the dialog of the combat dashboard, which gets from the board the distance to every other token. Those screens are not copied here: `rmu-mfe-tactical` exposes them through Module Federation as one module (`tactical/BoardCombat`: action palette, resolution dialog and the step buttons of the round) and the board loads it at runtime. The token covers the distance Tactical gives, in a straight line. Everything on the board is measured in feet. In the action phases each token carries its marks (workspace specs 109 and 114), each one an option of the view bar, the icon toggles over the upper left corner of the map: to its right one icon per action its actor has declared in the round, the icon of the type on a disc of the color of its state (orange declared, green ready, grey resolved, red failed; a warning when it has declared none; free movements have no icon; zoomed out, the row becomes one mark). The icons are the ones of the action bar, read from their SVG so the canvas can draw them (`src/actions/ActionIconShapes.tsx`). The actions of the selected actor are shown over the lower left corner as the phase timeline of the combat dashboard (`timelinePlacement` in `src/actions/action-stack.ts`, in step with `ActorActions` of `rmu-mfe-tactical`): a rectangle opens its action in the dialog of the dashboard, and one still open can be deleted. An actor moves once in a phase, with a normal or a free movement. A bar over each token shows the hit points it has left, also an option of the view bar, as is the label with its name. Selecting an actor with a ranged weapon draws the range bands of the weapon, each with its modifier to the attack. With a facing they cover only the front half of the actor. Each token has a facing, set with **Face…** and a click on the map or by moving, drawn as an arrowhead on its edge; with it the engagement zone shows the front (half the circle), the flanks (60 degrees each, amber) and the rear (60 degrees, red).

The repository also holds a **standalone prototype** with simulated data (`prototype/`), used to explore how players declare and resolve actions from the board. Only the development server serves it.

## Run locally

Use Node.js 24 and pnpm 10 (`corepack enable`). The shared lib is a sibling checkout (`../rmu-react-shared-lib`).

```sh
nvm use
make link-shared-lib     # builds the shared lib and installs the dependencies
cp .env.example .env
make start               # dev server on http://localhost:8086
```

- **Inside the shell**: with the `rmu-platform` stack running, `make mfe-dev s=tactical-board` in `rmu-platform` routes `/mfe/tactical-board/` to this dev server. Open a tactical game at http://localhost and use **Create board** or **Open board** in its combat dashboard.
- **Prototype**: open http://localhost:8086. Its canvas and editor texts come from the locales of `rmu-mfe-assets` (`RMU_MFE_ASSETS_URI`); without them it shows the keys.

`pnpm exec eslint src`, `pnpm typecheck`, `pnpm test` and `pnpm run build` are what CI runs. `make docker-build` builds the nginx image `labcabrera/rmu-mfe-tactical-board:local`.

## Layout

| Path | Contents |
|---|---|
| `src/App.tsx` | Root of the remote: routes inside the shell. |
| `src/pages/` | Board page (load, creation) and session (view, edit, save). |
| `src/board/` | Canvas, camera, scenery catalog, editor panel and the deployment by sides. Shared with the prototype. |
| `src/movement/` | Movement on the board: clients of Tactical and of the board movements, the panel and the loader of the remote form. |
| `src/api/` | Client of `rmu-api-tactical-board`. |
| `prototype/` | Standalone demo: mock game client, simulated round and movement. |
| `openspec/` | Specifications of the board and the prototype. |

Visible texts go through `t()` with the `tactical-board` namespace: `rmu-mfe-assets/locales/tactical-board_{en,es}.json`.

## Commits and releases

Use Conventional Commits on `develop` (commitlint through husky). `make create-release` releases `develop` to `master` with semantic-release.
