# Expand the Board Viewport

## Why

The current board is constrained by a fixed aspect ratio and a permanent sidebar. A larger map and a resizable viewport will give players room to navigate the map while keeping round information and actions close at hand.

## What Changes

- Let the board fill the available viewport and reclaim the sidebar's space when it is collapsed.
- Allow players to expand and collapse the round and actions sidebar with an always-visible toggle.
- Add plus and minus zoom controls at the bottom-left of the board.
- Pan the map by pressing and dragging anywhere on the canvas, including on a token. Keep taps and clicks available for token selection and movement destinations.
- Expand the demo map to 160 × 112 meters and open the view around the starting characters.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `game-board` gains a viewport-filling layout, a collapsible sidebar, a larger navigable map, and camera controls.

## Impact

The tactical screen, canvas renderer, and demo board dimensions will change. Pointer hit-testing and destination selection will use the same camera transform as rendering.
