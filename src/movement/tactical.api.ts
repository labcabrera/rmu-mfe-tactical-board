import type { AuthContextProps } from 'react-oidc-context';
import { callApi } from '@labcabrera-rmu/rmu-react-shared-lib';

const apiTacticalUrl = process.env.RMU_API_TACTICAL_URI;

/** What the board reads of a movement action of rmu-api-tactical. Distances are in feet. */
export type MovementAction = {
  id: string;
  actorId: string;
  round: number;
  actionType: string;
  freeAction: boolean;
  phaseStart: number;
  status: string;
  movement: { calculated: { distance: number } | null } | null;
};

/** The movement actions of a round of the game. */
export async function fetchMovementActions(
  gameId: string,
  round: number,
  auth: AuthContextProps
): Promise<MovementAction[]> {
  const url = `${apiTacticalUrl}/actions?q=gameId==${encodeURIComponent(gameId)};round==${round}&size=1000`;
  const page = (await callApi(auth, url)) as { content?: MovementAction[] };
  return (page.content ?? []).filter((action) => action.actionType === 'movement');
}

/** Base movement rate of every actor in the round, in feet. */
export async function fetchBaseMovementRates(
  gameId: string,
  round: number,
  auth: AuthContextProps
): Promise<Map<string, number>> {
  const url = `${apiTacticalUrl}/actor-rounds?q=gameId==${encodeURIComponent(gameId)};round==${round}&page=0&size=100`;
  const page = (await callApi(auth, url)) as { content?: { actorId: string; movement?: { bmr?: number } }[] };
  return new Map(
    (page.content ?? []).flatMap(({ actorId, movement }) =>
      typeof movement?.bmr === 'number' ? [[actorId, movement.bmr] as const] : []
    )
  );
}

/** Declares a movement of the actor in the phase; Tactical applies its rules (who may declare, action points). */
export async function declareMovement(
  input: { gameId: string; actorId: string; phase: number; free: boolean },
  auth: AuthContextProps
): Promise<MovementAction> {
  return await callApi(auth, `${apiTacticalUrl}/actions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      gameId: input.gameId,
      actorId: input.actorId,
      actionType: 'movement',
      phaseStart: input.phase,
      freeAction: input.free,
    }),
  });
}
