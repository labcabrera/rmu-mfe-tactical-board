// The round of the tactical game as the board shows it: who has the initiative, who has declared in the phase and
// what the next step is. The rules are the ones of the combat dashboard of rmu-mfe-tactical (`ap-service.ts`).
/** What the board reads of an action of rmu-api-tactical. Distances are in feet. */
export type RoundAction = {
  id: string;
  actorId: string;
  round: number;
  actionType: string;
  freeAction: boolean;
  phaseStart: number;
  phaseEnd?: number | null;
  status: string;
  movement: { calculated: { distance: number; distanceAdjusted?: number } | null } | null;
  /** The weapons of an attack, each with its target and, once rolled, what it did. */
  attacks?: {
    modifiers?: { targetId?: string };
    results?: {
      fumble?: unknown;
      attackTableEntry?: { damage?: number } | null;
      criticals?: { result?: { damage?: number } | null }[];
    } | null;
  }[];
  /** Action points spent on it, and the least and the most its type takes. */
  actionPoints?: number | null;
  apProfile?: { min: number; max: number } | null;
  /** Penalty of resolving it with its action points now (0 or negative). */
  readinessPenalty?: number | null;
  /** The action of the round before that this one goes on with. */
  continuesActionId?: string | null;
  otherAction?: { kind: string } | null;
  medical?: { procedure: string } | null;
  /** Whether it can be resolved yet, by its action points: `blocked`, `unreachable`, `ready`, `optimal`... */
  readiness?: string | null;
  resolution?: { mode?: string } | null;
  maneuver?: {
    skillId?: string | null;
    modifiers?: { skillId?: string | null } | null;
    progress?: number | null;
    result?: { result?: string; percent?: number | null } | null;
  } | null;
  spell?: { result?: string | null; spell?: { name: string } | null } | null;
};

export type RoundActor = {
  actorId: string;
  npcId?: string;
  /** Path of its image, as Tactical stores it. */
  imageUrl?: string;
  /** Total of the initiative, null until it is rolled. */
  initiative: number | null;
  effects: { status: string; value?: number }[];
  /** Hit points now and at full health. */
  hp?: { current: number; max: number };
  apCapacity?: number[];
  /** Action points used or lost in the round, by phase; absent in older actor rounds. */
  apLedger?: { phase: number; ap: number; kind?: string }[];
  /** Base movement rate, in feet. */
  bmr?: number;
  /** How far its melee attacks reach, in feet; null for an actor with a ranged weapon, or out of the fight. */
  engagementRange?: number | null;
  /** How far its ranged weapon shoots, band by band; null without one. */
  weaponRanges?: WeaponRanges | null;
  /** Whether it has a melee attack, and a ranged one. */
  melee?: boolean;
  ranged?: boolean;
};

/** An attack of the actor round, as far as its reach goes. */
export type RoundAttack = {
  type: string;
  attackName?: string;
  meleeRange?: number | null;
  broken?: boolean;
  /** Bands of a ranged attack, in feet, each with its modifier to the attack. */
  ranges?: { from: number; to: number; bonus: number }[];
};

/** Reach of a melee attack whose own is not known (NPCs, older actor rounds): one square. */
export const defaultEngagementRange = 5;

/**
 * The zone an actor threatens around it: the longest reach of its melee attacks. Whoever carries a ranged weapon (a
 * bow, a crossbow) has none; a weapon that can also be thrown is still a melee one.
 */
export function engagementRange(attacks: RoundAttack[]): number | null {
  const usable = attacks.filter((attack) => !attack.broken);
  if (usable.some((attack) => attack.type === 'ranged')) return null;
  const melee = usable.filter((attack) => attack.type === 'melee');
  if (melee.length === 0) return null;
  return Math.max(...melee.map((attack) => attack.meleeRange || defaultEngagementRange));
}

/** The bands of a ranged weapon, nearest first: up to how many feet each one goes and what it adds to the attack. */
export type WeaponRanges = { name: string; bands: { to: number; bonus: number }[] };

/**
 * The range bands of the ranged weapon of an actor: of its first usable ranged attack that has any. A melee weapon that
 * can also be thrown is not a ranged attack here.
 */
export function weaponRanges(attacks: RoundAttack[]): WeaponRanges | null {
  const attack = attacks.find((each) => each.type === 'ranged' && !each.broken && (each.ranges?.length ?? 0) > 0);
  if (!attack) return null;
  const bands = (attack.ranges ?? [])
    .filter((range) => range.to > 0)
    .map(({ to, bonus }) => ({ to, bonus }))
    .sort((a, b) => a.to - b.to);
  return bands.length > 0 ? { name: attack.attackName ?? '', bands } : null;
}

export type ActorProfile =
  | { kind: 'character'; level: number; professionId: string; race: string | null; caster: boolean }
  | { kind: 'npc'; level: number; category: string };

export type ActorSort = 'name' | 'initiative';

/** Where an actor stands in the declarations of a phase: with an action in it, without one, or the next to declare. */
export type PhaseDeclaration = 'declared' | 'pending' | 'turn';

const downStatuses = ['dead', 'dying', 'unconscious', 'unconcious'];
const hasEffect = (actor: RoundActor, statuses: string[]) =>
  actor.effects.some((effect) => statuses.includes(effect.status));

/** Dead, dying or unconscious: out of the fight. */
export const isDown = (actor: RoundActor): boolean => hasEffect(actor, downStatuses);

function cannotActInPhase(actor: RoundActor, phase: number): boolean {
  if (isDown(actor) || hasEffect(actor, ['flatfooted'])) return true;
  if (actor.apCapacity?.length) {
    return actor.apCapacity.every((points) => points === 0) || actor.apCapacity[phase - 1] === 0;
  }
  const surprise = actor.effects.find((effect) => effect.status === 'surprised');
  return !!surprise && phase <= (surprise.value ?? 2);
}

