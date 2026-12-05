# Design

## Decisions

- Tactical owns every rule. The board never computes a distance or a pace: it declares the action, shows the remote form and reads `movement.calculated.distance` of the resolved action.
- The movement form is not copied. `rmu-mfe-tactical` exposes `./MovementAction`, and the board loads it at runtime from `RMU_MFE_TACTICAL_PUBLIC_PATH`, reusing the container the shell already loaded. If it cannot be loaded, the panel says so and links to the combat dashboard. Its props are declared by hand in `src/types/remotes.d.ts`.
- The board API stores, per movement action, where it started, its destination and where it ended. These writes take no version, so two participants moving different tokens do not conflict; the editor of the layout still does.
- The token lands `distance` feet from where the movement started, on the line to the destination, or on the destination when it is closer. A movement resolved without distance is removed from the board.
- A movement resolved in the dashboard has no destination: the board draws a circle of its distance around the token and the click gives the direction.
- While a destination is being chosen for a new movement, the circle shows the base movement rate of the actor as a reference. The real reach depends on the pace chosen in the form.
- The session no longer restarts when the stored board changes: it shows the stored layout whenever it is not editing.
- Board units become feet: one unit is drawn at 7.62 px, so everything keeps its physical size, and a token is 5' wide.
