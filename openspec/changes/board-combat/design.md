# Design

- One remote module (`tactical/BoardCombat`) instead of one per screen: each exposed module mounts its own `CombatProvider`, and three of them would load the combat three times. The board tells it what to open (`declare`, `actionId`) and where to render the step buttons (`stepsContainer`, a portal).
- The board never copies a rule. It gives distances; the dashboard decides what to do with them (sort the targets, warn of one out of reach, propose the range of a shot). A warning never blocks: positions on the board are approximate.
- Distances go from edge to edge of the tokens (decision 4), so two tokens that touch are at 0′. The engagement zone is drawn from the edge too, so that a target is in reach when the zone touches its token.
- Nothing about attacks is stored in `rmu-api-tactical-board`: the lines are drawn from the actions of Tactical and the current positions.
- The remote reports its changes (`onChanged`) and the board reads the round again; when the board changes the combat on its own (a movement declared with its button, the window back in focus) it bumps `refreshToken`. Only the board bumps it, so the two do not chase each other.
- A movement resolved in the dialog is placed by the page, not by the panel: `onActionChanged` arrives whatever token is selected.
- If the remote cannot be loaded the board keeps showing the layout and says where to declare and resolve.
