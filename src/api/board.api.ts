import type { AuthContextProps } from 'react-oidc-context';
import { callApi, fetchTacticalGame } from '@labcabrera-rmu/rmu-react-shared-lib';
import type { Board, BoardResponse, BoardUpdate, GameSide } from './board.dto';

const apiTacticalBoardUrl = process.env.RMU_API_TACTICAL_BOARD_URI;

const boardUrl = (gameId: string) => `${apiTacticalBoardUrl}/tactical-boards/${encodeURIComponent(gameId)}`;

/** The game as the board needs it and its layout; a game without a board answers the initial one with `version` 0. */
export async function fetchBoard(gameId: string, auth: AuthContextProps): Promise<BoardResponse> {
  return await callApi(auth, boardUrl(gameId));
}

/** Saves layout fields (needs `manage`). The first effective change creates the board. */
export async function updateBoard(gameId: string, update: BoardUpdate, auth: AuthContextProps): Promise<Board> {
  return await callApi(auth, boardUrl(gameId), {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(update),
  });
}

/** The effective sides of the game, from Tactical: one per faction when the game defines none. */
export async function fetchGameSides(gameId: string, auth: AuthContextProps): Promise<GameSide[]> {
  const game = (await fetchTacticalGame(gameId, auth)) as { sides?: GameSide[] };
  return game.sides ?? [];
}
