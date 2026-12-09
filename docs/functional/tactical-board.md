# The tactical board

This document describes what the board of a tactical game does: what users see on it and what they can do. It is intended for developers of the project and for whoever needs to understand its behaviour. How the code is organized is in [Architecture](../architecture/architecture.md).

## Overview

The board is a map of a tactical game, drawn on a canvas: a grid, the scenery and one token for each actor. It is optional and it is opened from the combat dashboard of rmu-mfe-tactical, with **Create board** or **Open board**. Its address is `/tactical-board/games/:gameId`.

Everything on the board is measured in feet. A new board is 500 by 350 feet with a grid of 5 feet. A token fills one square of 5 feet.

What a user can do follows the access the API answers for the game:

| Access | What the user can do |
| --- | --- |
| Manage | Edit and save the layout, and everything below. While the game is not finished. |
| Act | Declare, resolve and delete actions, place movements and set the facing of an actor. While the game is not finished. |
| Read | See the board and what the others do on it. |

## Opening a board

The first time whoever manages the game opens its board, every actor is deployed and the layout is saved. Each side forms up around the center of the board, facing it, in lines of five. Two sides face each other on the horizontal axis. An actor whose faction is in no side forms up with its faction. The color of a token is the one of its side.

A user who does not manage the game and opens a game without a board is told that the board has not been created yet.

## Screen

| Area | Contents |
| --- | --- |
| Header | Name of the game and the buttons to edit, refresh, go back to the combat dashboard and hide the side panel. |
| Round header | The round header of the combat dashboard, rendered by the module of rmu-mfe-tactical: the round, the phases, the order of the actors by name or by initiative, the state of the live updates, and the buttons that roll the initiatives and start the next phase or round. |
| Map | The canvas. It is moved by dragging, and zoomed with the wheel or with its two buttons. |
| View bar | Icon toggles over the upper left corner of the map, one for each thing the map can draw. |
| Lower edge of the map | For the selected actor: its actions of the round on the left, its action bar in the centre and its effects and penalties on the right. |
| Side panel | The actors with a movement to place, the actors on the board and the actors that are not on it. |

The view options are kept in the browser, so each user sees the map as they left it:

| Option | What it draws | On by default |
| --- | --- | --- |
| Engagement | The engagement zone of each actor, or only the one of the selected actor. | Yes |
| Paces | How far the selected actor gets in a phase at each pace. | Yes |
| Weapon ranges | The range bands of the ranged weapon of the selected actor. | Yes |
| Paths | The movements of the round. | Yes |
| Attacks | A line from each attacker to its target. | Yes |
| Images | The image of each actor inside its token. | No |
| Names | The label with the name of each token. | Yes |
| Action markers | The actions each actor has declared, beside its token. | Yes |
| Health | A bar over each token with the hit points it has left. | Yes |
| Effects | The gravest effect of each actor, on the edge of its token. | Yes |

A token carries one effect mark at most: first what keeps its actor from fighting as usual (stunned, prone, grappled), then what goes on taking from it (bleeding, fatigue). A pale dot on the mark says there are more. Penalties and minor effects have no mark. The tooltip of the token lists all of them. The order and the shapes are in `src/board/tokenEffects.ts`.

## Editing the layout

Whoever manages the game switches the board to edit mode. Nothing is stored until it is saved, and cancelling restores the stored layout.

- **Tokens** are dragged, or moved with the arrow keys. Deleting a token only takes it off the board: its actor stays in the game and is listed as not placed, from where it can be placed again with a click on the map.
- **Scenery** is chosen from a catalog by category (buildings, ruins, dungeon, furniture, nature and props) and placed with a click. A piece can be moved, resized, rotated, sent backward or forward, and deleted. Roads and floors lie under everything else.
- **Dimensions**: width, height and grid, in feet. Each side is at most 6000 feet and the grid cannot be larger than a side. What a smaller board leaves outside moves to its edge.

Saving sends the whole layout. If someone else saved the board meanwhile, the save is refused, the user is told and the board is loaded again. Scenery of a kind this version cannot draw is kept and saved back untouched.

## Tokens

A token shows, besides its name and color:

