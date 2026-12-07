import { describe, expect, it } from 'vitest';
import type { RoundAction } from '../round/round';
import {
  actorActionStack,
  stackActionName,
  stackActionPoints,
  stackActionResult,
  stackActionState,
  timelinePlacement,
  tokenActionMarks,
} from './action-stack';

const action = (id: string, values: Partial<RoundAction> = {}): RoundAction => ({
  id,
  actorId: 'a1',
  round: 2,
  actionType: 'melee_attack',
  freeAction: false,
  phaseStart: 1,
  status: 'declared',
  movement: null,
  ...values,
});

describe('actorActionStack', () => {
  it('keeps the actions of the actor, the first phases first', () => {
    const stack = actorActionStack(
      [
        action('late', { phaseStart: 3 }),
        action('other', { actorId: 'a2', phaseStart: 1 }),
        action('early', { phaseStart: 1 }),
        action('middle', { phaseStart: 2 }),
      ],
      'a1'
    );
    expect(stack.map(({ id }) => id)).toEqual(['early', 'middle', 'late']);
  });

  it('keeps the order of the round within a phase and puts first what comes from the round before', () => {
    const stack = actorActionStack(
      [
        action('first', { phaseStart: 2 }),
        action('second', { phaseStart: 2 }),
        action('carried', { phaseStart: 3, continuesActionId: 'before' }),
      ],
      'a1'
    );
    expect(stack.map(({ id }) => id)).toEqual(['carried', 'first', 'second']);
  });
});

describe('what a rectangle says', () => {
  it('gives the action points over the most the type takes', () => {
    expect(stackActionPoints(action('a', { actionPoints: 2, apProfile: { min: 2, max: 4 } }))).toEqual({
      ap: 2,
      max: 4,
    });
    expect(stackActionPoints(action('a', { actionPoints: 0 }))).toEqual({ ap: 0 });
    expect(stackActionPoints(action('a'))).toBeNull();
  });

  it('names a maneuver by its skill, a spell by its name and the rest by its type', () => {
    expect(
      stackActionName(action('a', { actionType: 'maneuver', maneuver: { modifiers: { skillId: 'climbing' } } }))
    ).toEqual({ kind: 'skill', skillId: 'climbing' });
    expect(stackActionName(action('a', { actionType: 'cast_spell', spell: { spell: { name: 'Light' } } }))).toEqual({
      kind: 'spell',
      name: 'Light',
    });
    expect(stackActionName(action('a'))).toEqual({ kind: 'type', actionType: 'melee_attack' });
  });

  it('tells what a finished action came to', () => {
    expect(stackActionResult(action('a'))).toBeNull();
    expect(stackActionResult(action('a', { status: 'interrupted' }))).toEqual({
      kind: 'status',
      status: 'interrupted',
    });
    const hit = action('a', {
      status: 'completed',
      attacks: [{ results: { attackTableEntry: { damage: 7 }, criticals: [{ result: { damage: 5 } }] } }],
    });
    expect(stackActionResult(hit)).toEqual({ kind: 'damage', damage: 12 });
    expect(stackActionResult(action('a', { status: 'completed', attacks: [{ results: {} }] }))).toEqual({
      kind: 'miss',
    });
    const moved = action('a', {
      actionType: 'movement',
      status: 'completed',
      movement: { calculated: { distance: 20, distanceAdjusted: 15 } },
    });
    expect(stackActionResult(moved)).toEqual({ kind: 'distance', feet: 20 });
  });

  it('marks a fumbled attack as failed', () => {
    const fumble = action('a', { status: 'completed', attacks: [{ results: { fumble: {} } }] });
    expect(stackActionState(fumble)).toBe('failed');
    expect(stackActionResult(fumble)).toEqual({ kind: 'fumble' });
    expect(stackActionState(action('a', { status: 'completed' }))).toBe('resolved');
  });
});

