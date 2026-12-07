import { useEffect, useRef, useState } from 'react';
import { useAuth } from 'react-oidc-context';
import {
  fetchStrategicGame,
  fetchTacticalGame,
  type GameNotice,
  type StrategicGame,
  type TacticalGame,
} from '@labcabrera-rmu/rmu-react-shared-lib';

const apiTacticalUrl = process.env.RMU_API_TACTICAL_URI;
const apiTacticalBoardUrl = process.env.RMU_API_TACTICAL_BOARD_URI;

/** The live streams of a game and of its board (workspace spec 111); undefined when the API is not configured. */
export const gameEventsUrl = (gameId: string): string | undefined =>
  apiTacticalUrl ? `${apiTacticalUrl}/tactical-games/${gameId}/events` : undefined;
export const boardEventsUrl = (gameId: string): string | undefined =>
  apiTacticalBoardUrl ? `${apiTacticalBoardUrl}/tactical-boards/${gameId}/events` : undefined;

/** What a burst of notices asks the board to read again. */
export type NoticeReload = { board: boolean; round: boolean; game: boolean };

/**
 * A notice of the board changes the layout; one of an action or of an actor changes the round; one of the game (a new
 * phase or round, its actors, its sides) changes everything the board shows of it. A resolved movement is told by both
 * streams, so each one only asks for its own part.
 */
export function reloadFor(notices: GameNotice[]): NoticeReload {
  const kinds = new Set(notices.map((notice) => notice.entity.kind));
  return { board: kinds.has('board'), round: kinds.has('action') || kinds.has('actor-round'), game: kinds.has('game') };
}

/**
 * The RMU nick of each member of the game, by user id, to name who did something. The notices carry the name of the
 * account; the nick is in the strategic game the tactical one belongs to. Empty until loaded, or when it cannot be read.
 */
export function useMemberNames(gameId: string): (userId: string) => string | undefined {
  const auth = useAuth();
  const authRef = useRef(auth);
  authRef.current = auth;
  const [names, setNames] = useState<Map<string, string>>(() => new Map());

  useEffect(() => {
    let current = true;
    (async () => {
      const game = (await fetchTacticalGame(gameId, authRef.current)) as TacticalGame;
      const strategic = (await fetchStrategicGame(game.strategicGameId, authRef.current)) as StrategicGame;
      if (current) setNames(new Map((strategic.members ?? []).map((member) => [member.userId, member.userName])));
    })().catch((error) => console.error('[tactical-board] The members of the game could not be loaded', error));
    return () => {
      current = false;
    };
  }, [gameId]);

  return (userId) => names.get(userId);
}
