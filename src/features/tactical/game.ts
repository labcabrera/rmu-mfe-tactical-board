export type Point = { x: number; y: number };
export type Phase = 1 | 2 | 3 | 4;

export const phases: readonly Phase[] = [1, 2, 3, 4];
export const board = { width: 160, height: 112, grid: 2 };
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

export function distanceBetween(origin: Point, destination: Point) {
  return Math.hypot(destination.x - origin.x, destination.y - origin.y);
}

export function reachableDestination(origin: Point, destination: Point, range: number): Point {
  const distance = distanceBetween(origin, destination);
  if (distance <= range) return destination;

  const portion = range / distance;
  return {
    x: origin.x + (destination.x - origin.x) * portion,
    y: origin.y + (destination.y - origin.y) * portion,
  };
}

export function isOnBoard({ x, y }: Point) {
  return x >= 0 && x <= board.width && y >= 0 && y <= board.height;
}
