# Design

## Context

The local shell uses Node.js 24, pnpm 10.32.1, TypeScript 6, Webpack 5 with SWC, React 19, and MUI 9 with Emotion. Its Module Federation configuration shares React, React DOM, MUI, and Emotion as singletons with the versions declared in its `package.json`.

The tactical API distinguishes `phase_1` through `phase_4` from `declare_initiative` and `upkeep`. Total initiative is part of each participant's round state. The live movement contract includes the base movement rate and maximum pace, among other fields. The prototype consumes precomputed movement rates for each pace.

## Goals / Non-Goals

- Run the application independently, with a board and round panel that share character selection.
- Support replacing mock data and resolution with live adapters in a later change.
- Defer remote registration in the shell, authentication, persistence, multiplayer, and full Rolemaster rules resolution.

## Decisions

### Frontend Foundation

Use Node.js 24, pnpm 10.32.1, React 19, React DOM 19, MUI 9, Emotion, TypeScript 6, and Webpack 5 with SWC. During implementation, align the React, React DOM, MUI, and Emotion version ranges with the local shell's manifest. Document the development and build commands.

Keep the standalone bootstrap and its providers in `src/app/`. The tactical screen will be an importable React component in `src/features/tactical/`, alongside the board, round panel, and game data contract. The entry point will only mount the application. This separation allows the screen to be exposed once shell integration is defined.

### Mock API Contract

- The client provides asynchronous operations to list a game's characters, read the initial round, and resolve a move. The first implementation returns local data and is injected from the standalone bootstrap. Components use the same contract with either data provider.
- The character list includes `id`, `name`, `imageUrl`, and `paces`. Each pace has an identifier, a label, and a movement rate in meters per phase. The initial round includes the round number, active phase, and each participant's total initiative and starting position, keyed by character ID.
- A declaration records the phase, character, selected pace, and destination. The simulator accepts the declared move and returns either a confirmed position or a reason for rejection. The demo compares the straight-line distance with the distance allowed at that pace for one phase. Positions use board meters, which the canvas converts to pixels for drawing and destination selection.
- The simulator supplies precomputed initiative. The panel sorts participants for reference, and users can try the flow with any selected token. Stable tie ordering and movement range validation are demo conventions.

### Interaction and State

The HTML canvas draws the tokens, selection highlight, and destination preview. React holds the selection and round state. MUI presents initiative, the active phase, declaration and execution controls, and loading or error messages.

Each declaration belongs to its phase. While a move is being resolved, the interface prevents a duplicate submission and disables phase closure. Confirmed positions carry forward to later phases. After a rejection, the declaration remains available for correction or cancellation. Closing phase 4 ends the demo round.

## Risks / Trade-offs

- The mock data combines information that the live APIs represent with separate models. Future integration will map those models to the screen's contract.
- Board coordinates must stay stable when the canvas resizes. Rendering and pointer input will use the same transformation between board and screen coordinates.
