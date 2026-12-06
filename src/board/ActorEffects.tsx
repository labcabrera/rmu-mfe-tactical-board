import { Paper, Typography } from '@mui/material';
import { EffectList, type ActorEffect, type ActorPenalty } from '@labcabrera-rmu/rmu-react-shared-lib';
import { useBoardText } from '../i18n';

interface Props {
  actorName: string;
  effects: ActorEffect[];
  penalties: ActorPenalty[];
  /** Name of another actor of the game an effect refers to (the grappler). */
  nameOf(actorId: string): string | undefined;
}

/**
 * The effects of the selected actor on the lower edge of the map, at the right of the action bar and level with it:
 * the chips of the combat dashboard, one over another, most severe first, with its penalties. It only informs; effects are removed in the dashboard.
 */
const ActorEffects = ({ actorName, effects, penalties, nameOf }: Props) => {
  const t = useBoardText();
  const empty = effects.length === 0 && penalties.every((penalty) => !penalty.value);
  return (
    <Paper
      component="section"
      elevation={6}
      aria-label={t('board-effects-title', { name: actorName })}
      sx={{
        // Its foot is level with the action bar, at its right; one effect over another, growing upwards.
        gridColumn: 3,
        justifySelf: 'end',
        maxHeight: '45vh',
        overflowY: 'auto',
        pointerEvents: 'auto',
        '& .MuiStack-root': { flexDirection: 'column', flexWrap: 'nowrap', alignItems: 'flex-start' },
        p: 0.75,
        border: 1,
        borderColor: 'divider',
      }}
    >
      {empty ? (
        <Typography variant="caption" color="text.secondary" sx={{ display: 'block', px: 0.5, py: 0.25 }}>
          {t('board-effects-none')}
        </Typography>
      ) : (
        <EffectList size="small" variant="compact" effects={effects} penalties={penalties} actorName={nameOf} />
      )}
    </Paper>
  );
};

export default ActorEffects;
