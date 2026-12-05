# Tasks

## 1. Board layout

- [x] 1.1 Make the tactical board fill the remaining viewport beneath the header.
- [x] 1.2 Add the sidebar toggle, keep round and action state across toggles, and support a scrollable panel on narrow screens.

## 2. Map and camera

- [x] 2.1 Enlarge the demo map to 160 × 112 meters and frame the starting characters on load.
- [x] 2.2 Add a bounded camera and use a shared transform for rendering and input. Preserve the camera focus across canvas resizes where bounds permit.
- [x] 2.3 Add the bottom-left plus and minus buttons with zoom limits.
- [x] 2.4 Implement drag-to-pan and distinguish it from selection and destination input, including gestures that start on a token.

## 3. Verification

- [x] 3.1 Verify the full-height board and sidebar behavior on wide and narrow viewports.
- [x] 3.2 Verify zoom limits, navigation to all map edges, and token selection and destination picking after changing the camera.
- [x] 3.3 Verify that panning and sidebar toggles preserve the current phase, selection, and movement declarations.
