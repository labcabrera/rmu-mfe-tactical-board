// Contract of the module rmu-mfe-tactical exposes (its src/exposed/BoardCombat.tsx). Module Federation does not
// check it at build time: keep both in step.
declare module 'tactical/BoardCombat' {
  import type { FC } from 'react';

  /** What the board reads of an action the remote hands back. */
  export type RemoteAction = {
    id: string;
    actorId: string;
    actionType: string;
    status: string;
    movement?: { calculated?: { distance: number } | null } | null;
  };

  const BoardCombat: FC<{
    gameId: string;
    /** Where the step buttons of the round are rendered; not used with `headerContainer`. */
    stepsContainer?: HTMLElement | null;
    /** Where the round header of the dashboard is rendered: round, phase stepper, order and step buttons. */
    headerContainer?: HTMLElement | null;
    /** The order of the actors, shown in the header; rolling every initiative there changes it. */
    sort?: 'name' | 'initiative';
    onSortChange?: (sort: 'name' | 'initiative') => void;
    /** The actor whose action palette is open, and the element it hangs from. */
    declare?: { actorId: string; anchorEl: HTMLElement | null } | null;
    onDeclareClose: () => void;
    onDeclared: (action: RemoteAction) => void;
    /** The action open in the resolution dialog. */
    actionId?: string | null;
    /** Feet from the actor of the open action to every other one, and the target clicked on the board. */
    targeting?: { distances: Record<string, number>; targetId?: string | null } | null;
    onActionClose: () => void;
    onActionChanged?: (action: RemoteAction) => void;
    /** The game, the round or its actions changed in the remote. */
    onChanged: () => void;
    /** Bump it after changing the combat outside the remote. */
    refreshToken?: number;
  }>;
  export default BoardCombat;
}
