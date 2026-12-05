import { useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useAuth } from 'react-oidc-context';
import { Box, Button, ButtonBase, Chip, Paper, Stack, TextField, Typography } from '@mui/material';
import { apiErrorCode, useNotify } from '@labcabrera-rmu/rmu-react-shared-lib';
import { updateBoard } from '../api/board.api';
import type { Board, BoardActor, BoardGame, GameSide } from '../api/board.dto';
import { BoardEditor } from '../board/BoardEditor';
import { GameBoard, type BoardToken } from '../board/GameBoard';
import {
  isSceneryKind,
  type BoardSelection,
  type Scenery,
  type SceneryKind,
  type StoredScenery,
} from '../board/boardScenery';
import { actorColors } from '../board/deployment';
import { clampToBoard, type BoardDimensions, type Point } from '../board/geometry';
import { useBoardText } from '../i18n';

interface Props {
  game: BoardGame;
  board: Board;
  sides: GameSide[];
  canEdit: boolean;
  onBack(): void;
  onRefresh(silent: boolean): void;
  onSaved(board: Board): void;
  onConflict(): void;
}

/** The layout being edited. Scenery of a kind this client cannot draw is kept apart and saved back untouched. */
type Layout = {
  dimensions: BoardDimensions;
  positions: Record<string, Point>;
  scenery: Scenery[];
  unknownScenery: StoredScenery[];
};

function layoutOf(board: Board): Layout {
  return {
    dimensions: board.dimensions,
    positions: Object.fromEntries(board.actorPositions.map(({ actorId, position }) => [actorId, position])),
    scenery: board.scenery.filter((item): item is Scenery => isSceneryKind(item.kind)),
    unknownScenery: board.scenery.filter((item) => !isSceneryKind(item.kind)),
  };
}

const dimensionFields = ['width', 'height', 'grid'] as const;

function parseDimensions(text: Record<(typeof dimensionFields)[number], string>): BoardDimensions | undefined {
  const width = Number(text.width);
  const height = Number(text.height);
  const grid = Number(text.grid);
  const valid = [width, height, grid].every((value) => Number.isFinite(value) && value > 0);
  return valid && grid <= width && grid <= height && width <= 2000 && height <= 2000 ? { width, height, grid } : undefined;
}

/** Fills the window below the header of the shell, whatever its height is. */
function useRemainingHeight() {
  const ref = useRef<HTMLDivElement>(null);
  const [top, setTop] = useState(0);
  useLayoutEffect(() => {
    const measure = () => setTop(ref.current?.getBoundingClientRect().top ?? 0);
    measure();
    window.addEventListener('resize', measure);
    return () => window.removeEventListener('resize', measure);
  }, []);
  return { ref, height: `calc(100dvh - ${Math.max(0, Math.round(top))}px)` };
}

