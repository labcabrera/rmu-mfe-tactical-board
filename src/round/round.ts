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
  movement: { calculated: { distance: number } | null } | null;
};

export type RoundActor = {
  actorId: string;
  npcId?: string;
  /** Total of the initiative, null until it is rolled. */
  initiative: number | null;
  effects: { status: string; value?: number }[];
  apCapacity?: number[];
  /** Base movement rate, in feet. */
  bmr?: number;
  /** How far its melee attacks reach, in feet; null for an actor with a ranged weapon, or out of the fight. */
  engagementRange?: number | null;
};

/** An attack of the actor round, as far as its reach goes. */
export type RoundAttack = { type: string; meleeRange?: number | null; broken?: boolean };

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

export type ActorProfile =
  | { kind: 'character'; level: number; professionId: string; race: string | null }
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

/** Actors that roll initiative (able to, and not flatfooted) and have not done it. */
export const missingInitiatives = (actors: RoundActor[]): RoundActor[] =>
  actors.filter((actor) => actor.initiative === null && !isDown(actor) && !hasEffect(actor, ['flatfooted']));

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

export type NextStep = { kind: 'phase'; phase: number } | { kind: 'upkeep' } | { kind: 'round'; round: number };

/** What starting the next step of the game does, as the main button of the combat dashboard. */
export function nextStep(phase: string, round: number): NextStep {
  if (phase === 'declare_initiative') return { kind: 'phase', phase: 1 };
  if (phase === 'upkeep') return { kind: 'round', round: round + 1 };
  const current = Number(/^phase_(\d+)$/.exec(phase)?.[1] ?? 4);
  return current >= 4 ? { kind: 'upkeep' } : { kind: 'phase', phase: current + 1 };
}
