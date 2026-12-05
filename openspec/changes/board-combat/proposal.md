# Board Combat

## Why

After movement, the players want to attack without leaving the board: see how far the target is, declare and resolve (workspace spec 107). The forms of combat are large and already exist in the combat dashboard.

## What Changes

- Declare any action of the selected actor with the action palette of the combat dashboard.
- Resolve any action, movement included, in the resolution dialog of the dashboard instead of the side panel.
- After declaring an attack, pick its target with a click on its token; the dialog opens with it.
- Give the dialog the distance from the attacker to every other actor, between the edges of the tokens.
- Draw the attacks of the round as lines, fade the tokens of the fallen and ring the targets of the selected actor.
- Take the step buttons of the round from the dashboard, with its list of the actions a step leaves behind.

`rmu-mfe-tactical` exposes all of it as one module, `tactical/BoardCombat`, over a single load of the combat. It replaces `tactical/MovementAction`.

Out of scope: distances checked by the API, flank and rear, cover and line of sight, areas of spells, live updates.

## Capabilities

### New Capabilities

- `board-combat`: declaring and resolving actions on the board, and what the board draws of the attacks.

### Modified Capabilities

- `board-movement`: a movement is resolved in the dialog; the engagement zone is measured from the edge of the token.

## Impact

- `src/combat/` (distances, attack lines, the remote), `src/movement/MovementPanel.tsx` (the actions of the actor), `src/pages/BoardSession.tsx`, `src/board/GameBoard.tsx`, `src/types/remotes.d.ts`.
- Removed: `src/movement/RemoteMovementAction.tsx`, `src/round/RoundControls.tsx`.
- Locales `tactical-board_{en,es}.json` in `rmu-mfe-assets`.
