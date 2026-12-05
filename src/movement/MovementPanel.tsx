import { useRef, useState, type ReactNode } from 'react';
import { useAuth } from 'react-oidc-context';
import { Alert, Box, Button, Chip, Paper, Stack, Typography } from '@mui/material';
import { useNotify } from '@labcabrera-rmu/rmu-react-shared-lib';
import type { Board, BoardActor, BoardGame } from '../api/board.dto';
import { facingTowards, type Point } from '../board/geometry';
import { isActionClosed } from '../combat/combat';
import { useBoardText } from '../i18n';
import type { RoundAction } from '../round/round';
import { placeBoardMovement, removeBoardMovement, setActorFacing, setBoardMovement } from './board-movement.api';
import { canDeclareMovement, feet, landingPoint, type MovementEntry } from './movement';
import { declareMovement } from './tactical.api';

/**
 * A click on the map the board is waiting for: `range` draws a circle of that many feet around the token. `onPoint`
 * returns false when the click was not what it waits for, and the wait goes on. `onCancel` runs when the user gives up.
 */
export type PickRequest = {
  range?: number;
  hint: string;
  cancelLabel?: string;
  onPoint(point: Point): boolean | void;
  onCancel?(): void;
};

interface Props {
  game: BoardGame;
  board: Board;
  actor: BoardActor;
  /** Where the token of the actor is; undefined when it is not on the board. */
  position?: Point;
  /** The movement actions of the actor in the round. */
  entries: MovementEntry[];
  /** Its other actions of the round (workspace spec 107), each with the name the list shows. */
  actions: { action: RoundAction; label: ReactNode }[];
  /** Base movement rate of the actor, in feet. */
  bmr?: number;
  /** Whether the user acts in the game; Tactical still decides on each actor. */
  canAct: boolean;
  picking: boolean;
  /** What the button that gives up the pending click says. */
  cancelPickLabel?: string;
  onPick(request: PickRequest): void;
  onCancelPick(): void;
  /** Opens the action in the resolution dialog of the combat dashboard. */
  onOpenAction(actionId: string): void;
  /** Opens the action palette of the combat dashboard, hanging from the element. */
  onDeclare(anchor: HTMLElement): void;
  /** The combat of rmu-mfe-tactical could not be loaded: nothing is declared or resolved here. */
  combatUnavailable: boolean;
  onBoard(board: Board): void;
  onActionsChanged(): Promise<void>;
  /** The pace circles are drawn around the actor: the panel says what they are. */
  pacesShown: boolean;
  onOpenDashboard(): void;
}

/**
 * The actions of the selected actor in the round. A movement (workspace spec 106) is declared with a destination and its
 * token covers the distance Tactical gives; every action (workspace spec 107) is declared with the palette of the combat
 * dashboard and resolved in its dialog. The rules stay in Tactical; the board only knows where things are.
 */
