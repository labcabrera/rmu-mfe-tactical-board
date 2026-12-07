# Tasks

## 1. Project Foundation

- [x] 1.1 Set up the standalone frontend with React, MUI, Emotion, TypeScript, Webpack, and SWC, aligned with the shell's manifest. Configure Node.js 24, pnpm, and the development and build commands.
- [x] 1.2 Create the entry point and importable tactical screen with the board and round areas.

## 2. Data and Board

- [x] 2.1 Define the game contract and implement the mock client with sample characters, paces, images, starting positions, and initiative values.
- [x] 2.2 Draw circular tokens and connect canvas selection to character information, including paces and movement rates.
- [x] 2.3 Display loading, empty-list, recoverable error, and fallback image states.

## 3. Round and Actions

- [x] 3.1 Display the round number, participants in initiative order, and all four phases. Implement phase advancement and round completion.
- [x] 3.2 Implement movement declaration in each phase with character, pace, and destination selection.
- [x] 3.3 Implement mock resolution, position updates on success, correction or cancellation on rejection, and phase closure blocking while declarations are pending.

## 4. Verification

- [x] 4.1 Verify that the standalone application starts and builds with the project's Node.js version.
- [x] 4.2 Verify the board's OpenSpec scenarios and walk through all four phases, including an accepted move, a rejected move, a cancellation, and round completion.
