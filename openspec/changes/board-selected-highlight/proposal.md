## Why

With many tokens on the map, the accent edge of the selected one is not enough to find it at a glance.

## What Changes

- While a token is selected, the others are drawn in gray and darker. Their edge, in the color of the side, their name, health bar and action icons are dimmed; the rings of the targets and of the turn are not.
- The health bar sits closer to its token, and the action icons a little further from it.
- It does not apply while the layout is being edited.
- The area of a movement being placed is drawn over the tokens: at a creep it is smaller than the token and was hidden under it.
- While a token is selected only its melee zone is drawn, and it follows the token while a movement is placed.

## Impact

- Specs: `game-board`, `board-movement`.
- Code: `src/board/GameBoard.tsx`. The gray is a canvas blend, because Safari does not support `ctx.filter`.