const takesPhase = (action: RoundAction, phase: number) =>
  action.phaseStart <= phase && (action.phaseEnd ?? phase) >= phase;

/**
 * The declarations of a phase, by actor. Actors that cannot act in it are left out. Among the ones without an action,
 * it is the turn of the highest initiative (every one of them on a tie); without initiatives rolled, of nobody.
 */
export function phaseDeclarations(
  actors: RoundActor[],
  actions: RoundAction[],
  phase: number
): Map<string, PhaseDeclaration> {
  const busy = new Set(actions.filter((action) => takesPhase(action, phase)).map((action) => action.actorId));
  const pending = actors.filter((actor) => !busy.has(actor.actorId) && !cannotActInPhase(actor, phase));
  const initiatives = pending.flatMap((actor) => (actor.initiative === null ? [] : [actor.initiative]));
  const top = initiatives.length > 0 ? Math.max(...initiatives) : null;
  const result = new Map<string, PhaseDeclaration>();
  for (const actor of actors) {
    if (pending.includes(actor)) {
      result.set(actor.actorId, top !== null && actor.initiative === top ? 'turn' : 'pending');
    } else if (busy.has(actor.actorId)) {
      result.set(actor.actorId, 'declared');
    }
  }
  return result;
}

const PHASES = 4;
const closedStatuses = ['completed', 'interrupted', 'expired', 'carried'];
const isOpen = (action: RoundAction) => !closedStatuses.includes(action.status);
const isFreeMovement = (action: RoundAction) => action.actionType === 'movement' && action.freeAction;

/** Action points of a phase not used yet, as the combat dashboard counts them (`ap-service.ts`). */
function apFreeInPhase(actor: RoundActor, actions: RoundAction[], phase: number): number {
  const capacity = actor.apCapacity?.length ? (actor.apCapacity[phase - 1] ?? 0) : 1;
  const used = actor.apLedger
    ? actor.apLedger
        .filter((entry) => entry.phase === phase && entry.kind !== 'lost')
        .reduce((sum, entry) => sum + entry.ap, 0)
    : // Without a ledger: one point for each action that takes the phase.
      actions.filter((action) => action.actorId === actor.actorId && !action.freeAction && takesPhase(action, phase))
        .length;
  return Math.max(0, capacity - used);
}

/** What the mark over a token says of its actor in a phase (workspace spec 109). */
export type ActionMarker = 'available' | 'acting' | 'done';

/**
 * The action mark of each actor in a phase: `acting` with an open action that takes the phase, `available` with action
 * points left in it, `done` with none in it but some in the rest of the round. No entry for whoever cannot act or has
 * nothing left in the round. A free movement takes no action points and does not count.
 */
export function actionMarkers(actors: RoundActor[], actions: RoundAction[], phase: number): Map<string, ActionMarker> {
  const result = new Map<string, ActionMarker>();
  for (const actor of actors) {
    if (cannotActInPhase(actor, phase)) continue;
    const own = actions.filter((action) => action.actorId === actor.actorId && !isFreeMovement(action));
    if (own.some((action) => isOpen(action) && takesPhase(action, phase))) {
      result.set(actor.actorId, 'acting');
    } else if (apFreeInPhase(actor, own, phase) > 0) {
      result.set(actor.actorId, 'available');
    } else {
      let later = 0;
      for (let next = phase + 1; next <= PHASES; next++) later += apFreeInPhase(actor, own, next);
      if (later > 0) result.set(actor.actorId, 'done');
    }
  }
  return result;
}

/** Whether an actor may still move in a phase. */
export type MovementMarker = 'available' | 'used';

/**
 * The movement mark of each actor in a phase: `used` once it has declared a movement in it, normal or free (one
 * movement in a phase, workspace spec 109, decision 4), or carries one still open. No entry for whoever cannot act.
 */
export function movementMarkers(
  actors: RoundActor[],
  actions: RoundAction[],
  phase: number
): Map<string, MovementMarker> {
  const result = new Map<string, MovementMarker>();
  for (const actor of actors) {
    if (cannotActInPhase(actor, phase)) continue;
    const moved = actions.some(
      (action) =>
        action.actorId === actor.actorId &&
        action.actionType === 'movement' &&
        (action.phaseStart === phase || (isOpen(action) && takesPhase(action, phase)))
    );
    result.set(actor.actorId, moved ? 'used' : 'available');
  }
  return result;
}

/** How full the health bar of a token is (0 to 1) and how bad that is. */
export type Health = { ratio: number; level: 'good' | 'hurt' | 'critical' };

/**
 * The health bar of an actor: its hit points over its maximum, never below empty nor above full. `hurt` from half down
 * and `critical` from a quarter down. Undefined without hit points to show.
 */
export function health(hp: { current: number; max: number } | undefined): Health | undefined {
  if (!hp || !(hp.max > 0)) return undefined;
  const ratio = Math.min(1, Math.max(0, hp.current / hp.max));
  return { ratio, level: ratio <= 0.25 ? 'critical' : ratio <= 0.5 ? 'hurt' : 'good' };
}

/** By name, or by initiative from the highest; actors without one go last, by name. */
export function sortActors<T extends { id: string; name: string }>(
  actors: T[],
  sort: ActorSort,
  initiatives: Map<string, number | null>
): T[] {
  const byName = (a: T, b: T) => a.name.localeCompare(b.name);
  if (sort === 'name') return actors.slice().sort(byName);
  const of = (actor: T) => initiatives.get(actor.id) ?? Number.NEGATIVE_INFINITY;
  return actors.slice().sort((a, b) => of(b) - of(a) || byName(a, b));
}
