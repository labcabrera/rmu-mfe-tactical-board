import { describe, expect, it } from 'vitest';
import {
  actionMarkers,
  engagementRange,
  health,
  movementMarkers,
  phaseDeclarations,
  sortActors,
  type RoundAction,
  type RoundActor,
  weaponRanges,
} from './round';
import { roundEffects } from './round.api';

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

describe('actionMarkers', () => {
  const closed = (actorId: string, phaseStart: number): RoundAction => ({
    ...action(actorId, phaseStart),
    actionType: 'melee_attack',
    status: 'completed',
  });

  it('is none without an action declared in the round', () => {
    expect(actionMarkers([actor('a', 10)], [], 1).get('a')).toBe('none');
    expect(actionMarkers([actor('a', 10)], [closed('b', 1)], 1).get('a')).toBe('none');
  });

  it('is acting while one of its actions is not resolved, whatever its phase', () => {
    const open = { ...action('a', 1, 3), actionType: 'melee_attack' };
    expect(actionMarkers([actor('a', 10)], [open], 2).get('a')).toBe('acting');
    expect(actionMarkers([actor('a', 10)], [closed('a', 1), { ...open, status: 'held' }], 4).get('a')).toBe('acting');
  });

  it('is done with every action it declared resolved', () => {
    expect(actionMarkers([actor('a', 10)], [closed('a', 1), closed('a', 2)], 3).get('a')).toBe('done');
  });

  it('gives no mark to whoever cannot act', () => {
    const down = actor('a', 10, { effects: [{ status: 'unconscious' }] });
    const surprised = actor('b', 10, { apCapacity: [0, 0, 1, 1] });
    expect(actionMarkers([down, surprised], [], 1).size).toBe(0);
    expect(actionMarkers([surprised], [], 3).get('b')).toBe('none');
  });
});

describe('movementMarkers', () => {
  it('is used once a movement is declared in the phase, normal or free, and available in the next one', () => {
    const actors = [actor('a', 10), actor('b', 8), actor('c', 6)];
    const actions = [
      { ...action('a', 1), status: 'completed' },
      { ...action('b', 1), status: 'completed', freeAction: true },
    ];
    expect(Object.fromEntries(movementMarkers(actors, actions, 1))).toEqual({ a: 'used', b: 'used', c: 'available' });
    expect(Object.fromEntries(movementMarkers(actors, actions, 2))).toEqual({
      a: 'available',
      b: 'available',
      c: 'available',
    });
  });

  it('is used while a movement of an earlier phase is still open', () => {
    expect(movementMarkers([actor('a', 10)], [action('a', 1, 2)], 2).get('a')).toBe('used');
  });

  it('gives no mark to whoever cannot act', () => {
    expect(movementMarkers([actor('a', 10, { effects: [{ status: 'dead' }] })], [], 1).size).toBe(0);
  });
});

describe('health', () => {
  it('is the share of the hit points left, with its level', () => {
    expect(health({ current: 76, max: 76 })).toEqual({ ratio: 1, level: 'good' });
    expect(health({ current: 54, max: 74 })?.level).toBe('good');
    expect(health({ current: 37, max: 74 })).toEqual({ ratio: 0.5, level: 'hurt' });
    expect(health({ current: 10, max: 74 })?.level).toBe('critical');
  });

  it('stays between empty and full', () => {
    expect(health({ current: -12, max: 60 })).toEqual({ ratio: 0, level: 'critical' });
    expect(health({ current: 80, max: 60 })?.ratio).toBe(1);
  });

  it('is nothing without hit points to show', () => {
    expect(health(undefined)).toBeUndefined();
    expect(health({ current: 0, max: 0 })).toBeUndefined();
  });
});

describe('weaponRanges', () => {
  const bow = {
    type: 'ranged',
    attackName: 'Short bow',
    ranges: [
      { from: 51, to: 100, bonus: -20 },
      { from: 0, to: 10, bonus: 15 },
      { from: 11, to: 50, bonus: 0 },
    ],
  };

  it('gives the bands of the ranged weapon, nearest first', () => {
    expect(weaponRanges([{ type: 'melee', meleeRange: 5 }, bow])).toEqual({
      name: 'Short bow',
      bands: [
        { to: 10, bonus: 15 },
        { to: 50, bonus: 0 },
        { to: 100, bonus: -20 },
      ],
    });
  });

  it('is nothing without a usable ranged weapon', () => {
    expect(weaponRanges([{ type: 'melee', meleeRange: 5 }])).toBeNull();
    expect(weaponRanges([{ ...bow, broken: true }])).toBeNull();
    expect(weaponRanges([{ type: 'ranged', ranges: [] }])).toBeNull();
  });
});

describe('roundEffects', () => {
  it('adds the bleeding of the injuries to the stored effects', () => {
    expect(roundEffects({ effects: [{ status: 'stunned', value: 2 }], bleeding: 3 })).toEqual([
      { status: 'stunned', value: 2 },
      { status: 'bleeding', value: 3 },
    ]);
    const injuries = [{ bleeding: 2 }, { bleeding: 4, status: 'healed' }, { bleeding: 1 }];
    expect(roundEffects({ injuries })).toEqual([{ status: 'bleeding', value: 3 }]);
  });

  it('adds none without bleeding or for a dead actor', () => {
    expect(roundEffects({ effects: [], bleeding: 0 })).toEqual([]);
    expect(roundEffects({ effects: [{ status: 'dead' }], bleeding: 5 })).toEqual([{ status: 'dead' }]);
  });
});
