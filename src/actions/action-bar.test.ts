import { describe, expect, it } from 'vitest';
import type { RoundAction, RoundActor } from '../round/round';
import {
  actionBar,
  barActionState,
  barKeyOf,
  needsTarget,
  shownMarks,
  type BarInput,
  type BarKey,
} from './action-bar';

const actor = (extra: Partial<RoundActor> = {}): RoundActor => ({
  actorId: 'a',
  initiative: 10,
  effects: [],
  apCapacity: [1, 1, 1, 1],
  melee: true,
  ranged: true,
  ...extra,
});

const action = (extra: Partial<RoundAction> = {}): RoundAction => ({
  id: 'x',
  actorId: 'a',
  round: 1,
  actionType: 'melee_attack',
  freeAction: false,
  phaseStart: 1,
  status: 'declared',
  movement: null,
  ...extra,
});

const bar = (extra: Partial<BarInput> = {}) => {
  const buttons = actionBar({
    actor: actor(),
    actions: [],
    phase: 1,
    placed: true,
    mayMove: true,
    npc: false,
    caster: true,
    ...extra,
  });
  return (key: BarKey) => buttons.find((button) => button.key === key)!;
};

describe('actionBar', () => {
  it('offers every button to an actor that can act', () => {
    const button = bar();
    for (const key of ['movement', 'melee_attack', 'ranged_attack', 'dodge', 'maneuver', 'cast_spell', 'face', 'more'])
      expect(button(key as BarKey).unavailable).toBeUndefined();
  });

  it('only faces outside the action phases', () => {
    const button = bar({ phase: null });
    expect(button('melee_attack').unavailable).toBe('not-in-phase');
    expect(button('more').unavailable).toBe('not-in-phase');
    expect(button('face').unavailable).toBeUndefined();
  });

  it('gives the reason of each button', () => {
    expect(bar({ mayMove: false })('movement').unavailable).toBe('has-moved');
    expect(bar({ mayMove: false })('free-movement').unavailable).toBe('has-moved');
    expect(bar({ placed: false })('movement').unavailable).toBe('not-placed');
    expect(bar({ placed: false })('face').unavailable).toBe('not-placed');
    expect(bar({ actor: actor({ melee: false }) })('melee_attack').unavailable).toBe('no-melee');
    expect(bar({ actor: actor({ ranged: false }) })('ranged_attack').unavailable).toBe('no-ranged');
    expect(bar({ phase: 2 })('dodge').unavailable).toBe('dodge-phase');
    expect(bar({ npc: true })('cast_spell').unavailable).toBe('npc-spells');
    expect(bar({ caster: false })('cast_spell').unavailable).toBe('no-spells');
    expect(bar({ caster: undefined })('cast_spell').unavailable).toBeUndefined();
  });

  it('stops whoever cannot act in the phase', () => {
    expect(bar({ actor: actor({ effects: [{ status: 'flatfooted' }] }) })('maneuver').unavailable).toBe('flatfooted');
    expect(bar({ actor: actor({ effects: [{ status: 'dead' }] }) })('movement').unavailable).toBe('down');
    expect(bar({ actor: actor({ apCapacity: [0, 1, 1, 1] }) })('melee_attack').unavailable).toBe('no-ap');
    const surprised = actor({ apCapacity: [0, 0, 1, 1], effects: [{ status: 'surprised', value: 2 }] });
    expect(bar({ actor: surprised, phase: 2 })('melee_attack').unavailable).toBe('surprised');
    expect(bar({ actor: surprised, phase: 3 })('melee_attack').unavailable).toBeUndefined();
  });

  it('lets a routed actor only move or dodge', () => {
    const button = bar({ actor: actor({ effects: [{ status: 'fear-routed' }] }) });
    expect(button('melee_attack').unavailable).toBe('fear');
    expect(button('maneuver').unavailable).toBe('fear');
    expect(button('movement').unavailable).toBeUndefined();
    expect(button('dodge').unavailable).toBeUndefined();
  });

  it('marks what is declared and opens the action that is not over', () => {
    const actions = [
      action({ id: 'done', status: 'completed' }),
      action({ id: 'open', phaseStart: 2, readiness: 'blocked' }),
      action({ id: 'other', actionType: 'medical' }),
    ];
    const button = bar({ actions, phase: 2, actor: actor({ melee: false }) });
    expect(button('melee_attack')).toEqual({
      key: 'melee_attack',
      openActionId: 'open',
      marks: [
        { actionId: 'done', state: 'resolved' },
        { actionId: 'open', state: 'blocked' },
      ],
    });
    // "More" always opens the palette: its actions are opened from the list.
    expect(button('more').openActionId).toBeUndefined();
    expect(button('more').marks).toEqual([{ actionId: 'other', state: 'pending' }]);
    expect(button('ranged_attack').marks).toEqual([]);
  });
});

