# Integrate With Shell

## Why

The board has to work on real tactical games: opened from the RMU shell by signed-in users, loading and saving the layout that `rmu-api-tactical-board` stores (workspace spec 105).

## What Changes

- Publish the board as a Module Federation remote (`tacticalBoard`, `./TacticalBoardApp`) that the shell mounts under `/tactical-board/games/:gameId`, with the shell's theme, session and language.
- Load the game and its board from the Tactical Board API, with tokens that show the actor's initials on the color of its side.
- Create the board of a game that has none: the game master gets every actor deployed by sides and saved.
- List the actors without a position and let the game master place them.
- Save the edited layout (dimensions, tokens and scenery) with optimistic concurrency. Other participants see the board read-only.
- Keep the demo with simulated data as a standalone prototype served only by the dev server.

Out of scope: declaring or resolving actions from the board, players moving their own tokens, live updates between browsers and actor portraits.

## Capabilities

### New Capabilities

- `game-board-session`: the board of a real tactical game inside the shell.

### Modified Capabilities

- `game-board`: the demo game is the standalone prototype of the dev server.

## Impact

Sources split into `src/` (the remote) and `prototype/` (the demo). The canvas, the camera and the editor panel take the board dimensions as input and their texts from the `tactical-board` locale namespace of `rmu-mfe-assets`. The repository adopts the template of the other RMU micro-frontends: webpack with Module Federation, runtime configuration, shared ESLint config, Docker image and Makefile.
