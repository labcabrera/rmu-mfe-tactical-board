# Design

## Decisions

- Share the canvas (`GameBoard`), the camera, the scenery catalog and the editor panel between the remote and the prototype. They receive the board dimensions and generic tokens (`id`, `name`, `position`, optional image and color), so neither depends on the demo data.
- Keep the simulated round and movement panel in `prototype/`. The remote shows the real round and phase read-only until a later change connects actions to the Tactical API.
- Edit a local copy of the layout and send it on Save as one `PATCH` with the three layout fields and the loaded `version`. A `version-conflict` reloads the stored board and tells the user. Cancel restores the loaded layout.
- Compute the first deployment in the client: sides form up around the center of the board, facing it, in lines of five. The API validates the result; it needs no endpoint for it. Sides come from the Tactical API, because the board projection only has the faction of each actor.
- Deleting a token removes its position. The actor stays in the game and goes back to the "Not placed" list.
- Keep scenery of a kind the catalog does not know and save it back untouched, so an older client does not delete what a newer one placed.
- Reload the board when the window gets the focus back, never while editing.
- Measure the top of the board container to fill the window below the shell header, whatever its height.
