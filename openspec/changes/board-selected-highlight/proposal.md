## Why

With many tokens on the map, the accent edge of the selected one is not enough to find it at a glance.

## What Changes

- While a token is selected, the others are drawn in gray and darker. The edge keeps the color of the side, and the rings, the health bar and the action icons keep theirs.
- It does not apply while the layout is being edited.

## Impact

- Specs: `game-board`.
- Code: `src/board/GameBoard.tsx`. The gray is a canvas blend, because Safari does not support `ctx.filter`.
