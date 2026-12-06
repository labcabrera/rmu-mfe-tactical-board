// The action bar of the selected actor (workspace spec 110): what each of its buttons can do now and what the actor
// has already declared with it. The board paints the bar itself (decision 1), so the availability rules here mirror
// the ones of the action palette of the combat dashboard (`palette-rules.ts` and `usePaletteGroups.ts` of
// rmu-mfe-tactical); the API still has the last word when the action is declared.
import type { RoundAction, RoundActor } from '../round/round';

/** The buttons of the bar, in the order they are shown. The keys of the actions are the ones of the palette entries. */
export const barKeys = [
  'movement',
  'free-movement',
  'melee_attack',
  'ranged_attack',
  'dodge',
  'draw_and_load',
  'maneuver',
  'perception',
  'cast_spell',
  'face',
  'more',
] as const;
export type BarKey = (typeof barKeys)[number];

/** State of a declared action, as the combat dashboard marks it (`actionState` of rmu-mfe-tactical). */
export type BarActionState =
  'pending' | 'waiting' | 'resolved' | 'failed' | 'blocked' | 'unreachable' | 'optimal' | 'held';

/** Why a button cannot be used now. */
export type BarReason =
  | 'not-in-phase'
  | 'not-placed'
  | 'down'
  | 'flatfooted'
  | 'surprised'
  | 'no-ap'
  | 'fear'
  | 'has-moved'
  | 'no-melee'
  | 'no-ranged'
  | 'dodge-phase'
  | 'npc-spells'
  | 'no-spells';

export type BarButton = {
  key: BarKey;
  /** The first reason that keeps it from declaring; absent when it can be pressed. */
  unavailable?: BarReason;
  /** An action of the button that is not over: pressing the button opens it instead of declaring another (decision 3). */
  openActionId?: string;
  /** The actions of the round declared with the button, oldest first. */
  marks: { actionId: string; state: BarActionState }[];
};

const closedStatuses = ['completed', 'interrupted', 'expired', 'carried'];
const failures = ['failure', 'absolute-failure'];

export function barActionState(action: RoundAction): BarActionState {
  if (action.status === 'completed') {
    if (failures.includes(action.maneuver?.result?.result ?? '')) return 'failed';
    if (action.spell?.result && action.spell.result !== 'success') return 'failed';
    return 'resolved';
  }
  if (action.status === 'interrupted' || action.status === 'expired') return 'failed';
  if (action.status === 'carried' || action.status === 'parry') return 'waiting';
  if (action.status === 'held') return 'held';
  if (action.resolution?.mode === 'forced') return 'pending';
  switch (action.readiness) {
    case 'blocked':
    case 'unreachable':
    case 'optimal':
    case 'held':
      return action.readiness;
    default:
      return 'pending';
  }
}

/**
 * The marks a button draws: one for each state among its actions, the latest action of each. Several actions that ended
 * the same way (two free movements already resolved) do not repeat their mark.
 */
export function shownMarks(marks: BarButton['marks']): BarButton['marks'] {
  const latest = new Map<BarActionState, BarButton['marks'][number]>();
  for (const mark of marks) {
    latest.delete(mark.state);
    latest.set(mark.state, mark);
  }
  return [...latest.values()];
}

/** The button an action of the round belongs to: the one that declares its type, or "More" for the rest. */
export function barKeyOf(action: RoundAction): BarKey {
  switch (action.actionType) {
    case 'movement':
      return action.freeAction ? 'free-movement' : 'movement';
    case 'melee_attack':
    case 'ranged_attack':
    case 'dodge':
    case 'draw_and_load':
    case 'perception':
      return action.actionType;
    case 'maneuver':
      // Perception is declared as a maneuver with its skill; the ones of talents and effects come from "More".
      if (action.maneuver?.skillId === 'perception') return 'perception';
      return action.freeAction ? 'more' : 'maneuver';
    case 'cast_spell':
      return action.freeAction ? 'more' : 'cast_spell';
    default:
      return 'more';
  }
}

