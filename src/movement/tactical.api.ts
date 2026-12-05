import type { AuthContextProps } from 'react-oidc-context';
import { callApi } from '@labcabrera-rmu/rmu-react-shared-lib';
import type { RoundAction } from '../round/round';

const apiTacticalUrl = process.env.RMU_API_TACTICAL_URI;

/** A movement action of rmu-api-tactical, as the board reads it. */
export type MovementAction = RoundAction;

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
