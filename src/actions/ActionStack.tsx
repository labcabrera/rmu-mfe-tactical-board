import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import DeleteOutlineIcon from '@mui/icons-material/DeleteOutlined';
import { alpha, Box, IconButton, Paper, Stack, Tooltip, Typography } from '@mui/material';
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
  type StackResult,
} from './action-stack';

interface Props {
  actorName: string;
  /** The actions of the actor in the round, in the order they are stacked. */
  actions: RoundAction[];
  /** Names of the actors of the game, for the targets of an attack. */
  actorNames: ReadonlyMap<string, string>;
  /** Resolved movements whose token has not been dragged yet: action id → feet it can go. */
  toMove: ReadonlyMap<string, number>;
  /** Whether the user acts in the game: only then can an action be deleted. */
  canDelete: boolean;
  busy: boolean;
  onDelete(action: RoundAction): void;
}

/**
 * The actions of the selected actor stacked over the lower left corner of the map (workspace spec 112), level with the
 * action bar and growing upwards, the first phases on top. Each one is the rectangle of the phase timeline of the combat dashboard: the color and icon of its
 * type, its name, its action points and its state, with the result once it is over. It only informs: actions are
 * declared and opened with the action bar. An action can be deleted from here, after confirming.
 */
const ActionStack = ({ actorName, actions, actorNames, toMove, canDelete, busy, onDelete }: Props) => {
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

  return (
    <Paper
      component="section"
      elevation={6}
      aria-label={t('board-stack-title', { name: actorName })}
      sx={{
        // Its foot is level with the action bar beside it, and it grows upwards.
        gridColumn: 1,
        justifySelf: 'start',
        width: 280,
        maxWidth: '100%',
        maxHeight: '45vh',
        pointerEvents: 'auto',
        overflowY: 'auto',
        p: 0.75,
      }}
    >
      {actions.length === 0 ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 0.5, py: 0.75 }}>
          {t('board-stack-empty')}
        </Typography>
      ) : (
        <Stack component="ul" spacing={0.5} sx={{ listStyle: 'none', p: 0, m: 0 }}>
          {actions.map((action) => {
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
            return (
              <Stack component="li" key={action.id} direction="row" spacing={0.5} sx={{ alignItems: 'center' }}>
                <Tooltip title={t('board-phase', { phase: action.phaseStart })}>
                  <Typography
                    variant="caption"
                    color="text.secondary"
                    sx={{ width: 22, flexShrink: 0, fontWeight: 700, textAlign: 'center' }}
                  >
                    {t('board-stack-phase', { phase: action.phaseStart })}
                  </Typography>
                </Tooltip>
                <Box
                  sx={(theme) => {
                    const color = combatColors(theme)[info.category];
                    return {
                      flex: 1,
                      minWidth: 0,
                      height: 32,
                      display: 'flex',
                      alignItems: 'center',
                      gap: 0.75,
                      px: 0.75,
                      borderRadius: `${theme.radius.sm}px`,
                      borderLeft: `4px solid ${color}`,
                      bgcolor: alpha(color, done ? 0.06 : 0.14),
                      color: done ? 'text.secondary' : 'text.primary',
                      '& .MuiSvgIcon-root': { fontSize: 18, color },
                    };
                  }}
                >
                  {info.icon()}
                  <Tooltip title={name}>
                    <Typography variant="caption" sx={{ fontWeight: 600, flex: 1, minWidth: 0 }} noWrap>
                      {name}
                    </Typography>
                  </Tooltip>
                  {ap && (
                    <Typography variant="caption" color="text.secondary" sx={{ flexShrink: 0, fontWeight: 600 }} noWrap>
                      {penalty ? `${ap} · ${penalty}` : ap}
                    </Typography>
                  )}
                  {pending !== undefined && (
                    <Typography variant="caption" color="warning.main" sx={{ flexShrink: 0, fontWeight: 700 }} noWrap>
                      {t('board-stack-to-move', { distance: feet(pending) })}
                    </Typography>
                  )}
                  <Stack sx={{ flexShrink: 0 }}>
                    <ActionStateMarker
                      state={state}
                      text={pending !== undefined ? undefined : resultText(stackActionResult(action))}
                      tooltip={t(`board-bar-state-${state}`)}
                    />
                  </Stack>
                </Box>
                {canDelete && (
                  <Tooltip title={t('board-stack-delete')}>
                    <span>
                      <IconButton
                        size="small"
                        aria-label={t('board-stack-delete-named', { action: name })}
                        disabled={busy}
                        onClick={() => setDeleting(action)}
                        sx={{ p: 0.25 }}
                      >
                        <DeleteOutlineIcon fontSize="small" />
                      </IconButton>
                    </span>
                  </Tooltip>
                )}
              </Stack>
            );
          })}
        </Stack>
      )}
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
