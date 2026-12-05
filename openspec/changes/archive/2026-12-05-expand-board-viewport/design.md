# Design

## Context

The prototype renders a 40 × 28 meter board on a canvas with a fixed aspect ratio. Its sidebar uses a dedicated column on desktop and sits below the board on narrow screens. Input coordinates currently assume that the full map is visible.

## Goals / Non-Goals

- Give the board the largest available area and keep round and action controls within reach.
- Keep camera navigation independent of movement declarations and token positions.
- Limit the change to the prototype's board layout and camera controls.

## Decisions

### Layout and sidebar

Give the app a viewport-height layout. The board fills the area below the header. The sidebar starts expanded and takes a column on wide screens. On narrow screens it opens over the board with its own scrolling area. Keep the toggle above the panel and reachable in both states. Resize the canvas when the board area changes and keep the camera's world-space focus when bounds permit.

### Map size and camera

Expand the board to 160 × 112 meters while keeping the 2-meter grid and the existing encounter as a starting area. Frame the starting characters at the initial scale. Keep one uniform map-to-screen transform based on camera center and zoom. Store token positions, declared destinations, and grid spacing in world units. Apply the same transform to drawing, token hit-testing, and destination picking.

Place the plus and minus buttons over the canvas in the bottom-left, away from the sidebar. Use a fixed zoom step with a minimum that shows the whole map and a maximum that still provides context around a token. Zoom around the center of the viewport. Clamp each camera axis to the map edges and center the map along an axis when it is smaller than the viewport.

### Pointer gestures

Capture the pointer when the player presses on the canvas. Start panning once the pointer moves beyond a small threshold measured in CSS pixels. Apply the pointer delta in world units at the current zoom. On release, treat gestures below the threshold as clicks or taps and use the existing selection or destination interaction. A drag and a canceled gesture never commit a click action. Apply identical gesture handling to the background and tokens.

## Risks / Trade-offs

- The larger world can make rendering more expensive. Size the canvas backing store to the visible area and draw grid lines and map details within the camera bounds.
- Pointer capture and movement thresholds need verification with a mouse and touch input, particularly when a drag crosses the edge of the canvas.
