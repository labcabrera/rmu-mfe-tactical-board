# Security

This document describes how rmu-mfe-tactical-board authenticates users, limits what they can do and treats sensitive data. It is intended for developers and security reviewers.

## Overview

The project is a browser application served as static files. It exposes no API and stores nothing on a server. Every protected operation is decided by the API that receives it: what this project hides or disables in the screen is a convenience for the user, not a control.

## Inbound authentication

The container serves public static files and authenticates nobody: the bundle holds no secret and no data.

The user is signed in by the shell, with OpenID Connect against Keycloak, using the Authorization Code flow with PKCE and a public client. The remote does not sign in on its own. It reads the session of the shell through the shared OIDC context.

The standalone prototype has no sign-in. It works on simulated data, calls no API, and is served only by the dev server.

## Authorization

The APIs decide. The screen follows them:

| Check | Source | Effect |
| --- | --- | --- |
| Access to the game | The `access` field rmu-api-tactical-board answers with the game: `manage`, `act` or `read` | `manage` shows the layout editor and creates the first layout. `manage` and `act` show the action bar, the deletion of actions and the placing of movements. `read` shows the board only. |
| Finished game | The `status` of the game | Nothing can be edited, declared or placed. |
| Readable sheets | Whether rmu-api-strategic and rmu-api-npcs answer the characters and NPCs of the game | An actor whose sheet the user may not read is listed by its faction, without level, profession or race. |

An operation the user is not allowed to do is rejected by the API with a `403`, which the page shows. rmu-api-tactical still decides on each actor whether the user may declare for it.

## Outbound credentials

Requests to the RMU APIs carry the access token of the user as a bearer token. When an API answers `401`, the session is renewed silently once and the request is retried. The token is kept by the OIDC client of the shell. This project does not store it.

The event streams carry the same token in the `Authorization` header: they are read with `fetch`, so the token never goes in the address. The token is read when a connection starts. When the server ends a stream because its token expired, the next connection carries the renewed one.

The module loaded from rmu-mfe-tactical runs in the same page, with the same session.

## Secrets management

Not applicable. The project has no secrets: its runtime configuration is public and is sent to the browser.

## Sensitive data

| Data | Where it is kept | Notes |
| --- | --- | --- |
| View options of the map | Local storage, nine keys under `rmu.tactical-board.` | `true` or `false` each. Preferences of the browser, with no personal data. |
| Game, layout, round and actor profiles | Memory | Read from the APIs when the board is opened and lost when the page is closed. |
| Names of the members of the game | Memory | The nick of each member, read from rmu-api-strategic, to say who did something in the live messages. |

The notices of the event streams carry the id and the account name of the user who made a change, never the changed data.

## API security profile

Frontend-to-backend: a browser application that calls the APIs with the token of the signed-in user, obtained with Authorization Code and PKCE. No exceptions are recorded.
