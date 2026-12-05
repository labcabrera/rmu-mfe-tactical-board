import { defaultDimensions, isOnBoard as isOnDimensions, type Point } from '../src/board/geometry';

export { distanceBetween, reachableDestination, type Point } from '../src/board/geometry';
export type Phase = 1 | 2 | 3 | 4;

export const phases: readonly Phase[] = [1, 2, 3, 4];
export const board = defaultDimensions;
export const gatehouseOrigin: Point = { x: 60, y: 42 };

export type Pace = { id: string; label: string; metersPerPhase: number };
export type Character = { id: string; name: string; imageUrl: string; paces: Pace[] };
export type Participant = { characterId: string; initiative: number; position: Point };
export type Round = { number: number; phase: Phase; participants: Participant[] };
export type Declaration = { phase: Phase; characterId: string; paceId: string; destination: Point };
export type MoveResult = { ok: true; position: Point } | { ok: false; reason: string };

export interface GameClient {
  listCharacters(gameId: string): Promise<Character[]>;
  getInitialRound(gameId: string): Promise<Round>;
  resolveMovement(gameId: string, move: Declaration, origin: Point): Promise<MoveResult>;
}

export function isOnBoard(point: Point) {
  return isOnDimensions(point, board);
}
