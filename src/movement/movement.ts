import type { BoardMovement } from '../api/board.dto';
import { clampToBoard, reachableDestination, type BoardDimensions, type Point } from '../board/geometry';
import type { MovementAction } from './tactical.api';

/** Statuses of an action that is over in Tactical. */
const closedStatuses = ['completed', 'interrupted', 'expired', 'carried'];

/**
 * Where a movement action stands on the board:
 * - `open`: declared in Tactical and not resolved yet;
 * - `to-place`: resolved with a distance, and its token has not moved;
 * - `placed`: its token is where the movement ended;
 * - `closed`: over without any distance to place.
 */
export type MovementState = 'open' | 'to-place' | 'placed' | 'closed';

export type MovementEntry = {
  action: MovementAction;
  movement?: BoardMovement;
  state: MovementState;
  distance: number;
};

export const movedDistance = (action: MovementAction): number => action.movement?.calculated?.distance ?? 0;

export function movementState(action: MovementAction, movement: BoardMovement | undefined): MovementState {
  if (movement?.to) return 'placed';
  if (!closedStatuses.includes(action.status)) return 'open';
  return movedDistance(action) > 0 ? 'to-place' : 'closed';
}

/** The movement actions of the round with what the board knows of each, in the order they were declared. */
export function movementEntries(actions: MovementAction[], movements: BoardMovement[]): MovementEntry[] {
  const byAction = new Map(movements.map((movement) => [movement.actionId, movement]));
  return actions
    .slice()
    .sort((a, b) => a.phaseStart - b.phaseStart)
    .map((action) => {
      const movement = byAction.get(action.id);
      return { action, movement, state: movementState(action, movement), distance: movedDistance(action) };
    });
}

/** Table 5-3 of the rules: base movement rates covered in a round at each pace. A phase is a quarter of a round. */
const pacesPerRound = { creep: 0.5, walk: 1, jog: 2, run: 3, sprint: 4, dash: 5 } as const;
export type Pace = keyof typeof pacesPerRound;
export type PaceRange = { pace: Pace; distance: number };

/** How far an actor gets in one phase at each pace, in feet, slowest first. Only a guide: Tactical gives the distance. */
export function paceRanges(bmr: number): PaceRange[] {
  return (Object.keys(pacesPerRound) as Pace[]).map((pace) => ({ pace, distance: (bmr * pacesPerRound[pace]) / 4 }));
}

/**
 * Whether the actor may declare another movement of that kind now: not while one of its movements is waiting to be
 * resolved or placed, and one normal and one free movement at most in a phase.
 */
export function canDeclareMovement(entries: MovementEntry[], phase: number, free: boolean): boolean {
  return !entries.some(
    ({ action, state }) =>
      state === 'open' || state === 'to-place' || (action.phaseStart === phase && action.freeAction === free)
  );
}

const tenth = (value: number) => Math.round(value * 10) / 10;

/**
 * Where a token ends: `distance` feet from `from` in a straight line towards `destination`, or at the destination
 * when it is closer (workspace spec 106, decisions 4 and 5).
 */
export function landingPoint(from: Point, destination: Point, distance: number, board: BoardDimensions): Point {
  const point = clampToBoard(reachableDestination(from, destination, Math.max(0, distance)), board);
  return { x: tenth(point.x), y: tenth(point.y) };
}

/** Feet with one decimal at most, as the combat dashboard shows them. */
export const feet = (value: number): string => `${tenth(value)}′`;
