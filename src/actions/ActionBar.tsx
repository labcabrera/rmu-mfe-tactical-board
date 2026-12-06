import type { ReactElement } from 'react';
import DirectionsWalkIcon from '@mui/icons-material/DirectionsWalk';
import MoreHorizIcon from '@mui/icons-material/MoreHoriz';
import NearMeIcon from '@mui/icons-material/NearMe';
import { alpha, Box, Button, ButtonBase, Paper, Stack, Tooltip, Typography } from '@mui/material';
import {
  ActionStateMarker,
  combatActionInfo,
  combatColors,
  type CombatActionCategory,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import { useBoardText } from '../i18n';
import { shownMarks, type BarButton, type BarKey } from './action-bar';

/** Icon and color category of each button; the ones of an action type are those of the combat dashboard. */
const look: Record<BarKey, { category: CombatActionCategory; icon: () => ReactElement }> = {
  movement: combatActionInfo('movement'),
  'free-movement': { category: 'movement', icon: () => <DirectionsWalkIcon /> },
  melee_attack: combatActionInfo('melee_attack'),
  ranged_attack: combatActionInfo('ranged_attack'),
  dodge: combatActionInfo('dodge'),
  draw_and_load: combatActionInfo('draw_and_load'),
  maneuver: combatActionInfo('maneuver'),
  perception: combatActionInfo('perception'),
  cast_spell: combatActionInfo('cast_spell'),
  face: { category: 'other', icon: () => <NearMeIcon /> },
  more: { category: 'other', icon: () => <MoreHorizIcon /> },
};

interface Props {
  actorName: string;
  buttons: BarButton[];
  /** Something is being saved, or the combat of the dashboard is not there: nothing can be pressed. */
  disabled: boolean;
  /** The board waits for a click on the map: the bar says what for and lets the user give up. */
  pick?: { hint: string; cancelLabel?: string } | null;
  onCancelPick(): void;
  onPress(button: BarButton, anchor: HTMLElement): void;
}

/**
 * The action bar over the lower edge of the map (workspace spec 110): one button with an icon for each thing the
 * selected actor can declare. A button that cannot be used is grey and says why; one with an action declared carries
 * its state as the combat dashboard marks it, and opens that action while it is not over.
 */
const ActionBar = ({ actorName, buttons, disabled, pick, onCancelPick, onPress }: Props) => {
  const t = useBoardText();
  return (
    <Paper
      component="section"
      elevation={6}
      aria-label={t('board-bar-title', { name: actorName })}
      sx={{
        gridColumn: 2,
        minWidth: 0,
        pointerEvents: 'auto',
        display: 'flex',
        alignItems: 'center',
        gap: 1,
        px: 1.25,
        py: 0.75,
        border: 1,
        borderColor: 'divider',
        borderRadius: 2,
      }}
    >
      <Typography
        variant="body2"
        sx={{ fontWeight: 700, maxWidth: 120, flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis' }}
        noWrap
      >
        {actorName}
      </Typography>
      {pick ? (
        <Stack direction="row" spacing={1} sx={{ alignItems: 'center', minWidth: 0 }}>
          <Typography variant="body2" color="text.secondary" noWrap>
            {pick.hint}
          </Typography>
          <Button size="small" onClick={onCancelPick} sx={{ flexShrink: 0 }}>
            {pick.cancelLabel ?? t('board-move-cancel-pick')}
          </Button>
        </Stack>
      ) : (
        <Stack direction="row" spacing={0.5} sx={{ overflowX: 'auto', minWidth: 0, py: 0.25 }}>
          {buttons.map((button) => {
            const { key, unavailable, openActionId, marks } = button;
            const { category, icon } = look[key];
            const off = disabled || !!unavailable;
            const name = t(`board-bar-${key}`);
            const tip = unavailable
              ? `${name}: ${t(`board-bar-reason-${unavailable}`)}`
              : openActionId
                ? t('board-bar-open', { action: name })
                : t(`board-bar-tip-${key}`);
            return (
              <Tooltip key={key} title={tip}>
                {/* The span keeps the tooltip of a disabled button. */}
                <Box component="span" sx={{ position: 'relative', flexShrink: 0 }}>
                  <ButtonBase
                    disabled={off}
                    aria-label={tip}
                    onClick={(event) => onPress(button, event.currentTarget)}
                    sx={(theme) => {
                      const color = off ? theme.palette.text.disabled : combatColors(theme)[category];
                      return {
                        width: 68,
                        height: 54,
                        flexDirection: 'column',
                        gap: 0.25,
                        borderRadius: `${theme.shape.borderRadius}px`,
                        border: `1px solid ${alpha(color, off ? 0.25 : 0.5)}`,
                        bgcolor: alpha(color, off ? 0.04 : openActionId ? 0.26 : 0.12),
                        color: off ? 'text.disabled' : 'text.primary',
                        transition: theme.transitions.create('background-color'),
                        '&:hover': { bgcolor: alpha(color, 0.3) },
                        '& .MuiSvgIcon-root': { fontSize: 22, color },
                      };
                    }}
                  >
                    {icon()}
                    <Typography
                      variant="caption"
                      sx={{ fontSize: 10.5, lineHeight: 1.1, fontWeight: 600, maxWidth: 64 }}
                      noWrap
                    >
                      {name}
                    </Typography>
                  </ButtonBase>
                  {marks.length > 0 && (
                    <Stack
                      direction="row"
                      spacing={0.25}
                      sx={{
                        position: 'absolute',
                        top: -5,
                        right: -3,
                        px: 0.4,
                        py: 0.25,
                        borderRadius: 4,
                        bgcolor: 'background.paper',
                        border: 1,
                        borderColor: 'divider',
                        pointerEvents: 'none',
                      }}
                    >
                      {shownMarks(marks)
                        .slice(-3)
                        .map(({ actionId, state }) => (
                          <ActionStateMarker key={actionId} state={state} tooltip={t(`board-bar-state-${state}`)} />
                        ))}
                    </Stack>
                  )}
                </Box>
              </Tooltip>
            );
          })}
        </Stack>
      )}
    </Paper>
  );
};

export default ActionBar;
