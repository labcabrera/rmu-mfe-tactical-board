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
 * The effects of the selected actor over the lower right corner of the map, above the zoom buttons: the chips of the
 * combat dashboard, most severe first, with its penalties. It only informs; effects are removed in the dashboard.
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
        position: 'absolute',
        right: 12,
        // Over the zoom buttons, which keep the corner.
        bottom: 116,
        maxWidth: 300,
        maxHeight: '40vh',
        overflowY: 'auto',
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
