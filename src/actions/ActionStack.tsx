import { useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import PushPinIcon from '@mui/icons-material/PushPinOutlined';
import UndoIcon from '@mui/icons-material/Undo';
import { alpha, Box, ButtonBase, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
import {
  ActionStateMarker,
  combatActionInfo,
  combatColors,
  ConfirmDialog,
  useSpellName,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { isActionClosed } from '../combat/combat';
import { useBoardText } from '../i18n';
import { feet } from '../movement/movement';
import type { RoundAction } from '../round/round';
import {
  stackActionName,
  stackActionPoints,
  stackActionResult,
  stackActionState,
  timelinePlacement,
  type StackResult,
} from './action-stack';

interface Props {
  actorName: string;
  /** The actions of the actor in the round. */
  actions: RoundAction[];
  /** Phases of a round, one column each, and the one in course (0 outside the action phases). */
  phases: number;
  currentPhase: number;
  /** Names of the actors of the game, for the targets of an attack. */
  actorNames: ReadonlyMap<string, string>;
  /** Resolved movements whose token has not been dragged yet: action id → feet it can go. */
  toMove: ReadonlyMap<string, number>;
  /** Whether a resolved movement can end with the token where it is. */
  canStay: boolean;
  /** The placed movement that can be taken back, if any. */
  undoable?: string;
  /** Whether the user acts in the game: only then can an action be deleted. */
  canDelete: boolean;
  busy: boolean;
  onDelete(action: RoundAction): void;
  onStay(action: RoundAction): void;
  onUndo(action: RoundAction): void;
  /** Opens the action in its dialog. */
  onOpen(action: RoundAction): void;
}

const rowHeight = 32;

/**
 * The actions of the selected actor over the lower left corner of the map, level with the action bar and growing
 * upwards (workspace specs 112 and 114). It is the phase timeline of the combat dashboard: one column per phase, and
 * each action a rectangle from the phase it was declared in to the phase it ended in, with the color and icon of its
 * type, its name, its action points and its state, and the result once it is over. A rectangle opens its action in the
 * dialog of the dashboard; one that is still open can be deleted from here, after confirming. A resolved
 * movement can end where its token is, and the last placed one can be taken back.
 */
const ActionStack = ({
  actorName,
  actions,
  phases,
  currentPhase,
  actorNames,
  toMove,
  canStay,
  undoable,
  canDelete,
  busy,
  onDelete,
  onStay,
  onUndo,
  onOpen,
}: Props) => {
  const t = useBoardText();
  const { t: commonText } = useTranslation();
  const spellName = useSpellName();
  const [deleting, setDeleting] = useState<RoundAction | null>(null);

  const label = (action: RoundAction) => {
    const named = stackActionName(action);
    const name =
      named.kind === 'skill'
        ? commonText(named.skillId)
        : named.kind === 'spell'
          ? spellName(named.name)
          : named.kind === 'procedure'
            ? commonText(`procedure-${named.procedure}`)
            : named.kind === 'other'
              ? commonText(`other-action-${named.other}`, { defaultValue: commonText('other') })
              : commonText(combatActionInfo(named.actionType).labelKey);
    const targets = [
      ...new Set(
        (action.attacks ?? [])
          .map((attack) => actorNames.get(attack.modifiers?.targetId ?? ''))
          .filter((target): target is string => !!target)
      ),
    ];
    const full = targets.length > 0 ? `${name} → ${targets.join(', ')}` : name;
    if (action.freeAction) return `${t('board-action-free')} · ${full}`;
    return action.resolution?.mode === 'forced' ? `${commonText('forced')} · ${full}` : full;
  };

  const resultText = (result: StackResult | null) => {
    if (!result) return undefined;
    switch (result.kind) {
      case 'status':
        return commonText(`action-status-${result.status}`);
      case 'fumble':
        return commonText('fumble');
      case 'damage':
        return t('board-stack-damage', { damage: result.damage });
      case 'miss':
        return t('board-stack-miss');
      case 'distance':
        return feet(result.feet);
      case 'spell':
        return t(`board-stack-spell-${result.result}`, { defaultValue: result.result });
      case 'maneuver':
        return commonText(result.result);
      case 'percent':
        return `${result.percent}%`;
    }
  };

  const iconButton = (title: string, name: string, icon: ReactNode, onClick: () => void) => (
    <Tooltip title={title}>
      <span style={{ display: 'flex', alignItems: 'center' }}>
        <IconButton size="small" aria-label={name} disabled={busy} onClick={onClick} sx={{ p: 0.25 }}>
          {icon}
        </IconButton>
      </span>
    </Tooltip>
  );

  const { placement, rows } = timelinePlacement(actions, phases, currentPhase);
  const columns = Array.from({ length: phases }, (_, index) => index + 1);

  return (
    <Paper
      component="section"
      elevation={6}
      aria-label={t('board-stack-title', { name: actorName })}
      sx={{
        // Its foot is level with the action bar beside it, and it grows upwards.
        gridColumn: 1,
        justifySelf: 'start',
        width: 384,
        maxWidth: '100%',
        maxHeight: '45vh',
        pointerEvents: 'auto',
        overflowY: 'auto',
        p: 0.75,
      }}
    >
      <Box
        sx={{
          position: 'relative',
          display: 'grid',
          gridTemplateColumns: `repeat(${phases}, minmax(0, 1fr))`,
          gridAutoRows: `${rowHeight}px`,
          columnGap: 0.5,
          rowGap: 0.5,
        }}
      >
        {columns.map((phase) => (
          <Typography
            key={phase}
            variant="caption"
            aria-current={phase === currentPhase ? 'step' : undefined}
            sx={(theme) => ({
              gridColumn: phase,
              gridRow: 1,
              height: 20,
              alignSelf: 'center',
              lineHeight: '20px',
              textAlign: 'center',
              fontWeight: 700,
              borderRadius: `${theme.radius.sm}px`,
              color: phase === currentPhase ? 'primary.main' : 'text.secondary',
              bgcolor: phase === currentPhase ? alpha(theme.palette.primary.main, 0.12) : 'transparent',
            })}
          >
            {t('board-phase', { phase })}
          </Typography>
        ))}
        {/* The column of the phase in course, behind the rectangles. */}
        {currentPhase >= 1 && currentPhase <= phases && rows > 0 && (
          <Box
            aria-hidden
            sx={(theme) => ({
              gridColumn: currentPhase,
              gridRow: `2 / ${rows + 2}`,
              borderRadius: `${theme.radius.sm}px`,
              bgcolor: alpha(theme.palette.primary.main, 0.06),
            })}
          />
        )}
        {placement.length === 0 && (
          <Typography
            variant="caption"
            color="text.secondary"
            sx={{ gridColumn: '1 / -1', gridRow: 2, px: 0.5, py: 0.75 }}
          >
            {t('board-stack-empty')}
          </Typography>
        )}
        {placement.map(({ action, start, end, row, carried }) => {
          const info = combatActionInfo(action.actionType);
          const done = isActionClosed(action);
          const state = stackActionState(action);
          const points = done ? null : stackActionPoints(action);
          const ap = points
            ? points.max
              ? t('board-stack-ap-of-max', { ap: points.ap, max: points.max })
              : t('board-stack-ap', { ap: points.ap })
            : undefined;
          const penalty =
            !done && action.readiness === 'ready' && action.readinessPenalty ? action.readinessPenalty : null;
          const pending = toMove.get(action.id);
          const name = label(action);
          const result = pending !== undefined ? undefined : resultText(stackActionResult(action));
          const stateName = t(`board-bar-state-${state}`);
          const wide = end > start;
          const stays = canStay && pending !== undefined;
          const undoes = undoable === action.id;
          return (
            <Box
              key={action.id}
              sx={(theme) => {
                const color = combatColors(theme)[info.category];
                return {
                  gridColumn: `${start} / ${end + 1}`,
                  gridRow: row + 2,
                  minWidth: 0,
                  display: 'flex',
                  alignItems: 'stretch',
                  borderRadius: `${theme.radius.sm}px`,
                  // An action that goes on from the round before started left of the first column.
                  borderLeft: carried ? `4px dashed ${color}` : `4px solid ${color}`,
                  bgcolor: alpha(color, done ? 0.06 : 0.14),
                  color: done ? 'text.secondary' : 'text.primary',
                  '& .action-icon .MuiSvgIcon-root': { fontSize: 18, color },
                };
              }}
            >
              <Tooltip
                title={[
                  t('board-stack-phases', {
                    start: action.phaseStart,
                    end: action.phaseEnd ?? currentPhase,
                    count: end - start + 1,
                  }),
                  name,
                  ap,
                  result,
                  stateName,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              >
                <ButtonBase
                  aria-label={t('board-stack-open', { action: name, state: stateName })}
                  onClick={() => onOpen(action)}
                  sx={{
                    flex: 1,
                    minWidth: 0,
                    gap: 0.5,
                    px: 0.5,
                    justifyContent: 'flex-start',
                    borderRadius: 'inherit',
                    font: 'inherit',
                    color: 'inherit',
                    '&:hover': { bgcolor: 'action.hover' },
                    '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
                  }}
                >
                  <Box className="action-icon" sx={{ display: 'flex', flexShrink: 0 }}>
                    {info.icon()}
                  </Box>
                  <Typography
                    variant="caption"
                    sx={{ fontWeight: 600, flex: 1, minWidth: 0, textAlign: 'left' }}
                    noWrap
                  >
                    {/* In one column a free action only says it is free: its icon tells the type. With a button there is no room. */}
                    {!wide && (stays || undoes) ? '' : !wide && action.freeAction ? t('board-action-free') : name}
                  </Typography>
                  {ap && wide && (
                    <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, fontWeight: 600 }} noWrap>
                      {penalty ? `${ap} · ${penalty}` : ap}
                    </Typography>
                  )}
                  {pending !== undefined && (
                    <Typography variant="caption" color="warning.main" sx={{ flexShrink: 0, fontWeight: 700 }} noWrap>
                      {wide ? t('board-stack-to-move', { distance: feet(pending) }) : feet(pending)}
                    </Typography>
                  )}
                  <Stack sx={{ flexShrink: 0 }}>
                    <ActionStateMarker state={state} text={wide ? result : undefined} tooltip={stateName} />
                  </Stack>
                </ButtonBase>
              </Tooltip>
              {stays &&
                iconButton(
                  t('board-move-stay'),
                  `${t('board-move-stay')}: ${name}`,
                  <PushPinIcon fontSize="small" />,
                  () => onStay(action)
                )}
              {undoes &&
                iconButton(
                  t('board-move-undo'),
                  `${t('board-move-undo')}: ${name}`,
                  <UndoIcon fontSize="small" />,
                  () => onUndo(action)
                )}
              {canDelete &&
                !done &&
                iconButton(
                  t('board-stack-delete'),
                  t('board-stack-delete-named', { action: name }),
                  <DeleteOutlineIcon fontSize="small" />,
                  () => setDeleting(action)
                )}
            </Box>
          );
        })}
      </Box>
      <ConfirmDialog
        open={!!deleting}
        title={t('board-stack-delete')}
        message={deleting ? t('board-stack-delete-confirm', { action: label(deleting), name: actorName }) : ''}
        confirmLabel={commonText('delete')}
        destructive
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) onDelete(deleting);
          setDeleting(null);
        }}
      />
    </Paper>
  );
};

export default ActionStack;
