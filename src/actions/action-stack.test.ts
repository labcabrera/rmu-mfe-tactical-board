import { describe, expect, it } from 'vitest';
import type { RoundAction } from '../round/round';
import {
  actorActionStack,
  stackActionName,
  stackActionPoints,
  stackActionResult,
  stackActionState,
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