- Its facing, as an arrowhead on its edge, once it has one.
- A highlight when it is the turn of its actor in the phase, and a ring when it is the target of an open attack of the selected actor.
- That its actor is dead or unconscious. Such an actor has no health bar and no engagement zone.
- Its action marks, in the action phases of a game in progress. To the right of the token there is one icon for each action its actor has declared in the round: the icon of the action type on a disc of the color of its state. Orange is declared, green is ready, grey is resolved and red is failed. An actor that can act and has declared nothing gets a warning mark. Free movements have no icon. Zoomed out, the row becomes one mark. The pointer over the token lists the actions.

While a token is selected, the others are drawn in gray and dimmed, except for their rings.

With a facing, the engagement zone shows the front, which is half the circle, the two flanks of 60 degrees in amber, and the rear of 60 degrees in red. The range bands of a ranged weapon each show their modifier to the attack. With a facing they cover only the front half of the actor.

## Action bar

Selecting a token shows the action bar of its actor over the lower edge of the map, for users who act in the game. It has one icon button for each thing the actor can declare: movement, free movement, melee attack, ranged attack, dodge, draw and load, maneuver, perception, cast spell, facing, and **More**, which opens the whole action palette of the combat dashboard.

- A grey button says in its tooltip why it cannot be used: the game is not in an action phase, the token is not on the board, the actor is down or surprised or has no action points, it has already moved, it has no weapon of that kind, and so on.
- A button with an action declared carries the state of that action. While the action is not over, pressing the button opens it instead of declaring another.
- The availability rules mirror the action palette of the combat dashboard. They live in `src/actions/action-bar.ts` and must be kept in step with it. The API has the last word when the action is declared.

Facing is not an action of the round. **Face** waits for a click on the map and turns the actor towards it.

## Action timeline

The actions of the selected actor in the round are shown over the lower left corner of the map as the phase timeline of the combat dashboard: four phase columns, with each action as a rectangle from the phase it was declared in to the phase it ended in. Actions that share a phase go in different rows. A rectangle opens its action in the resolution dialog, and an action still open can be deleted. Deleting a movement takes its token back to where it started.

A resolved movement that is waiting to be placed has a button to end it where the token is, and the last placed movement of the actor has one to take it back.

The placement rules are in `timelinePlacement` of `src/actions/action-stack.ts` and must be kept in step with the timeline of rmu-mfe-tactical.

## Movement

1. A movement is declared from the action bar, like any other action, without saying where it goes.
2. It is resolved in the dialog of the combat dashboard, which gives the distance the actor covers.
3. The board selects the actor and draws a circle of that distance around its token. The token is dragged to where the movement ends, inside the circle. Its engagement zone follows it, so that the user sees which enemies it would reach from there.
4. The movement is drawn as a path. Undoing it in the action timeline takes the token back.

An actor moves once in a phase, with a normal or a free movement, and cannot declare another while one is waiting to be resolved or placed. The pace circles around the selected actor are a guide, computed from its base movement rate: the distance of a movement is always the one rmu-api-tactical gives.

## Combat

An attack is declared without a target. When it is opened to resolve it, the board asks for the target with a click on a token. The user can also choose it in the dialog instead. The dialog gets from the board the distance from the attacker to every other token, measured in feet between the edges of the tokens.

Actions are declared and resolved with the screens of the combat dashboard, loaded from rmu-mfe-tactical. When they cannot be loaded, the board still shows the layout and the round, and the action bar is disabled.

## Live updates

What other users do on the game or on its board shows up by itself, with a message in the lower right corner that says who did what. The board also reads everything again when its window gets the focus back. While the layout is being edited nothing is refreshed. See [Integrations](../architecture/integrations.md).

## Prototype

The repository holds a standalone prototype with simulated data, in `prototype/`. It shows a demo game with five characters on the same canvas and editor as the board, and walks through a simulated movement in each phase of a round. Its game client is a mock: it calls no API and needs no sign-in. Its own panel has literal English text, and the canvas and the editor take their texts from the translations of rmu-mfe-assets. Without them it shows the keys.

Only the dev server serves it, at its root. It is not part of the production bundle.