describe('barKeyOf', () => {
  it('sends each action to the button that declares it', () => {
    expect(barKeyOf(action({ actionType: 'movement' }))).toBe('movement');
    expect(barKeyOf(action({ actionType: 'movement', freeAction: true }))).toBe('free-movement');
    expect(barKeyOf(action({ actionType: 'maneuver', maneuver: { skillId: 'perception' } }))).toBe('perception');
    expect(barKeyOf(action({ actionType: 'maneuver', maneuver: { skillId: 'climbing' } }))).toBe('maneuver');
    expect(barKeyOf(action({ actionType: 'maneuver', freeAction: true }))).toBe('more');
    expect(barKeyOf(action({ actionType: 'cast_spell' }))).toBe('cast_spell');
    expect(barKeyOf(action({ actionType: 'cast_spell', freeAction: true }))).toBe('more');
    expect(barKeyOf(action({ actionType: 'stand_up' }))).toBe('more');
  });
});

describe('barActionState', () => {
  it('follows the status and the readiness of the action', () => {
    expect(barActionState(action())).toBe('pending');
    expect(barActionState(action({ readiness: 'optimal' }))).toBe('optimal');
    expect(barActionState(action({ readiness: 'unreachable' }))).toBe('unreachable');
    expect(barActionState(action({ readiness: 'blocked', resolution: { mode: 'forced' } }))).toBe('pending');
    expect(barActionState(action({ status: 'held' }))).toBe('held');
    expect(barActionState(action({ status: 'parry' }))).toBe('waiting');
    expect(barActionState(action({ status: 'interrupted' }))).toBe('failed');
    expect(barActionState(action({ status: 'completed' }))).toBe('resolved');
    const failed = action({ status: 'completed', maneuver: { skillId: 'x', result: { result: 'failure' } } });
    expect(barActionState(failed)).toBe('failed');
  });
});

describe('needsTarget', () => {
  it('asks for a target only for an open attack without one', () => {
    expect(needsTarget(action())).toBe(true);
    expect(needsTarget(action({ attacks: [{ modifiers: {} }] }))).toBe(true);
    expect(needsTarget(action({ attacks: [{ modifiers: { targetId: 'b' } }] }))).toBe(false);
    expect(needsTarget(action({ status: 'completed' }))).toBe(false);
    expect(needsTarget(action({ actionType: 'maneuver' }))).toBe(false);
  });
});

describe('shownMarks', () => {
  it('draws one mark for each state, the latest action of each', () => {
    const marks = [
      { actionId: 'first', state: 'resolved' as const },
      { actionId: 'open', state: 'pending' as const },
      { actionId: 'second', state: 'resolved' as const },
    ];
    expect(shownMarks(marks)).toEqual([
      { actionId: 'open', state: 'pending' },
      { actionId: 'second', state: 'resolved' },
    ]);
    expect(shownMarks([])).toEqual([]);
  });
});
