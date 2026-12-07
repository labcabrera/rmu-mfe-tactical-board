# Board Markers

## Why

The map does not say who can still act, who is in the middle of an action or who has already moved: that is only in the side list and in the panel of the selected token (workspace spec 109).

## What Changes

- A dot over each token in the action phases: green can act in the phase, amber is acting, blue is done in it with action points left in the round; none when nothing is left or the actor cannot act.
- A badge at the bottom right of each token: green may still move in the phase, grey has moved.
- One option for each in the View menu, both on by default.
- An actor declares one movement in a phase, normal or free, instead of one of each.

Out of scope: showing how many action points are left, live updates.

## Capabilities

### New Capabilities

- `board-markers`: the action and movement marks of the tokens.

### Modified Capabilities

- `board-movement`: one movement in a phase.

## Impact

- `src/round/round.ts` (`actionMarkers`, `movementMarkers`), `src/round/round.api.ts` (the ledger of action points), `src/board/GameBoard.tsx`, `src/pages/BoardSession.tsx`, `src/movement/movement.ts`.
- Locales `tactical-board_{en,es}.json` in `rmu-mfe-assets`.
