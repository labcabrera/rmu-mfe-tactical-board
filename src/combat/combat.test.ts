import { describe, expect, it } from 'vitest';
import type { RoundAction } from '../round/round';
import { actorAt, attackLines, distancesFrom, edgeDistance } from './combat';

const positions = { a: { x: 10, y: 10 }, b: { x: 22, y: 10 }, c: { x: 10, y: 14 } };

const attack = (patch: Partial<RoundAction> = {}): RoundAction => ({
  id: 'atk',
  actorId: 'a',
  round: 1,
  actionType: 'melee_attack',
  freeAction: false,
  phaseStart: 1,
  status: 'declared',
  movement: null,
  attacks: [{ modifiers: { targetId: 'b' } }],
  ...patch,
});

describe('edgeDistance', () => {
  it('measures between the edges of the tokens', () => {
    expect(edgeDistance(positions.a, positions.b)).toBe(7);
  });

  it('is 0 when the tokens touch or overlap', () => {
    expect(edgeDistance(positions.a, positions.c)).toBe(0);
  });
});

describe('distancesFrom', () => {
  it('gives the distance to every other actor on the board', () => {
    expect(distancesFrom('a', positions)).toEqual({ b: 7, c: 0 });
  });

  it('is empty for an actor that is not on the board', () => {
    expect(distancesFrom('z', positions)).toEqual({});
  });
});

describe('actorAt', () => {
  it('finds the token under the point, leaving one out', () => {
    expect(actorAt({ x: 21, y: 11 }, positions)).toBe('b');
    expect(actorAt({ x: 10, y: 11 }, positions, 'a')).toBe('c');
    expect(actorAt({ x: 40, y: 40 }, positions)).toBeUndefined();
  });
});

describe('attackLines', () => {
  it('draws the attacks with a target on the board', () => {
    expect(attackLines([attack()], positions)).toEqual([{ id: 'atk:b', actorId: 'a', targetId: 'b', done: false }]);
    expect(attackLines([attack({ status: 'completed' })], positions)[0].done).toBe(true);
  });

  it('skips attacks without a target, targets off the board and other actions', () => {
    expect(attackLines([attack({ attacks: [{ modifiers: { targetId: '' } }] })], positions)).toEqual([]);
    expect(attackLines([attack({ attacks: [{ modifiers: { targetId: 'z' } }] })], positions)).toEqual([]);
    expect(attackLines([attack({ actionType: 'movement' })], positions)).toEqual([]);
  });

  it('draws one line for two weapons on the same target', () => {
    const twice = attack({ attacks: [{ modifiers: { targetId: 'b' } }, { modifiers: { targetId: 'b' } }] });
    expect(attackLines([twice], positions)).toHaveLength(1);
  });
});
