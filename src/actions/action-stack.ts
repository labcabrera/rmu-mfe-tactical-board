// The actions of the selected actor as the board stacks them (workspace spec 112): in which order, and what each
// rectangle says. The rectangle is the one of the phase timeline of the combat dashboard of rmu-mfe-tactical; keep
// these rules in step with its `action-view.ts`.
import type { RoundAction } from '../round/round';
import { barActionState, type BarActionState } from './action-bar';

/**
 * The actions of an actor in the round, the ones declared in the first phases first. One that goes on from the round
 * before started earlier than any other; within a phase they keep the order Tactical gives them.
 */
export function actorActionStack(actions: RoundAction[], actorId: string): RoundAction[] {
  return actions
    .filter((action) => action.actorId === actorId)
    .map((action, index) => ({ action, index }))
    .sort(
      (a, b) =>
        Number(!!b.action.continuesActionId) - Number(!!a.action.continuesActionId) ||
        a.action.phaseStart - b.action.phaseStart ||
        a.index - b.index
    )
    .map(({ action }) => action);
}

const fumbled = (action: RoundAction) => !!action.attacks?.some((attack) => attack.results?.fumble);

/** State of the marker of an action: the one of the bar, and a fumbled attack counts as failed. */
export function stackActionState(action: RoundAction): BarActionState {
  return action.status === 'completed' && fumbled(action) ? 'failed' : barActionState(action);
}

/** Action points spent on an action over the most its type takes; the spent ones alone without a profile. */
export function stackActionPoints(action: RoundAction): { ap: number; max?: number } | null {
  if (action.actionPoints === null || action.actionPoints === undefined) return null;
  return action.apProfile?.max ? { ap: action.actionPoints, max: action.apProfile.max } : { ap: action.actionPoints };
}

/** What names an action besides its type. */
export type StackName =
  | { kind: 'skill'; skillId: string }
  | { kind: 'spell'; name: string }
  | { kind: 'procedure'; procedure: string }
  | { kind: 'other'; other: string }
  | { kind: 'type'; actionType: string };

export function stackActionName(action: RoundAction): StackName {
  const skillId = action.maneuver?.modifiers?.skillId || action.maneuver?.skillId;
  if (action.maneuver && skillId) return { kind: 'skill', skillId };
  if (action.spell?.spell?.name) return { kind: 'spell', name: action.spell.spell.name };
  if (action.medical) return { kind: 'procedure', procedure: action.medical.procedure };
  if (action.otherAction) return { kind: 'other', other: action.otherAction.kind };
  return { kind: 'type', actionType: action.actionType };
}

/** What a finished action came to, as far as the board tells it in a word. */
export type StackResult =
  | { kind: 'status'; status: string }
  | { kind: 'fumble' }
  | { kind: 'damage'; damage: number }
  | { kind: 'miss' }
  | { kind: 'distance'; feet: number }
  | { kind: 'spell'; result: string }
  | { kind: 'maneuver'; result: string }
  | { kind: 'percent'; percent: number };

const endedStatuses = ['interrupted', 'expired', 'carried', 'held'];

export function stackActionResult(action: RoundAction): StackResult | null {
  if (endedStatuses.includes(action.status)) return { kind: 'status', status: action.status };
  if (action.status !== 'completed') return null;
  if (action.attacks?.length) {
    if (fumbled(action)) return { kind: 'fumble' };
    const damage = action.attacks.reduce(
      (total, attack) =>
        total +
        (attack.results?.attackTableEntry?.damage ?? 0) +
        (attack.results?.criticals ?? []).reduce((sum, critical) => sum + (critical.result?.damage ?? 0), 0),
      0
    );
    return damage > 0 ? { kind: 'damage', damage } : { kind: 'miss' };
  }
  const moved = action.movement?.calculated;
  // The distance the board draws as the circle of the movement, not the one adjusted for the dashboard.
  if (moved) return { kind: 'distance', feet: moved.distance };
  if (action.spell?.result) return { kind: 'spell', result: action.spell.result };
  const maneuver = action.maneuver?.result;
  if (maneuver?.result) return { kind: 'maneuver', result: maneuver.result };
  if (maneuver?.percent !== undefined && maneuver.percent !== null)
    return { kind: 'percent', percent: action.maneuver?.progress ?? maneuver.percent };
  return null;
}