const MovementPanel = ({
  game,
  board,
  actor,
  position,
  entries,
  actions,
  bmr,
  canAct,
  picking,
  cancelPickLabel,
  onPick,
  onCancelPick,
  onOpenAction,
  onDeclare,
  combatUnavailable,
  onBoard,
  onActionsChanged,
  pacesShown,
  onOpenDashboard,
}: Props) => {
  const auth = useAuth();
  const notify = useNotify();
  const t = useBoardText();
  const [busy, setBusy] = useState(false);
  // The clicks on the map arrive later: they need the board as it is then.
  const boardRef = useRef(board);
  boardRef.current = board;

  const phase = Number(/^phase_(\d+)$/.exec(game.phase)?.[1]) || null;
  const canDeclare = canAct && game.status === 'in_progress' && phase !== null && !!position;
  const target = { actorId: actor.id, round: game.round };

  async function run(work: () => Promise<void>) {
    setBusy(true);
    try {
      await work();
    } catch (error) {
      notify.error(error);
    } finally {
      setBusy(false);
    }
  }

  function declare(free: boolean) {
    if (phase === null) return;
    onPick({
      hint: t('board-move-hint-destination', { name: actor.name }),
      onPoint: (destination) =>
        void run(async () => {
          const action = await declareMovement({ gameId: game.id, actorId: actor.id, phase, free }, auth);
          try {
            onBoard(await setBoardMovement(game.id, action.id, { ...target, destination }, auth));
          } finally {
            // Declared in Tactical even when the board could not keep its destination.
            await onActionsChanged();
          }
          onOpenAction(action.id);
        }),
    });
  }

  /** Turns the actor to face the point clicked on the map. */
  function face() {
    if (!position) return;
    onPick({
      hint: t('board-face-hint', { name: actor.name }),
      onPoint: (point) =>
        void run(async () => onBoard(await setActorFacing(game.id, actor.id, facingTowards(position, point), auth))),
    });
  }

  function changeDestination(entry: MovementEntry) {
    onPick({
      hint: t('board-move-hint-destination', { name: actor.name }),
      onPoint: (destination) =>
        void run(async () =>
          onBoard(await setBoardMovement(game.id, entry.action.id, { ...target, destination }, auth))
        ),
    });
  }

  async function placeAt(actionId: string, distance: number, movement: { from: Point; destination: Point }) {
    const to = landingPoint(movement.from, movement.destination, distance, boardRef.current.dimensions);
    onBoard(await placeBoardMovement(game.id, actionId, to, auth));
  }

  function place(entry: MovementEntry) {
    const { action, movement, distance } = entry;
    if (movement) {
      void run(() => placeAt(action.id, distance, movement));
      return;
    }
    // Resolved in the combat dashboard, which knows no destination: the distance is drawn and a click gives the way.
    onPick({
      range: distance,
      hint: t('board-move-hint-place', { name: actor.name, distance: feet(distance) }),
      onPoint: (destination) =>
        void run(async () => {
          const saved = await setBoardMovement(game.id, action.id, { ...target, destination }, auth);
          onBoard(saved);
          const stored = saved.movements?.find((each) => each.actionId === action.id);
          if (stored) await placeAt(action.id, distance, stored);
        }),
    });
  }

  const undo = (entry: MovementEntry) =>
    void run(async () => onBoard(await removeBoardMovement(game.id, entry.action.id, auth)));

  const disabled = busy || picking;
  const mayMove = phase !== null && canDeclareMovement(entries, phase);

  return (
    <Paper component="section" variant="outlined" aria-labelledby="board-movement" sx={{ p: 2 }}>
      <Typography id="board-movement" component="h2" sx={{ fontWeight: 700 }}>
        {t('board-move-title', { name: actor.name })}
      </Typography>
      {bmr !== undefined && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {t('board-move-bmr', { bmr: feet(bmr) })}
          {pacesShown && ` ${t('board-move-paces')}`}
        </Typography>
      )}
      {!position && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
          {t('board-move-not-placed')}
        </Typography>
      )}

      {actions.length > 0 && (
        <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1.5 }}>
          {actions.map(({ action, label }) => (
            <Box component="li" key={action.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
              <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                <Typography variant="body2" sx={{ fontWeight: 600, flex: 1, minWidth: 110 }}>
                  {label}
                  {' · '}
                  {t('board-phase', { phase: action.phaseStart })}
                </Typography>
                <Chip
                  size="small"
                  variant="outlined"
                  color={isActionClosed(action) ? 'default' : 'warning'}
                  label={t(isActionClosed(action) ? 'board-action-closed' : 'board-action-open')}
                />
                <Button
                  size="small"
                  variant={isActionClosed(action) || !canAct ? 'text' : 'contained'}
                  disabled={disabled || combatUnavailable}
                  onClick={() => onOpenAction(action.id)}
                >
                  {t(isActionClosed(action) || !canAct ? 'board-move-details' : 'board-move-resolve')}
                </Button>
              </Stack>
            </Box>
          ))}
        </Stack>
      )}

      {entries.length === 0 ? (
        actions.length === 0 && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
            {t('board-move-none')}
          </Typography>
        )
      ) : (
        <Stack component="ul" spacing={1} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1.5 }}>
          {entries.map((entry) => {
            const { action, movement, state, distance } = entry;
            return (
              <Box component="li" key={action.id} sx={{ border: 1, borderColor: 'divider', borderRadius: 1, p: 1 }}>
                <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
                  <Typography variant="body2" sx={{ fontWeight: 600, flex: 1, minWidth: 110 }}>
                    {t(action.freeAction ? 'board-move-free' : 'board-move-normal')}
                    {' · '}
                    {t('board-phase', { phase: action.phaseStart })}
                  </Typography>
                  <Chip
                    size="small"
                    variant="outlined"
                    color={state === 'to-place' ? 'warning' : 'default'}
                    label={
                      state === 'open'
                        ? t(movement ? 'board-move-state-open' : 'board-move-state-no-destination')
                        : t(`board-move-state-${state}`, { distance: feet(distance) })
                    }
                  />
                </Stack>
                {canAct && state !== 'closed' && (
                  <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 0.75, mt: 1 }}>
                    {state === 'open' && (
                      <>
                        <Button
                          size="small"
                          variant="contained"
                          disabled={disabled || combatUnavailable}
                          onClick={() => onOpenAction(action.id)}
                        >
                          {t('board-move-resolve')}
                        </Button>
                        {position && (
                          <Button size="small" disabled={disabled} onClick={() => changeDestination(entry)}>
                            {t(movement ? 'board-move-change-destination' : 'board-move-set-destination')}
                          </Button>
                        )}
                      </>
                    )}
                    {state === 'to-place' && position && (
                      <Button size="small" variant="contained" disabled={disabled} onClick={() => place(entry)}>
                        {t('board-move-place')}
                      </Button>
                    )}
                    {state === 'placed' && (
                      <Button size="small" disabled={disabled} onClick={() => undo(entry)}>
                        {t('board-move-undo')}
                      </Button>
                    )}
                    {state !== 'open' && (
                      <Button
                        size="small"
                        disabled={disabled || combatUnavailable}
                        onClick={() => onOpenAction(action.id)}
                      >
                        {t('board-move-details')}
                      </Button>
                    )}
                  </Stack>
                )}
              </Box>
            );
          })}
        </Stack>
      )}

      {combatUnavailable && (
        <Alert
          severity="warning"
          sx={{ mt: 1.5 }}
          action={
            <Button color="inherit" onClick={onOpenDashboard}>
              {t('board-back-to-game')}
            </Button>
          }
        >
          {t('board-move-form-unavailable')}
        </Alert>
      )}
      {canDeclare && (
        <Stack direction="row" sx={{ flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          <Button
            variant="contained"
            disabled={disabled || combatUnavailable}
            onClick={(event) => onDeclare(event.currentTarget)}
          >
            {t('board-action-declare')}
          </Button>
          <Button variant="outlined" disabled={disabled || !mayMove} onClick={() => declare(false)}>
            {t('board-move-declare')}
          </Button>
          <Button variant="outlined" disabled={disabled || !mayMove} onClick={() => declare(true)}>
            {t('board-move-declare-free')}
          </Button>
        </Stack>
      )}
      {canAct && position && (
        <Stack direction="row" sx={{ alignItems: 'center', flexWrap: 'wrap', gap: 1, mt: 1.5 }}>
          <Button variant="outlined" disabled={disabled} onClick={face}>
            {t('board-face')}
          </Button>
          <Typography variant="body2" color="text.secondary" sx={{ flex: 1, minWidth: 140 }}>
            {t('board-face-help')}
          </Typography>
        </Stack>
      )}
      {canDeclare && !mayMove && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1 }}>
          {t('board-move-one-at-a-time')}
        </Typography>
      )}
      {picking && (
        <Button sx={{ mt: 1 }} onClick={onCancelPick}>
          {cancelPickLabel ?? t('board-move-cancel-pick')}
        </Button>
      )}
      {canAct && !canDeclare && position && (
        <Typography variant="body2" color="text.secondary" sx={{ mt: 1.5 }}>
          {t('board-move-not-in-phase')}
        </Typography>
      )}
    </Paper>
  );
};

export default MovementPanel;
