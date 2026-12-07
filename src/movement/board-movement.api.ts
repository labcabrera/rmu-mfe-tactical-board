import type { AuthContextProps } from 'react-oidc-context';
import { callApi } from '@labcabrera-rmu/rmu-react-shared-lib';
import type { Board } from '../api/board.dto';
import type { Point } from '../board/geometry';

const apiTacticalBoardUrl = process.env.RMU_API_TACTICAL_BOARD_URI;

const movementUrl = (gameId: string, actionId: string) =>
  `${apiTacticalBoardUrl}/tactical-boards/${encodeURIComponent(gameId)}/movements/${encodeURIComponent(actionId)}`;

const json = (method: string, body: unknown) => ({
  method,
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(body),
});

// The movements of the board (workspace spec 106). Anyone who acts in the game writes them, and they take no version:
// each call answers the board as it is stored.

/** Sets or changes where a movement that is not placed yet goes. */
export async function setBoardMovement(
  gameId: string,
  actionId: string,
  target: { actorId: string; round: number; destination: Point },
  auth: AuthContextProps
): Promise<Board> {
  return await callApi(auth, movementUrl(gameId, actionId), json('PUT', target));
}

/** Ends a resolved movement at `to` and takes its actor there. */
export async function placeBoardMovement(
  gameId: string,
  actionId: string,
  to: Point,
  auth: AuthContextProps
): Promise<Board> {
  return await callApi(auth, `${movementUrl(gameId, actionId)}/place`, json('PATCH', { to }));
}

/**
 * Ends a resolved movement where its token was dropped: the board notes the movement, from where the actor is, and
 * takes the actor to `to`.
 */
export async function endBoardMovement(
  gameId: string,
  actionId: string,
  target: { actorId: string; round: number },
  to: Point,
  auth: AuthContextProps
): Promise<Board> {
  await setBoardMovement(gameId, actionId, { ...target, destination: to }, auth);
  return await placeBoardMovement(gameId, actionId, to, auth);
}

/** Turns an actor on the board to face a direction, in degrees clockwise from the positive x axis. */
export async function setActorFacing(
  gameId: string,
  actorId: string,
  facing: number,
  auth: AuthContextProps
): Promise<Board> {
  const url = `${apiTacticalBoardUrl}/tactical-boards/${encodeURIComponent(gameId)}/actors/${encodeURIComponent(actorId)}/facing`;
  return await callApi(auth, url, json('PUT', { facing }));
}

/** Removes the movement; a placed one takes its actor back to where it started. */
export async function removeBoardMovement(gameId: string, actionId: string, auth: AuthContextProps): Promise<Board> {
  return await callApi(auth, movementUrl(gameId, actionId), { method: 'DELETE' });
}
