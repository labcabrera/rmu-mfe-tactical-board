import { useState } from 'react';
import { useAuth } from 'react-oidc-context';
import { Button, Tooltip, Typography } from '@mui/material';
import {
  ConfirmDialog,
  randomizeInitiatives,
  startPhase,
  startRound,
  useNotify,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import type { BoardGame } from '../api/board.dto';
import { useBoardText } from '../i18n';
import { nextStep } from './round';

interface Props {
  game: BoardGame;
  /** Actors able to roll initiative that have not: the first phase waits for them. */
  missingInitiatives: number;
  /** Actors able to act without an action in the current phase: a reminder before moving on. */
  withoutAction: number;
  /** Movements declared and not resolved or placed yet. */
  openMovements: number;
  /** The game moved on: load it again. */
  onAdvanced(): void;
}

/**
 * The step buttons of the combat dashboard, for whoever manages the game: roll the initiatives and start the next
 * phase, the upkeep or the next round. Tactical decides what the step does to the open actions.
 */
const RoundControls = ({ game, missingInitiatives, withoutAction, openMovements, onAdvanced }: Props) => {
  const auth = useAuth();
  const notify = useNotify();
  const t = useBoardText();
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);

  const step = nextStep(game.phase, game.round);
  const label =
    step.kind === 'phase'
      ? t('board-start-phase', { phase: step.phase })
      : step.kind === 'upkeep'
        ? t('board-start-upkeep')
        : t('board-start-round', { round: step.round });
  const declaring = game.phase === 'declare_initiative';
  const blocked = declaring && missingInitiatives > 0;
  const inPhase = game.phase.startsWith('phase_');

  async function run(call: () => Promise<unknown>, done: string) {
    if (busy) return;
    setConfirm(false);
    setBusy(true);
    try {
      await call();
      notify.success(done);
      onAdvanced();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  }

  const advance = () =>
    void run(() => (game.phase === 'upkeep' ? startRound(game.id, auth) : startPhase(game.id, auth)), label);

  return (
    <>
      {declaring && (
        <Button
          variant="outlined"
          disabled={busy}
          onClick={() => void run(() => randomizeInitiatives(game.id, auth), t('board-initiatives-rolled'))}
        >
          {t('board-roll-initiatives')}
        </Button>
      )}
      <Tooltip title={blocked ? t('board-initiatives-missing', { count: missingInitiatives }) : ''}>
        <span>
          <Button
            variant="contained"
            color="secondary"
            disabled={busy || blocked}
            onClick={() => (inPhase && (withoutAction > 0 || openMovements > 0) ? setConfirm(true) : advance())}
          >
            {label}
          </Button>
        </span>
      </Tooltip>
      <ConfirmDialog
        open={confirm}
        title={label}
        confirmLabel={label}
        message={
          <>
            {withoutAction > 0 && <Typography>{t('board-step-without-action', { count: withoutAction })}</Typography>}
            {openMovements > 0 && <Typography>{t('board-step-open-movements', { count: openMovements })}</Typography>}
          </>
        }
        onConfirm={advance}
        onClose={() => setConfirm(false)}
      />
    </>
  );
};

export default RoundControls;