describe('timelinePlacement', () => {
  const placed = (actions: RoundAction[], current = 4) =>
    timelinePlacement(actions, 4, current).placement.map(({ action: { id }, start, end, row }) => ({
      id,
      start,
      end,
      row,
    }));

  it('spans an ended action from the phase it was declared in to the phase it ended in', () => {
    expect(placed([action('attack', { phaseStart: 2, phaseEnd: 3, status: 'completed' })])).toEqual([
      { id: 'attack', start: 2, end: 3, row: 0 },
    ]);
  });

  it('draws an open action up to the phase in course', () => {
    expect(placed([action('attack', { phaseStart: 1 })], 3)).toEqual([{ id: 'attack', start: 1, end: 3, row: 0 }]);
  });

  it('puts actions that share a phase in different rows and reuses a row once it is free', () => {
    const result = timelinePlacement(
      [
        action('move-1', { phaseStart: 1, phaseEnd: 1, status: 'completed' }),
        action('attack', { phaseStart: 1, phaseEnd: 3, status: 'completed' }),
        action('move-2', { phaseStart: 2, phaseEnd: 2, status: 'completed' }),
        action('move-4', { phaseStart: 4, phaseEnd: 4, status: 'completed' }),
      ],
      4,
      4
    );
    expect(result.rows).toBe(2);
    expect(result.placement.map(({ action: { id }, row }) => [id, row])).toEqual([
      // From the same phase, the longest first.
      ['attack', 0],
      ['move-1', 1],
      ['move-2', 1],
      ['move-4', 0],
    ]);
  });

  it('keeps the columns inside the round and marks what goes on from the round before', () => {
    const result = timelinePlacement(
      [action('carried', { phaseStart: 0, phaseEnd: 9, continuesActionId: 'before' })],
      4,
      2
    );
    expect(result.placement[0]).toMatchObject({ start: 1, end: 4, carried: true });
  });

  it('has no rows without actions', () => {
    expect(timelinePlacement([], 4, 1)).toEqual({ placement: [], rows: 0 });
  });
});

describe('tokenActionMarks', () => {
  const actor = (actorId: string, patch: object = {}) => ({ actorId, initiative: 10, effects: [], ...patch });
  const marksOf = (actions: RoundAction[], phase = 2) => tokenActionMarks([actor('a1')], actions, phase).get('a1');

  it('has no marks for an actor that has declared nothing, or only free movements', () => {
    expect(marksOf([])).toEqual({ marks: [], more: 0, urgent: null });
    expect(marksOf([action('other', { actorId: 'a2' })])?.marks).toEqual([]);
    expect(marksOf([action('free', { actionType: 'movement', freeAction: true, status: 'completed' })])).toEqual({
      marks: [],
      more: 0,
      urgent: null,
    });
  });

  it('gives one mark per action, the first declared first, with the state of each', () => {
    const result = marksOf([
      action('attack', { phaseStart: 2 }),
      action('move', { actionType: 'movement', phaseStart: 1, status: 'completed' }),
      action('free', { actionType: 'movement', freeAction: true, phaseStart: 1, status: 'completed' }),
    ]);
    expect(result?.marks).toEqual([
      { actionId: 'move', actionType: 'movement', state: 'resolved' },
      { actionId: 'attack', actionType: 'melee_attack', state: 'pending' },
    ]);
    expect(result?.more).toBe(0);
  });

  it('keeps the actions not over yet and counts the rest when they do not fit', () => {
    const result = marksOf([
      action('done-1', { phaseStart: 1, status: 'completed' }),
      action('done-2', { phaseStart: 1, status: 'completed' }),
      action('open-1', { phaseStart: 2 }),
      action('done-3', { phaseStart: 2, status: 'completed' }),
      action('open-2', { phaseStart: 3 }),
    ]);
    expect(result?.marks.map(({ actionId }) => actionId)).toEqual(['done-1', 'open-1', 'open-2']);
    expect(result?.more).toBe(2);
  });

  it('says which state asks for attention first', () => {
    expect(marksOf([action('done', { status: 'completed' })])?.urgent).toBe('resolved');
    expect(marksOf([action('done', { status: 'completed' }), action('lost', { status: 'interrupted' })])?.urgent).toBe(
      'failed'
    );
    expect(marksOf([action('lost', { status: 'interrupted' }), action('open')])?.urgent).toBe('pending');
    expect(marksOf([action('open'), action('ready', { readiness: 'optimal' })])?.urgent).toBe('optimal');
  });

  it('gives no entry to whoever cannot act in the phase', () => {
    const down = actor('a1', { effects: [{ status: 'unconscious' }] });
    expect(tokenActionMarks([down], [], 1).size).toBe(0);
  });
});
