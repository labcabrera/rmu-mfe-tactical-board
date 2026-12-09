import { describe, expect, it } from 'vitest';
import type { BoardMovement } from '../api/board.dto';
import {
  canDeclareMovement,
  feet,
  lastPlacedMovement,
  movementEntries,
  movementState,
  paceRanges,
  type MovementEntry,
} from './movement';
import type { MovementAction } from './tactical.api';

const action = (change: Partial<MovementAction> = {}): MovementAction => ({
  id: 'a1',
  actorId: 'actor',
  round: 1,
  actionType: 'movement',
  freeAction: false,
  phaseStart: 1,
  status: 'declared',
  movement: null,
  ...change,
});

const resolved = (distance: number, change: Partial<MovementAction> = {}) =>
  action({ status: 'completed', movement: { calculated: { distance } }, ...change });

const movement = (change: Partial<BoardMovement> = {}): BoardMovement => ({
  actionId: 'a1',
  actorId: 'actor',
  round: 1,
  from: { x: 10, y: 10 },
  destination: { x: 110, y: 10 },
  to: null,
  ...change,
});

describe('movementState', () => {
  it('follows the action in Tactical and the placement on the board', () => {
    expect(movementState(action(), undefined)).toBe('open');
    expect(movementState(action(), movement())).toBe('open');
    expect(movementState(resolved(40), undefined)).toBe('to-place');
    expect(movementState(resolved(40), movement())).toBe('to-place');
    expect(movementState(resolved(40), movement({ to: { x: 50, y: 10 } }))).toBe('placed');
    expect(movementState(resolved(0), movement())).toBe('closed');
    expect(movementState(action({ status: 'interrupted' }), undefined)).toBe('closed');
  });
});

describe('movementEntries', () => {
  it('pairs every action with its board movement, by phase', () => {
    const entries = movementEntries(
      [resolved(40, { id: 'late', phaseStart: 3 }), action({ id: 'early', phaseStart: 1 })],
      [movement({ actionId: 'late' }), movement({ actionId: 'gone' })]
    );
    expect(entries.map(({ action: each, state, distance }) => [each.id, state, distance])).toEqual([
      ['early', 'open', 0],
      ['late', 'to-place', 40],
    ]);
    expect(entries[0].movement).toBeUndefined();
  });
});

describe('paceRanges', () => {
  it('gives the distance of a phase at each pace, slowest first', () => {
    expect(paceRanges(22).map(({ pace, distance }) => [pace, distance])).toEqual([
      ['creep', 2.75],
      ['walk', 5.5],
      ['jog', 11],
      ['run', 16.5],
      ['sprint', 22],
      ['dash', 27.5],
    ]);
  });
});

describe('canDeclareMovement', () => {
  const placed = movement({ to: { x: 50, y: 10 } });

  it('waits for the movements in progress', () => {
    expect(canDeclareMovement([], 2)).toBe(true);
    expect(canDeclareMovement(movementEntries([action()], []), 2)).toBe(false);
    expect(canDeclareMovement(movementEntries([resolved(40)], []), 2)).toBe(false);
    expect(canDeclareMovement(movementEntries([resolved(40)], [placed]), 2)).toBe(true);
  });

  it('allows one movement in a phase, normal or free', () => {
    const done = movementEntries([resolved(40)], [placed]);
    expect(canDeclareMovement(done, 1)).toBe(false);
    expect(canDeclareMovement(done, 2)).toBe(true);
    expect(canDeclareMovement(movementEntries([resolved(0, { freeAction: true })], []), 1)).toBe(false);
  });
});

describe('feet', () => {
  it('shows one decimal at most', () => {
    expect(feet(12.345)).toBe('12.3′');
    expect(feet(40)).toBe('40′');
  });
});

describe('lastPlacedMovement', () => {
  const entry = (id: string, actorId: string, state: MovementEntry['state']): MovementEntry => ({
    action: action({ id, actorId }),
    state,
    distance: 10,
  });

  it('is the last placed one of the actor, not one still to place or of another actor', () => {
    const entries = [
      entry('a', 'actor-1', 'placed'),
      entry('b', 'actor-1', 'placed'),
      entry('c', 'actor-1', 'to-place'),
      entry('d', 'actor-2', 'placed'),
    ];
    expect(lastPlacedMovement(entries, 'actor-1')?.action.id).toBe('b');
    expect(lastPlacedMovement(entries, 'actor-3')).toBeUndefined();
  });
});
