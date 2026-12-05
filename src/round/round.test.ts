import { describe, expect, it } from 'vitest';
import {
  engagementRange,
  missingInitiatives,
  nextStep,
  phaseDeclarations,
  sortActors,
  type RoundAction,
  type RoundActor,
} from './round';

const actor = (actorId: string, initiative: number | null, patch: Partial<RoundActor> = {}): RoundActor => ({
  actorId,
  initiative,
  effects: [],
  ...patch,
});
const action = (actorId: string, phaseStart: number, phaseEnd: number | null = null): RoundAction => ({
  id: `${actorId}-${phaseStart}`,
  actorId,
  round: 1,
  actionType: 'movement',
  freeAction: false,
  phaseStart,
  phaseEnd,
  status: 'declared',
  movement: null,
});

describe('phaseDeclarations', () => {
  it('gives the turn to the highest initiative without an action in the phase', () => {
    const actors = [actor('slow', 5), actor('fast', 18), actor('middle', 12)];
    expect(Object.fromEntries(phaseDeclarations(actors, [], 2))).toEqual({
      slow: 'pending',
      fast: 'turn',
      middle: 'pending',
    });
    expect(Object.fromEntries(phaseDeclarations(actors, [action('fast', 2)], 2))).toEqual({
      slow: 'pending',
      fast: 'declared',
      middle: 'turn',
    });
  });

  it('counts an action that spans the phase and not one that ended before it', () => {
    const result = phaseDeclarations([actor('a', 10), actor('b', 8)], [action('a', 1), action('b', 1, 1)], 2);
    expect(Object.fromEntries(result)).toEqual({ a: 'declared', b: 'turn' });
  });

  it('shares the turn on a tie and gives it to nobody without initiatives', () => {
    expect(Object.fromEntries(phaseDeclarations([actor('a', 10), actor('b', 10)], [], 1))).toEqual({
      a: 'turn',
      b: 'turn',
    });
    expect(Object.fromEntries(phaseDeclarations([actor('a', null)], [], 1))).toEqual({ a: 'pending' });
  });

  it('leaves out the actors that cannot act in the phase', () => {
    const actors = [
      actor('down', 20, { effects: [{ status: 'unconscious' }] }),
      actor('stunned', 15, { apCapacity: [0, 1, 1, 1] }),
      actor('surprised', 14, { effects: [{ status: 'surprised' }] }),
      actor('up', 3),
    ];
    expect(Object.fromEntries(phaseDeclarations(actors, [], 1))).toEqual({ up: 'turn' });
  });
});

describe('engagementRange', () => {
  it('is the longest reach of the melee attacks', () => {
    expect(
      engagementRange([
        { type: 'melee', meleeRange: 6.5 },
        { type: 'melee', meleeRange: 3 },
      ])
    ).toBe(6.5);
  });

  it('is one square when the reach is not known', () => {
    expect(engagementRange([{ type: 'melee', meleeRange: null }])).toBe(5);
  });

  it('is none with a ranged weapon or without usable attacks', () => {
    expect(engagementRange([{ type: 'melee', meleeRange: 6 }, { type: 'ranged' }])).toBeNull();
    expect(engagementRange([{ type: 'melee', meleeRange: 6, broken: true }])).toBeNull();
    expect(engagementRange([])).toBeNull();
  });

  it('ignores a broken bow', () => {
    expect(
      engagementRange([
        { type: 'melee', meleeRange: 6 },
        { type: 'ranged', broken: true },
      ])
    ).toBe(6);
  });
});

describe('missingInitiatives', () => {
  it('lists the actors able to roll that have not', () => {
    const actors = [actor('a', null), actor('b', 12), actor('c', null, { effects: [{ status: 'dead' }] })];
    expect(missingInitiatives(actors).map(({ actorId }) => actorId)).toEqual(['a']);
  });
});

describe('sortActors', () => {
  const actors = [
    { id: 'b', name: 'Bera' },
    { id: 'a', name: 'Anar' },
    { id: 'c', name: 'Cael' },
  ];

  it('sorts by name', () => {
    expect(sortActors(actors, 'name', new Map()).map(({ id }) => id)).toEqual(['a', 'b', 'c']);
  });

  it('sorts by initiative from the highest, without one last', () => {
    const initiatives = new Map<string, number | null>([
      ['a', 7],
      ['b', null],
      ['c', 15],
    ]);
    expect(sortActors(actors, 'initiative', initiatives).map(({ id }) => id)).toEqual(['c', 'a', 'b']);
  });
});

describe('nextStep', () => {
  it('follows the round: initiative, four phases, upkeep and the next round', () => {
    expect(nextStep('declare_initiative', 1)).toEqual({ kind: 'phase', phase: 1 });
    expect(nextStep('phase_2', 1)).toEqual({ kind: 'phase', phase: 3 });
    expect(nextStep('phase_4', 1)).toEqual({ kind: 'upkeep' });
    expect(nextStep('upkeep', 1)).toEqual({ kind: 'round', round: 2 });
  });
});
