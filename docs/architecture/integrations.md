# Integrations

This document describes the external APIs rmu-mfe-tactical-board consumes. It is intended for developers of the project and of the APIs it calls.

## Overview

The remote calls the RMU APIs from the browser, with synchronous REST requests through the gateway. Every request carries the access token of the signed-in user and the `X-RMU-Client` header, which identifies the browser tab. A `401` triggers one silent renewal of the session and one retry. An error response is turned into an error with the `code` and the message of the API, which the page shows.

The requests go through the HTTP client of rmu-react-shared-lib. The calls of rmu-api-tactical-board and the calls of rmu-api-tactical that only the board makes are written in this project, in `src/api/`, `src/movement/` and `src/round/`. Reading a tactical game, a strategic game, characters and NPCs uses the clients of the shared library (`src/api/` in that project).

The board also listens to two server-sent event streams and loads one module of another micro frontend at runtime. Both are described below.

## Consumed APIs

| API | Purpose | Owner | Contract |
| --- | --- | --- | --- |
| rmu-api-tactical-board | Reads the game as the board needs it and its layout. Saves the dimensions, the positions of the tokens and the scenery. Sets, places and removes the movements of the round, and sets the facing of an actor. Event stream of the board. | RMU Engine | `docs/apis/provided/rmu-api-tactical-board-v1.yaml` of rmu-api-tactical-board. |
| rmu-api-tactical | Reads the game with its sides, and the actions and the actors of the round. Declares a movement and deletes an action. Event stream of the game. | RMU Engine | `docs/apis/provided/rmu-api-tactical-v1.yaml` of rmu-api-tactical. |
| rmu-api-strategic | Reads the characters of the game, for their level, profession and race, and the strategic game, for the names of its members. | RMU Engine | `docs/apis/provided/rmu-api-strategic-v1.yaml` of rmu-api-strategic. |
| rmu-api-npcs | Reads the NPCs of the game, for their category and level. | RMU Engine | `docs/apis/provided/rmu-api-npcs-v1.yaml` of rmu-api-npcs. |

None of these contracts is copied to `docs/apis/consumed/`. The types of the requests and responses are written by hand in `src/` and in rmu-react-shared-lib, not generated from the contracts.

The operations of rmu-api-tactical-board the board calls, under `/tactical-boards/:gameId`:

| Operation | Purpose |
| --- | --- |
| `GET` | The game and its layout. A game without a board answers the layout the API proposes, with `version` 0. |
| `PATCH` | Saves layout fields. Each field sent replaces the stored one. With `version`, the write is conditional: a stale one is answered `409` with the code `version-conflict`, and the board reloads. |
| `PUT /movements/:actionId` | Sets where a movement action goes. |
| `PATCH /movements/:actionId/place` | Ends a resolved movement at a point and takes its actor there. |
| `DELETE /movements/:actionId` | Removes a movement. A placed one takes its actor back to where it started. |
| `PUT /actors/:actorId/facing` | Turns an actor to face a direction. |
| `GET /events` | Event stream of the board. |

The movement and facing operations take no version: each answers the board as it is stored.

A failure in a secondary read does not stop the board. Without the sides, the tokens are grouped by faction. Without the round, the board shows only the layout. A character or an NPC the user may not read is listed by its faction.

## Event streams

The board keeps two streams open while the page is visible: `GET /tactical-games/:id/events` of rmu-api-tactical and `GET /tactical-boards/:gameId/events` of rmu-api-tactical-board. They are read with `fetch`, not with `EventSource`, so the access token goes in a header. The reader, the reconnection and the batching are in rmu-react-shared-lib.

| Aspect | Behaviour |
| --- | --- |
| Content | A notice says what changed and who did it, never the data. The board reads again through REST: a notice of the board reloads the layout, one of an action or of an actor reloads the round, and one of the game reloads both. |
| Own changes | A notice that carries the `X-RMU-Client` of this tab is dropped. Notices of another tab of the same user update the page without a message. Those of other users also show a message that says who did what. |
| Batching | Notices that arrive within 300 ms are handled together. |
| Hidden tab | The streams are closed while the tab is hidden. Back in sight, they are opened again and everything is read again. |
| Reconnection | A cut stream is retried after 1, 2, 5, 10 and then every 30 seconds. On reconnection everything is read again. |
| Refusal | A `403` or a `404` ends the stream for good. When the game is deleted, the board returns to the combat dashboard. |
| While editing | Nothing is read again while the layout is being edited, so the edits are not lost. Saving then meets the version check. |

The state of the streams is shown by the dot of the round header, which belongs to the remote module of rmu-mfe-tactical.

## Remote module

| Module | Provider | Purpose | Contract |
| --- | --- | --- | --- |
| `tactical/BoardCombat` | rmu-mfe-tactical | The round header with its step buttons, the action palette and the resolution dialog of the combat dashboard, rendered inside the board. | `src/types/remotes.d.ts`, written by hand. The source is `src/exposed/BoardCombat.tsx` of rmu-mfe-tactical. |

The module is one, because each exposed module loads the combat on its own. The board tells it which actor declares, which action is open and the distance in feet from its actor to every other token, and is told back what was declared or changed. The module calls rmu-api-tactical and other APIs by itself. When it cannot be loaded, the board shows the round and the phase in its own header, lets the user order the actors, and disables the action bar.
