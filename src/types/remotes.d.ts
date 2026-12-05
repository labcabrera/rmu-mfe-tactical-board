// Contract of the module rmu-mfe-tactical exposes (its src/exposed/MovementAction.tsx). Module Federation does not
// check it at build time: keep both in step.
declare module 'tactical/MovementAction' {
  import type { FC } from 'react';

  export type ResolvedMovementAction = {
    id: string;
    actorId: string;
    movement: { calculated: { distance: number } | null } | null;
  };

  const MovementAction: FC<{
    gameId: string;
    actionId: string;
    onResolved?: (action: ResolvedMovementAction) => void;
    onDeleted?: () => void;
  }>;
  export default MovementAction;
}