export type BarInput = {
  /** The actor in the round; undefined when its round could not be read. */
  actor: RoundActor | undefined;
  /** Its actions of the round. */
  actions: RoundAction[];
  /** The action phase of the game, 1 to 4; null in the initiative, the upkeep or a game not in progress. */
  phase: number | null;
  /** Whether its token is on the board. */
  placed: boolean;
  /** Whether it may declare another movement now (`canDeclareMovement`). */
  mayMove: boolean;
  npc: boolean;
  /** Whether its sheet casts spells; undefined when the sheet could not be read: the API decides. */
  caster?: boolean;
};

const hasEffect = (actor: RoundActor, statuses: string[]) =>
  actor.effects.some((effect) => statuses.includes(effect.status));

/** What keeps the actor from declaring anything in the phase. */
function roundReason(actor: RoundActor | undefined, phase: number): BarReason | undefined {
  if (!actor) return undefined;
  if (hasEffect(actor, ['dead', 'dying', 'unconscious', 'unconcious'])) return 'down';
  if (hasEffect(actor, ['flatfooted'])) return 'flatfooted';
  const surprise = actor.effects.find((effect) => effect.status === 'surprised');
  const noCapacity = actor.apCapacity?.length
    ? actor.apCapacity.every((points) => points === 0) || actor.apCapacity[phase - 1] === 0
    : !!surprise && phase <= (surprise.value ?? 2);
  return noCapacity ? (surprise ? 'surprised' : 'no-ap') : undefined;
}

/** What only that button asks for. */
function ownReason(key: BarKey, { actor, phase, placed, mayMove, npc, caster }: BarInput): BarReason | undefined {
  switch (key) {
    case 'movement':
    case 'free-movement':
      return !placed ? 'not-placed' : mayMove ? undefined : 'has-moved';
    case 'melee_attack':
      return actor && !actor.melee ? 'no-melee' : undefined;
    case 'ranged_attack':
      return actor && !actor.ranged ? 'no-ranged' : undefined;
    case 'dodge':
      // A full dodge takes the four action points of the round: it only starts in the first phase.
      return (phase ?? 1) > 1 ? 'dodge-phase' : undefined;
    case 'cast_spell':
      return npc ? 'npc-spells' : caster === false ? 'no-spells' : undefined;
    default:
      return undefined;
  }
}

/**
 * The buttons of the bar of an actor. Facing is not an action of the round: it only needs the token on the board.
 * Routed and broken actors only move or dodge. A button with an action still open stays usable whatever the rules
 * say of a new declaration, since pressing it opens that action.
 */
export function actionBar(input: BarInput): BarButton[] {
  const { actor, actions, phase, placed } = input;
  const general = phase === null ? 'not-in-phase' : roundReason(actor, phase);
  const fleeing = !!actor && hasEffect(actor, ['fear-routed', 'fear-broken']);
  const ordered = actions.slice().sort((a, b) => a.phaseStart - b.phaseStart);
  return barKeys.map((key) => {
    if (key === 'face') return { key, marks: [], unavailable: placed ? undefined : 'not-placed' };
    const own = ordered.filter((action) => barKeyOf(action) === key);
    const marks = own.map((action) => ({ actionId: action.id, state: barActionState(action) }));
    const open = key === 'more' ? undefined : own.find((action) => !closedStatuses.includes(action.status));
    if (open) return { key, marks, openActionId: open.id };
    const flees = key === 'movement' || key === 'free-movement' || key === 'dodge' || key === 'more';
    const unavailable = general ?? ownReason(key, input) ?? (fleeing && !flees ? 'fear' : undefined);
    return { key, marks, unavailable };
  });
}

/** An attack nobody has chosen a target for: opening it asks for one on the map first (decision 6). */
export function needsTarget(action: RoundAction): boolean {
  if (action.actionType !== 'melee_attack' && action.actionType !== 'ranged_attack') return false;
  if (closedStatuses.includes(action.status)) return false;
  return !(action.attacks ?? []).some((attack) => !!attack.modifiers?.targetId);
}
