import ArrowDownwardIcon from '@mui/icons-material/ArrowDownward';
import ArrowUpwardIcon from '@mui/icons-material/ArrowUpward';
import { Box, Button, ButtonBase, Paper, Slider, Stack, Typography } from '@mui/material';
import { useEffect, useRef, useState } from 'react';
import { useBoardText } from '../i18n';
import { drawSceneryShape, sceneryCatalog, sceneryDragType, type Scenery, type SceneryKind } from './boardScenery';
import { sceneryCategories, type SceneryCategory } from './sceneryModels';

const kinds = Object.keys(sceneryCatalog) as SceneryKind[];

function SceneryThumbnail({ kind }: { kind: SceneryKind }) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const ctx = ref.current?.getContext('2d');
    if (!ctx) return;
    const { width, height } = sceneryCatalog[kind];
    const scale = Math.min(74 / width, 48 / height);
    ctx.clearRect(0, 0, 96, 64);
    ctx.save();
    ctx.translate(48, 32);
    ctx.scale(scale, scale);
    drawSceneryShape(ctx, kind);
    ctx.restore();
  }, [kind]);

  return <Box component="canvas" ref={ref} width={96} height={64} aria-hidden sx={{ width: 48, height: 32 }} />;
}

interface Props {
  placing: SceneryKind | null;
  selectedScenery?: Scenery;
  /** The depth of the selected scenery, from 1 (under everything), and how many items there are. */
  depth?: { index: number; total: number };
  selectedCharacter?: string;
  onChoose(kind: SceneryKind | null): void;
  onTransform(change: Partial<Pick<Scenery, 'scale' | 'rotation'>>): void;
  /** Draws the selected scenery one place over (`1`) or under (`-1`) the others. */
  onDepth(step: 1 | -1): void;
  onDelete(): void;
}

export function BoardEditor({
  placing, selectedScenery, depth, selectedCharacter, onChoose, onTransform, onDepth, onDelete,
}: Props) {
  const t = useBoardText();
  const [category, setCategory] = useState<SceneryCategory>('Buildings');
  const sceneryName = (kind: SceneryKind) => t(`board-scenery-${kind}`);
  const categoryName = (entry: SceneryCategory) => t(`board-scenery-category-${entry.toLowerCase()}`);
  const models = kinds.filter((kind) => sceneryCatalog[kind].category === category);
  const selectionName = selectedScenery ? sceneryName(selectedScenery.kind) : selectedCharacter;

  function chooseCategory(next: SceneryCategory) {
    setCategory(next);
    if (placing && sceneryCatalog[placing].category !== next) onChoose(null);
  }

  return (
    <>
      <Paper component="section" variant="outlined" aria-labelledby="palette-heading" sx={{ p: 2 }}>
        <Typography id="palette-heading" component="h2" sx={{ fontWeight: 750 }}>{t('board-palette')}</Typography>
        <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5, mb: 1.5 }}>
          {t('board-palette-help')}
        </Typography>
        <Box role="group" aria-label={t('board-scenery-categories')} sx={{
          display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 0.5, mb: 1.25,
        }}>
          {sceneryCategories.map((entry) => (
            <Button key={entry} size="small" variant={category === entry ? 'contained' : 'outlined'}
              aria-pressed={category === entry} aria-controls="scenery-models" onClick={() => chooseCategory(entry)}
              sx={{ minWidth: 0, minHeight: 36, px: 0.5 }}>
              {categoryName(entry)}
            </Button>
          ))}
        </Box>
        <Box id="scenery-models" role="group" aria-label={categoryName(category)}
          sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 0.75 }}>
          {models.map((kind) => (
            <ButtonBase key={kind} draggable aria-pressed={placing === kind}
              onClick={() => onChoose(placing === kind ? null : kind)}
              onDragStart={(event) => {
                event.dataTransfer.setData(sceneryDragType, kind);
                event.dataTransfer.effectAllowed = 'copy';
              }}
              sx={{
                display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 0.5, minHeight: 76,
                px: 0.5, py: 0.75, textAlign: 'center',
                border: 1, borderColor: placing === kind ? 'primary.main' : 'divider', borderRadius: 1,
                cursor: 'grab', '&:active': { cursor: 'grabbing' },
                '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
              }}>
              <SceneryThumbnail kind={kind} />
              <Typography variant="body2" sx={{ lineHeight: 1.2 }}>{sceneryName(kind)}</Typography>
            </ButtonBase>
          ))}
        </Box>
        {placing && <Button onClick={() => onChoose(null)} sx={{ mt: 1 }}>{t('board-cancel-placement')}</Button>}
      </Paper>

      <Paper component="section" variant="outlined" aria-labelledby="editor-selection" sx={{ p: 2, order: selectionName ? -1 : 0 }}>
        <Stack direction="row" sx={{ justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 0.75 }}>
          <Typography id="editor-selection" component="h2" sx={{ fontWeight: 750 }}>
            {selectionName ?? t('board-selection')}
          </Typography>
          {selectionName && (
            <Button size="small" color="error" variant="outlined" aria-keyshortcuts="Delete" onClick={onDelete}>
              {t('board-delete-selection')}
            </Button>
          )}
        </Stack>
        {selectedScenery ? (
          <Stack spacing={0.75} sx={{ mt: 1 }}>
            <Typography id="scenery-scale-label" variant="body2">{t('board-scenery-size', { value: Math.round(selectedScenery.scale * 100) })}</Typography>
            <Slider min={25} max={400} step={1} value={Math.round(selectedScenery.scale * 100)}
              aria-labelledby="scenery-scale-label" getAriaValueText={(value) => `${value}%`}
              onChange={(_, value) => { if (typeof value === 'number') onTransform({ scale: value / 100 }); }} />
            <Typography id="scenery-rotation-label" variant="body2">{t('board-scenery-rotation', { value: selectedScenery.rotation })}</Typography>
            <Slider min={-180} max={180} step={1} value={selectedScenery.rotation}
              aria-labelledby="scenery-rotation-label" getAriaValueText={(value) => `${value}°`}
              onChange={(_, value) => { if (typeof value === 'number') onTransform({ rotation: value }); }} />
            {depth && (
              <>
                <Typography id="scenery-depth-label" variant="body2">{t('board-scenery-depth', depth)}</Typography>
                <Stack direction="row" spacing={1} role="group" aria-labelledby="scenery-depth-label">
                  <Button size="small" variant="outlined" fullWidth disabled={depth.index <= 1}
                    startIcon={<ArrowDownwardIcon fontSize="small" />} onClick={() => onDepth(-1)}>
                    {t('board-scenery-backward')}
                  </Button>
                  <Button size="small" variant="outlined" fullWidth disabled={depth.index >= depth.total}
                    startIcon={<ArrowUpwardIcon fontSize="small" />} onClick={() => onDepth(1)}>
                    {t('board-scenery-forward')}
                  </Button>
                </Stack>
              </>
            )}
          </Stack>
        ) : (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {selectedCharacter ? t('board-selection-token-help') : t('board-selection-help')}
          </Typography>
        )}
      </Paper>
    </>
  );
}
