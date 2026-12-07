// The actions of the selected actor as the board stacks them (workspace spec 112): in which order, and what each
// rectangle says. The rectangle is the one of the phase timeline of the combat dashboard of rmu-mfe-tactical; keep
// these rules in step with its `action-view.ts`.
import { cannotActInPhase, type RoundAction, type RoundActor } from '../round/round';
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

/** Where an action goes in the phase timeline: the phase columns it spans (1-based, both included) and its row. */
export type TimelinePlacement = {
  action: RoundAction;
  start: number;
  end: number;
  row: number;
  /** It goes on from the round before: it started earlier than the first column. */
  carried: boolean;
};

/**
 * The actions of an actor laid over the phase columns of the round, as the combat dashboard does (workspace spec 114;
 * `assignRows` of `ActorActions` in rmu-mfe-tactical, keep both in step): each one spans from the phase it was declared
 * in to the phase it ended in, an open one up to the phase in course. Actions that share a phase go in different
 * rows: each takes the first row it fits in, the ones that start earlier first and, from the same phase, the longest
 * first.
 */
export function timelinePlacement(
  actions: RoundAction[],
  phases: number,
  currentPhase: number
): { placement: TimelinePlacement[]; rows: number } {
  const clamp = (phase: number) => Math.max(1, Math.min(phases, phase));
  const items = actions.map((action, index) => {
    const start = clamp(action.phaseStart);
    return {
      action,
      index,
      start,
      end: Math.max(start, clamp(action.phaseEnd ?? currentPhase)),
      carried: !!action.continuesActionId,
    };
  });
  items.sort((a, b) => a.start - b.start || b.end - b.start - (a.end - a.start) || a.index - b.index);
  const rowEnds: number[] = [];
  const placement = items.map(({ action, start, end, carried }) => {
    let row = rowEnds.findIndex((rowEnd) => start > rowEnd);
    if (row < 0) row = rowEnds.length;
    rowEnds[row] = end;
    return { action, start, end, row, carried };
  });
  return { placement, rows: rowEnds.length };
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

/** One action of an actor over its token: the icon of its type in the color of its state. */
export type TokenActionMark = { actionId: string; actionType: string; state: BarActionState };

/**
 * What a token says of the actions of its actor in the round (workspace spec 114): one mark per action, the first
 * declared first, and how many more do not fit. Without marks its actor has declared nothing.
 */
export type TokenActions = {
  marks: TokenActionMark[];
  more: number;
  /** The state that asks for attention first, for a token too small on screen for its marks. */
  urgent: BarActionState | null;
};

const closedStates: BarActionState[] = ['resolved', 'failed'];
// Ready to resolve, then declared, then failed, then resolved.
const urgency = (state: BarActionState) =>
  state === 'optimal' ? 0 : state === 'failed' ? 2 : state === 'resolved' ? 3 : 1;

/**
 * The action marks of each actor that can act in the phase. Free movements have no mark: there is one in every phase
 * and the movement badge of the token already tells them, so an actor with nothing else counts as having declared
 * nothing. With more actions than `limit`, the ones not over yet go first and the rest are counted.
 */
export function tokenActionMarks(
  actors: RoundActor[],
  actions: RoundAction[],
  phase: number,
  limit = 4
): Map<string, TokenActions> {
  const result = new Map<string, TokenActions>();
  for (const actor of actors) {
    if (cannotActInPhase(actor, phase)) continue;
    const all = actorActionStack(actions, actor.actorId)
      .filter((action) => !(action.freeAction && action.actionType === 'movement'))
      .map((action) => ({ actionId: action.id, actionType: action.actionType, state: stackActionState(action) }));
    let marks = all;
    if (all.length > limit) {
      const open = all.filter((mark) => !closedStates.includes(mark.state));
      const kept = new Set([...open, ...all.filter((mark) => closedStates.includes(mark.state))].slice(0, limit - 1));
      marks = all.filter((mark) => kept.has(mark));
    }
    const urgent = all.reduce<BarActionState | null>(
      (most, mark) => (most === null || urgency(mark.state) < urgency(most) ? mark.state : most),
      null
    );
    result.set(actor.actorId, { marks, more: all.length - marks.length, urgent });
  }
  return result;
}
