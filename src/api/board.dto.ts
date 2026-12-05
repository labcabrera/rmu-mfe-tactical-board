import type { TacticalGameAccess, TacticalGameStatus } from '@labcabrera-rmu/rmu-react-shared-lib';
import type { StoredScenery } from '../board/boardScenery';
import type { BoardDimensions, Point } from '../board/geometry';

// Contract of rmu-api-tactical-board (workspace spec 104).

export type BoardActor = {
  id: string;
  name: string;
  type: string;
  faction: { id: string; name: string };
};

/** What the board API projects from the tactical game on every load. */
export type BoardGame = {
  id: string;
  name: string;
  status: TacticalGameStatus;
  round: number;
  phase: string;
  access: TacticalGameAccess;
  actors: BoardActor[];
};

/** `facing`: where the actor faces, in degrees clockwise from the positive x axis (0 right, 90 down); absent until set. */
export type ActorPosition = { actorId: string; position: Point; facing?: number };

/**
 * Where a movement action of Tactical goes (workspace spec 106): from where its actor was to `destination`; `to` is
 * where it ended once resolved, null until then.
 */
export type BoardMovement = {
  actionId: string;
  actorId: string;
  round: number;
  from: Point;
  destination: Point;
  to: Point | null;
};

/** `version` 0: the game has no board yet and the layout is the one the API proposes. */
export type Board = {
  gameId: string;
  version: number;
  dimensions: BoardDimensions;
  actorPositions: ActorPosition[];
  scenery: StoredScenery[];
  movements?: BoardMovement[];
};

export type BoardResponse = { game: BoardGame; board: Board };

/** Every layout field sent replaces the stored one; `version` makes the write conditional (409 `version-conflict`). */
export type BoardUpdate = Partial<Pick<Board, 'dimensions' | 'actorPositions' | 'scenery'>> & { version?: number };

/** A side of the tactical game (workspace spec 100): the factions that fight together. */
export type GameSide = { id: string; name: string | null; factionIds: string[] };
