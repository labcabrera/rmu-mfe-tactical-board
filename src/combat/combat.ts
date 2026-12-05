// Combat on the board (workspace spec 107): what the layout adds to the attacks of rmu-api-tactical. The rules and the
// screens are the ones of the combat dashboard; the board only measures.
import type { Point } from '../board/geometry';
import type { RoundAction } from '../round/round';

/** Radius of a token, in feet: it fills a 5' square. */
export const tokenRadiusFeet = 2.5;

const closedStatuses = ['completed', 'interrupted', 'expired', 'carried'];
export const isActionClosed = (action: RoundAction): boolean => closedStatuses.includes(action.status);
export const isAttack = (action: RoundAction): boolean =>
  action.actionType === 'melee_attack' || action.actionType === 'ranged_attack';

const tenth = (value: number) => Math.round(value * 10) / 10;

/** Feet between the edges of two tokens (workspace spec 107, decision 4): 0 when they touch or overlap. */
export const edgeDistance = (a: Point, b: Point): number =>
  tenth(Math.max(0, Math.hypot(a.x - b.x, a.y - b.y) - 2 * tokenRadiusFeet));

/** How far every other placed actor is from one, by actor; empty when that one is not on the board. */
export function distancesFrom(actorId: string, positions: Record<string, Point>): Record<string, number> {
  const from = positions[actorId];
  if (!from) return {};
  return Object.fromEntries(
    Object.entries(positions)
      .filter(([id]) => id !== actorId)
      .map(([id, position]) => [id, edgeDistance(from, position)])
  );
}

/** The actor whose token is under a point, other than `exclude`; the nearest when several are. */
export function actorAt(point: Point, positions: Record<string, Point>, exclude?: string): string | undefined {
  let best: { id: string; distance: number } | undefined;
  for (const [id, position] of Object.entries(positions)) {
    if (id === exclude) continue;
    const distance = Math.hypot(position.x - point.x, position.y - point.y);
    if (distance <= tokenRadiusFeet + 0.5 && (!best || distance < best.distance)) best = { id, distance };
  }
  return best?.id;
}

export type AttackLine = { id: string; actorId: string; targetId: string; done: boolean };

/** One line per attack with a target, between actors that are on the board; an attack still open is not `done`. */
export function attackLines(actions: RoundAction[], positions: Record<string, Point>): AttackLine[] {
  const seen = new Set<string>();
  return actions.filter(isAttack).flatMap((action) =>
    (action.attacks ?? []).flatMap((attack) => {
      const targetId = attack.modifiers?.targetId;
      const id = `${action.id}:${targetId}`;
      if (!targetId || seen.has(id) || !positions[action.actorId] || !positions[targetId]) return [];
      seen.add(id);
      return [{ id, actorId: action.actorId, targetId, done: isActionClosed(action) }];
    })
  );
}
