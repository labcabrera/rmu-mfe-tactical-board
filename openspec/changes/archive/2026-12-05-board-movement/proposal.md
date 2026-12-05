# Board Movement

## Why

Movement is the first action played on the board: the players want to point where a token goes and see it cover the distance the rules give (workspace spec 106).

## What Changes

- Declare a movement of the selected actor from the board by clicking its destination.
- Resolve it on the board with the movement form of the combat dashboard, loaded from `rmu-mfe-tactical` through Module Federation.
- Move the token the resolved distance in a straight line towards the destination, and store where it ended.
- Place on the board the movements resolved in the combat dashboard, which have no destination.
- Take a placed movement back.
- Draw the pending movements as arrows and the finished ones as trails.
- Work in feet, the unit of the rules: board size, grid, positions and distances.

Out of scope: obstacles, paths with waypoints, other actions, changing phase or round from the board and live updates.

## Capabilities

### New Capabilities

- `board-movement`: declaring, resolving and placing movement on the board.

### Modified Capabilities

- `game-board-session`: the board is measured in feet.

## Impact

New `src/movement/` (clients of Tactical and of the board movements, the panel and the loader of the remote form). `GameBoard` draws paths. The board session keeps its state across board changes instead of restarting on every version. The prototype data is converted to feet.