const BoardSession = ({ game, board, sides, canEdit, onBack, onRefresh, onSaved, onConflict }: Props) => {
  const auth = useAuth();
  const notify = useNotify();
  const t = useBoardText();
  const { ref, height } = useRemainingHeight();

  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const [layout, setLayout] = useState(() => layoutOf(board));
  const [dimensionText, setDimensionText] = useState(() => ({
    width: String(board.dimensions.width),
    height: String(board.dimensions.height),
    grid: String(board.dimensions.grid),
  }));
  const [selection, setSelection] = useState<BoardSelection | null>(null);
  const [placing, setPlacing] = useState<SceneryKind | null>(null);
  const [placingToken, setPlacingToken] = useState<string | null>(null);
  const nextSceneryId = useRef(0);

  // What another session saved shows up when the window gets the focus back; never over unsaved edits.
  useEffect(() => {
    if (editing) return;
    const refresh = () => {
      if (document.visibilityState === 'visible') onRefresh(true);
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [editing, onRefresh]);

  const colors = useMemo(() => actorColors(game.actors, sides), [game.actors, sides]);
  const actorsById = useMemo(() => new Map(game.actors.map((actor) => [actor.id, actor])), [game.actors]);
  const tokens = useMemo<BoardToken[]>(
    () =>
      game.actors.flatMap((actor) => {
        const position = layout.positions[actor.id];
        return position ? [{ id: actor.id, name: actor.name, position, color: colors.get(actor.id) }] : [];
      }),
    [game.actors, layout.positions, colors]
  );
  const unplaced = game.actors.filter((actor) => !layout.positions[actor.id]);
  const selectedActor = selection?.type === 'character' ? actorsById.get(selection.id) : undefined;
  const selectedScenery = selection?.type === 'scenery' ? layout.scenery.find(({ id }) => id === selection.id) : undefined;
  const dimensions = parseDimensions(dimensionText);

  function select(next: BoardSelection | null) {
    setSelection(next);
    setPlacing(null);
    setPlacingToken(null);
  }

  function selectActor(id: string) {
    setSelection({ type: 'character', id });
  }

  function placeScenery(kind: SceneryKind, position: Point) {
    const used = new Set([...layout.scenery, ...layout.unknownScenery].map(({ id }) => id));
    let id = `s-${Date.now().toString(36)}-${nextSceneryId.current++}`;
    while (used.has(id)) id = `s-${Date.now().toString(36)}-${nextSceneryId.current++}`;
    const item: Scenery = { id, kind, position, scale: 1, rotation: 0 };
    // Roads lie under everything else.
    setLayout((previous) => ({
      ...previous,
      scenery: kind === 'road' ? [item, ...previous.scenery] : [...previous.scenery, item],
    }));
    select({ type: 'scenery', id });
  }

  function reposition(target: BoardSelection, position: Point) {
    setLayout((previous) =>
      target.type === 'character'
        ? { ...previous, positions: { ...previous.positions, [target.id]: position } }
        : {
            ...previous,
            scenery: previous.scenery.map((item) => (item.id === target.id ? { ...item, position } : item)),
          }
    );
  }

  function placeToken(id: string, position: Point) {
    reposition({ type: 'character', id }, position);
    select({ type: 'character', id });
  }

  function transformScenery(change: Partial<Pick<Scenery, 'scale' | 'rotation'>>) {
    if (!selectedScenery) return;
    setLayout((previous) => ({
      ...previous,
      scenery: previous.scenery.map((item) => (item.id === selectedScenery.id ? { ...item, ...change } : item)),
    }));
  }

  /** Deleting a token only takes it off the board: the actor stays in the game, waiting to be placed. */
  function deleteSelection() {
    if (!editing || !selection) return;
    const { type, id } = selection;
    setLayout((previous) => {
      if (type === 'scenery') return { ...previous, scenery: previous.scenery.filter((item) => item.id !== id) };
      const positions = { ...previous.positions };
      delete positions[id];
      return { ...previous, positions };
    });
    select(null);
  }

  function handleKey(event: KeyboardEvent) {
    if (!editing || !selection || event.key !== 'Delete' || event.defaultPrevented) return;
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('input:not([type="range"]), textarea, select'))
    ) {
      return;
    }
    event.preventDefault();
    deleteSelection();
  }

  function changeDimension(field: (typeof dimensionFields)[number], value: string) {
    const text = { ...dimensionText, [field]: value };
    setDimensionText(text);
    const next = parseDimensions(text);
    if (!next) return;
    // What a smaller board leaves outside moves to its edge.
    setLayout((previous) => ({
      ...previous,
      dimensions: next,
      positions: Object.fromEntries(
        Object.entries(previous.positions).map(([id, position]) => [id, clampToBoard(position, next)])
      ),
      scenery: previous.scenery.map((item) => ({ ...item, position: clampToBoard(item.position, next) })),
      unknownScenery: previous.unknownScenery.map((item) => ({ ...item, position: clampToBoard(item.position, next) })),
    }));
  }

  function cancelEditing() {
    setLayout(layoutOf(board));
    setDimensionText({
      width: String(board.dimensions.width),
      height: String(board.dimensions.height),
      grid: String(board.dimensions.grid),
    });
    select(null);
    setEditing(false);
  }

  async function save() {
    if (saving || !dimensions) return;
    setSaving(true);
    try {
      const saved = await updateBoard(
        game.id,
        {
          dimensions: layout.dimensions,
          actorPositions: game.actors.flatMap((actor) => {
            const position = layout.positions[actor.id];
            return position ? [{ actorId: actor.id, position }] : [];
          }),
          scenery: [...layout.scenery, ...layout.unknownScenery],
          // A board not created yet has no version to check.
          ...(board.version > 0 ? { version: board.version } : {}),
        },
        auth
      );
      notify.success(t('board-saved'));
      onSaved(saved);
    } catch (error) {
      if (apiErrorCode(error) === 'version-conflict') onConflict();
      else notify.error(error);
    } finally {
      setSaving(false);
    }
  }

  const phase = /^phase_(\d+)$/.exec(game.phase)?.[1];

  const actorButton = (actor: BoardActor, active: boolean, onClick: () => void) => (
    <Box component="li" key={actor.id}>
      <ButtonBase
        onClick={onClick}
        aria-pressed={active}
        sx={{
          width: '100%',
          display: 'flex',
          justifyContent: 'flex-start',
          gap: 1,
          px: 1,
          py: 0.6,
          borderRadius: 1,
          border: 1,
          borderColor: active ? 'primary.main' : 'transparent',
          '&:hover, &.Mui-focusVisible': { bgcolor: 'action.hover' },
        }}
      >
        <Box
          aria-hidden
          sx={{ width: 14, height: 14, flexShrink: 0, borderRadius: '50%', bgcolor: colors.get(actor.id) }}
        />
        <Box sx={{ flex: 1, minWidth: 0, textAlign: 'left' }}>
          <Typography variant="body2" sx={{ fontWeight: active ? 700 : 500, overflowWrap: 'anywhere' }}>
            {actor.name}
          </Typography>
          <Typography variant="caption" color="text.secondary">
            {actor.faction.name}
          </Typography>
        </Box>
      </ButtonBase>
    </Box>
  );

  return (
    <Box
      ref={ref}
      onKeyDown={handleKey}
      sx={{ display: 'flex', flexDirection: 'column', height, minHeight: 320, overflow: 'hidden' }}
    >
      <Stack
        component="header"
        direction="row"
        sx={{
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 1,
          px: 2,
          py: 1,
          flexShrink: 0,
          borderBottom: 1,
          borderColor: 'divider',
        }}
      >
        <Typography
          component="h1"
          variant="h6"
          sx={{ flex: 1, minWidth: 120, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}
        >
          {game.name}
        </Typography>
        <Chip size="small" variant="outlined" label={t('board-round', { round: game.round })} />
        {phase && <Chip size="small" variant="outlined" label={t('board-phase', { phase })} />}
        {game.status === 'finished' && <Chip size="small" label={t('board-game-finished')} />}
        {editing ? (
          <>
            <Button variant="contained" loading={saving} disabled={!dimensions} onClick={() => void save()}>
              {t('board-save')}
            </Button>
            <Button disabled={saving} onClick={cancelEditing}>
              {t('board-cancel')}
            </Button>
          </>
        ) : (
          <>
            {canEdit && (
              <Button variant="contained" onClick={() => setEditing(true)}>
                {t('board-edit')}
              </Button>
            )}
            <Button variant="outlined" onClick={() => onRefresh(false)}>
              {t('board-refresh')}
            </Button>
            <Button variant="outlined" onClick={onBack}>
              {t('board-back-to-game')}
            </Button>
          </>
        )}
        <Button
          variant="outlined"
          aria-controls="board-panel"
          aria-expanded={panelOpen}
          onClick={() => setPanelOpen((open) => !open)}
        >
          {panelOpen ? t('board-hide-panel') : t('board-show-panel')}
        </Button>
      </Stack>

      <Box
        sx={{
          flex: 1,
          minHeight: 0,
          position: 'relative',
          display: 'grid',
          gridTemplateRows: 'minmax(0, 1fr)',
          gridTemplateColumns: {
            xs: 'minmax(0, 1fr)',
            md: panelOpen ? 'minmax(0, 1fr) 320px' : 'minmax(0, 1fr)',
            lg: panelOpen ? 'minmax(0, 1fr) 360px' : 'minmax(0, 1fr)',
          },
        }}
      >
        <Box component="section" sx={{ display: 'flex', position: 'relative', minWidth: 0, minHeight: 0 }}>
          <GameBoard
            board={layout.dimensions}
            tokens={tokens}
            scenery={layout.scenery}
            editor={
              editing
                ? {
                    selection,
                    placing,
                    placingToken,
                    onSelect: select,
                    onMove: reposition,
                    onPlace: placeScenery,
                    onPlaceToken: placeToken,
                  }
                : undefined
            }
            selectedId={selectedActor?.id ?? null}
            onSelect={selectActor}
          />
          <Box
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              maxWidth: 'calc(100% - 24px)',
              pointerEvents: 'none',
              bgcolor: 'background.paper',
              border: 1,
              borderColor: 'divider',
              borderRadius: 1,
              px: 1.25,
              py: 0.6,
            }}
          >
            <Typography variant="body2" color="text.secondary">
              {placingToken
                ? t('board-hint-place-token', { name: actorsById.get(placingToken)?.name })
                : placing
                  ? t('board-hint-place-scenery')
                  : editing
                    ? t('board-hint-edit')
                    : t('board-hint-view', { grid: layout.dimensions.grid })}
            </Typography>
          </Box>
        </Box>

        <Stack
          spacing={2}
          useFlexGap
          component="aside"
          id="board-panel"
          hidden={!panelOpen}
          sx={{
            display: panelOpen ? 'flex' : 'none',
            minHeight: 0,
            overflowY: 'auto',
            overscrollBehavior: 'contain',
            position: { xs: 'absolute', md: 'static' },
            right: { xs: 64, md: 0 },
            bottom: 0,
            zIndex: 1,
            width: { xs: 'min(320px, calc(100% - 68px))', md: 'auto' },
            maxHeight: { xs: '42%', md: '100%' },
            bgcolor: 'background.default',
            p: { xs: 1, md: 1.5 },
            borderLeft: 1,
            borderTop: { xs: 1, md: 0 },
            borderColor: 'divider',
          }}
        >
          {(unplaced.length > 0 || editing) && (
            <Paper component="section" variant="outlined" aria-labelledby="board-unplaced" sx={{ p: 2 }}>
              <Typography id="board-unplaced" component="h2" sx={{ fontWeight: 700 }}>
                {t('board-unplaced', { count: unplaced.length })}
              </Typography>
              <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                {unplaced.length === 0
                  ? t('board-unplaced-none')
                  : editing
                    ? t('board-unplaced-help')
                    : canEdit
                      ? t('board-unplaced-edit-first')
                      : t('board-unplaced-readonly')}
              </Typography>
              {unplaced.length > 0 && (
                <Stack component="ul" spacing={0.25} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
                  {unplaced.map((actor) =>
                    editing ? (
                      actorButton(actor, placingToken === actor.id, () => {
                        setSelection(null);
                        setPlacing(null);
                        setPlacingToken((current) => (current === actor.id ? null : actor.id));
                      })
                    ) : (
                      <Typography component="li" variant="body2" key={actor.id} sx={{ px: 1, py: 0.4 }}>
                        {actor.name}
                      </Typography>
                    )
                  )}
                </Stack>
              )}
            </Paper>
          )}

          {editing ? (
            <>
              <BoardEditor
                placing={placing}
                selectedScenery={selectedScenery}
                selectedCharacter={selectedActor?.name}
                onChoose={(kind) => {
                  setSelection(null);
                  setPlacingToken(null);
                  setPlacing(kind);
                }}
                onTransform={transformScenery}
                onDelete={deleteSelection}
              />
              <Paper component="section" variant="outlined" aria-labelledby="board-dimensions" sx={{ p: 2 }}>
                <Typography id="board-dimensions" component="h2" sx={{ fontWeight: 700, mb: 1.5 }}>
                  {t('board-dimensions')}
                </Typography>
                <Stack direction="row" spacing={1}>
                  {dimensionFields.map((field) => (
                    <TextField
                      key={field}
                      size="small"
                      type="number"
                      label={t(`board-dimensions-${field}`)}
                      value={dimensionText[field]}
                      error={!dimensions}
                      onChange={(event) => changeDimension(field, event.target.value)}
                    />
                  ))}
                </Stack>
                {!dimensions && (
                  <Typography variant="body2" color="error" sx={{ mt: 1 }}>
                    {t('board-dimensions-invalid')}
                  </Typography>
                )}
              </Paper>
            </>
          ) : (
            <Paper component="section" variant="outlined" aria-labelledby="board-actors" sx={{ p: 2 }}>
              <Typography id="board-actors" component="h2" sx={{ fontWeight: 700 }}>
                {t('board-actors')}
              </Typography>
              {tokens.length === 0 ? (
                <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                  {t('board-actors-none')}
                </Typography>
              ) : (
                <Stack component="ul" spacing={0.25} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
                  {game.actors
                    .filter((actor) => layout.positions[actor.id])
                    .map((actor) =>
                      actorButton(actor, selectedActor?.id === actor.id, () => selectActor(actor.id))
                    )}
                </Stack>
              )}
            </Paper>
          )}
        </Stack>
      </Box>
    </Box>
  );
};

export default BoardSession;
