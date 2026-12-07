# Configuration

This document describes how rmu-mfe-tactical-board is configured and lists every configuration variable it reads. It is intended for developers and for whoever deploys the project.

## Configuration sources

No address is compiled into the bundle. The code reads its settings from `window.__RMU_CONFIG__`, an object a small script, `env-config.js`, sets before the application runs. Webpack rewrites every `process.env.<KEY>` of this project and of the shared library into a read of that object, for the keys listed in `public/env-config.template.js`.

Which `env-config.js` applies depends on where the code runs:

1. Inside the shell, which is how users reach the board, the `env-config.js` of the shell applies. The values of this project are not read.
2. In the container image, nginx renders `env-config.js` from `public/env-config.template.js` with the `RMU_` environment variables of the container, when it starts.
3. In the dev server, `/env-config.js` is generated from `.env.<mode>` and then `.env`. It is the configuration of the standalone prototype, the only page that dev server has.

A key that is not set is an empty string.

## Profiles and environments

The project has no profiles. The same image runs in every environment and only the environment variables of the containers change. In the stack of rmu-platform every address is a path of the gateway, such as `/api/tactical-board/v1`, so the values are the same in every environment. Locally, `.env` is copied from `.env.example`.

## Secrets

The project has no secrets. Everything in `env-config.js` is sent to the browser, so only public values belong there.

## Configuration variables

Runtime variables, read in the browser:

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `RMU_MFE_ASSETS_URI` | Base URL of the static images and translations. The prototype uses `http://localhost/mfe/assets/` when it is empty. | URI | Yes | - | No |
| `RMU_MFE_MEDIA_URI` | Base URL of the images uploaded by users, shown in the tokens. | URI | No | `/media/` | No |
| `RMU_MFE_TACTICAL_PUBLIC_PATH` | Where `tactical-app.js` of rmu-mfe-tactical is loaded from when the shell has not loaded that remote yet. Without it and without the remote, the combat screens are not available. | URI | Yes | - | No |
| `RMU_API_TACTICAL_BOARD_URI` | Base URL of rmu-api-tactical-board, version segment included. Without it the event stream of the board is not opened. | URI | Yes | - | No |
| `RMU_API_TACTICAL_URI` | Base URL of rmu-api-tactical, version segment included. Without it the event stream of the game is not opened. | URI | Yes | - | No |
| `RMU_API_STRATEGIC_URI` | Base URL of rmu-api-strategic, version segment included. | URI | Yes | - | No |
| `RMU_API_NPCS_URI` | Base URL of rmu-api-npcs, version segment included. | URI | Yes | - | No |
| `RMU_API_CORE_URI` | Base URL of rmu-api-core. Listed because the shared library reads it; this project does not call that API. | URI | No | - | No |
| `RMU_API_ATTACK_TABLES_URI` | Base URL of rmu-api-attack-tables. Listed for the shared library. | URI | No | - | No |
| `RMU_API_ITEMS_URI` | Base URL of rmu-api-items. Listed for the shared library. | URI | No | - | No |
| `RMU_API_NPC_NAMES_URI` | Base URL of rmu-api-npc-names. Listed for the shared library. | URI | No | - | No |
| `RMU_API_SPELLS_URI` | Base URL of rmu-api-spells. Listed for the shared library. | URI | No | - | No |
| `RMU_API_MEDIA_URI` | Base URL of rmu-api-media. Listed for the shared library. | URI | No | - | No |
| `RMU_API_USERS_URI` | Base URL of rmu-api-users. Listed for the shared library. | URI | No | - | No |

Every key the shared library reads must be listed in `public/env-config.template.js`, also when this project does not use it: a key that is missing there is not rewritten by webpack and fails in the browser.

The combat screens loaded from rmu-mfe-tactical call more APIs than the board does. They read the same `window.__RMU_CONFIG__`, so inside the shell they find their addresses in the configuration of the shell.

Build and development variables:

| Name | Description | Type | Required | Default | Secret |
| --- | --- | --- | --- | --- | --- |
| `PORT` | Port of the dev server. | Integer | No | `8086` | No |

`.env.example` sets the API addresses to the ports of the APIs on the host, except `RMU_API_TACTICAL_BOARD_URI`, which goes through the gateway. The prototype calls no API, so only `PORT` and `RMU_MFE_ASSETS_URI` have an effect on it.
