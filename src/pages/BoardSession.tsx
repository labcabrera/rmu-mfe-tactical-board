import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react';
import { useTranslation } from 'react-i18next';
import { useAuth } from 'react-oidc-context';
import AdjustIcon from '@mui/icons-material/Adjust';
import BoltIcon from '@mui/icons-material/Bolt';
import DirectionsRunIcon from '@mui/icons-material/DirectionsRun';
import FavoriteIcon from '@mui/icons-material/Favorite';
import GpsFixedIcon from '@mui/icons-material/GpsFixed';
import HealingIcon from '@mui/icons-material/Healing';
import LabelIcon from '@mui/icons-material/Label';
import PortraitIcon from '@mui/icons-material/Portrait';
import TimelineIcon from '@mui/icons-material/Timeline';
import TrackChangesIcon from '@mui/icons-material/TrackChanges';
import {
  Alert,
  Box,
  Button,
  ButtonBase,
  Chip,
  Paper,
  Stack,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Typography,
} from '@mui/material';
import {
  apiErrorCode,
  assetCandidates,
  combatActionInfo,
  gameNoticesText,
  useGameEvents,
  useLiveMessages,
  useNotify,
  worstLiveStatus,
  type GameNotice,
  normalizeEffectStatus,
} from '@labcabrera-rmu/rmu-react-shared-lib';
import ActionBar from '../actions/ActionBar';
import ActionIconShapes, { alertIcon } from '../actions/ActionIconShapes';
import ActionStack from '../actions/ActionStack';
import { actionBar, needsTarget, type BarActionState, type BarButton } from '../actions/action-bar';
import { actorActionStack, tokenActionMarks } from '../actions/action-stack';
import { updateBoard } from '../api/board.api';
import type { Board, BoardActor, BoardGame, GameSide } from '../api/board.dto';
import ActorEffects from '../board/ActorEffects';
import { BoardEditor } from '../board/BoardEditor';
import { GameBoard, type BoardPath, type BoardRange, type BoardToken, type PendingMove } from '../board/GameBoard';
import ViewBar, { type ViewOption } from '../board/ViewBar';
import {
  addScenery,
  isSceneryKind,
  moveSceneryDepth,
  type BoardSelection,
  type Scenery,
  type SceneryKind,
  type StoredScenery,
} from '../board/boardScenery';
import { actorColors } from '../board/deployment';
import { clampToBoard, facingTowards, type BoardDimensions, type Point } from '../board/geometry';
import { tokenEffect } from '../board/tokenEffects';
import RemoteBoardCombat from '../combat/RemoteBoardCombat';
import { actorAt, attackLines, distancesFrom, isActionClosed, isAttack } from '../combat/combat';
import { useBoardText } from '../i18n';
import { boardEventsUrl, gameEventsUrl, reloadFor, useMemberNames } from '../live/live-updates';
import { endBoardMovement, removeBoardMovement, setActorFacing } from '../movement/board-movement.api';
import { canDeclareMovement, feet, lastPlacedMovement, movementEntries, paceRanges } from '../movement/movement';
import type { PickRequest } from '../movement/pick';
import { declareMovement } from '../movement/tactical.api';
import {
  health,
  isDown,
  phaseDeclarations,
  sortActors,
  type ActorProfile,
  type ActorSort,
  type RoundAction,
  type RoundActor,
} from '../round/round';
import { deleteRoundAction, fetchActorProfiles, fetchRoundActions, fetchRoundActors } from '../round/round.api';

interface Props {
  game: BoardGame;
  board: Board;
  sides: GameSide[];
  canEdit: boolean;
  onBack(): void;
  onRefresh(silent: boolean): void;
  onSaved(board: Board): void;
  /** The board changed without leaving the page: a movement was set, placed or taken back. */
  onBoard(board: Board): void;
  onConflict(): void;
}

/** The layout being edited. Scenery of a kind this client cannot draw is kept apart and saved back untouched. */
type Layout = {
  dimensions: BoardDimensions;
  positions: Record<string, Point>;
  /** Where each actor faces, in degrees; none until someone sets it or the actor moves. */
  facings: Record<string, number>;
  scenery: Scenery[];
  unknownScenery: StoredScenery[];
};

function layoutOf(board: Board): Layout {
  return {
    dimensions: board.dimensions,
    positions: Object.fromEntries(board.actorPositions.map(({ actorId, position }) => [actorId, position])),
    facings: Object.fromEntries(
      board.actorPositions.flatMap(({ actorId, facing }) => (facing === undefined ? [] : [[actorId, facing]]))
    ),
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
  return valid && grid <= width && grid <= height && width <= 6000 && height <= 6000
    ? { width, height, grid }
    : undefined;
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

const engagementKey = 'rmu.tactical-board.engagement';
const pacesKey = 'rmu.tactical-board.paces';
const pathsKey = 'rmu.tactical-board.paths';
const attacksKey = 'rmu.tactical-board.attacks';
const imagesKey = 'rmu.tactical-board.images';
const namesKey = 'rmu.tactical-board.names';
/**
 * The discs of the action icons beside a token, by the state of the action. Their own colors, not the ones of the
 * theme: they sit on the map, small, and must tell apart at a glance.
 */
const markColors = { declared: '#ff9130', ready: '#4cd964', resolved: '#9aa3ad', failed: '#ff5c50', none: '#ece9da' };
const actionMarkersKey = 'rmu.tactical-board.action-markers';
const healthKey = 'rmu.tactical-board.health';
const effectsKey = 'rmu.tactical-board.effects';
const weaponRangesKey = 'rmu.tactical-board.weapon-ranges';

/** Green for a band that helps the shot, pale for a neutral one, from amber to red as it hinders. */
const bandColor = (bonus: number): string =>
  bonus > 0 ? '#7ee08a' : bonus === 0 ? '#e6e2c8' : bonus >= -25 ? '#e9bd73' : bonus >= -50 ? '#e59a66' : '#e07a6a';
const attackColor = '#e5484d';

/** The image of a token: the small thumbnail of a base image, with the image itself in case it is missing. */
function tokenImage(path: string | undefined): { imageUrl?: string; imageFallbackUrl?: string } {
  const [imageUrl, imageFallbackUrl] = assetCandidates([path], 128);
  return { imageUrl, imageFallbackUrl };
}

function readFlag(key: string, fallback: boolean): boolean {
  try {
    const stored = window.localStorage.getItem(key);
    return stored === null ? fallback : stored === 'true';
  } catch {
    return fallback;
  }
}

function writeFlag(key: string, value: boolean) {
  try {
    window.localStorage.setItem(key, String(value));
  } catch {
    // The choice still holds for this visit.
  }
}

const BoardSession = ({ game, board, sides, canEdit, onBack, onRefresh, onSaved, onBoard, onConflict }: Props) => {
  const auth = useAuth();
  const authRef = useRef(auth);
  authRef.current = auth;
  const notify = useNotify();
  const t = useBoardText();
  // Professions, NPC categories and other texts shared by the MFEs are in the common namespace.
  const { t: commonText } = useTranslation();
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
  // Movement (workspace spec 106): the actions of the round in Tactical and the click the panel is waiting for.
  const [roundActions, setRoundActions] = useState<RoundAction[] | null>(null);
  const [roundActors, setRoundActors] = useState<RoundActor[]>([]);
  const [profiles, setProfiles] = useState<Map<string, ActorProfile>>(() => new Map());
  // Past the initiative phase every initiative is rolled: the actors are listed by it unless the user picks the name.
  const initiativesRolled = game.phase !== 'initiative';
  const [sort, setSort] = useState<ActorSort>(initiativesRolled ? 'initiative' : 'name');
  useEffect(() => {
    setSort(initiativesRolled ? 'initiative' : 'name');
  }, [initiativesRolled, game.round]);
  // What the board draws besides the layout: chosen in the View menu and kept in this browser.
  const [showEngagement, setShowEngagement] = useState(() => readFlag(engagementKey, true));
  const [showPaces, setShowPaces] = useState(() => readFlag(pacesKey, true));
  const [showPaths, setShowPaths] = useState(() => readFlag(pathsKey, true));
  const [iconShapes, setIconShapes] = useState<ReadonlyMap<string, Path2D>>(() => new Map());
  const [pick, setPick] = useState<PickRequest | null>(null);
  // Combat (workspace spec 107): what the remote of rmu-mfe-tactical has open, and where its step buttons go.
  // What the remote of the combat dashboard is asked to declare: its whole palette, or one entry of it.
  const [declaring, setDeclaring] = useState<{
    actorId: string;
    anchorEl: HTMLElement | null;
    entryKey?: string;
    requestId?: number;
  } | null>(null);
  const [barBusy, setBarBusy] = useState(false);
  const [openAction, setOpenAction] = useState<{
    id: string;
    targeting: { distances: Record<string, number>; targetId?: string | null } | null;
  } | null>(null);
  const [headerContainer, setHeaderContainer] = useState<HTMLElement | null>(null);
  const [combatToken, setCombatToken] = useState(0);
  const [combatUnavailable, setCombatUnavailable] = useState(false);
  const [showAttacks, setShowAttacks] = useState(() => readFlag(attacksKey, true));
  const [showImages, setShowImages] = useState(() => readFlag(imagesKey, false));
  const [showNames, setShowNames] = useState(() => readFlag(namesKey, true));
  const [showActionMarkers, setShowActionMarkers] = useState(() => readFlag(actionMarkersKey, true));
  const [showHealth, setShowHealth] = useState(() => readFlag(healthKey, true));
  const [showEffects, setShowEffects] = useState(() => readFlag(effectsKey, true));
  const [showWeaponRanges, setShowWeaponRanges] = useState(() => readFlag(weaponRangesKey, true));
  const boardRef = useRef(board);
  boardRef.current = board;

  // The stored board is the layout shown, unless it is being edited: a movement or another session changed it.
  useEffect(() => {
    if (editing) return;
    setLayout(layoutOf(board));
    setDimensionText({
      width: String(board.dimensions.width),
      height: String(board.dimensions.height),
      grid: String(board.dimensions.grid),
    });
    // Leaving the editor is handled by save and cancel.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [board]);

  const reloadActions = useCallback(async () => {
    try {
      const [loaded, actors] = await Promise.all([
        fetchRoundActions(game.id, game.round, authRef.current),
        fetchRoundActors(game.id, game.round, authRef.current).catch(() => [] as RoundActor[]),
      ]);
      setRoundActions(loaded);
      setRoundActors(actors);
    } catch (error) {
      // The board still shows the layout without them.
      console.error('[tactical-board] The movements of the round could not be loaded', error);
    }
  }, [game.id, game.round]);

  useEffect(() => {
    void reloadActions();
  }, [reloadActions, game.phase, board.version]);

  // Level, profession and race do not change during the game: loaded once for the actors it has.
  const profileKey = `${game.actors.map((actor) => actor.id).join(',')}|${roundActors.map((actor) => actor.npcId ?? '').join(',')}`;
  useEffect(() => {
    let current = true;
    fetchActorProfiles(game.actors, roundActors, authRef.current)
      .then((loaded) => current && setProfiles(loaded))
      .catch((error) => console.error('[tactical-board] The actor profiles could not be loaded', error));
    return () => {
      current = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [profileKey]);

  // What another session saved shows up when the window gets the focus back; never over unsaved edits.
  useEffect(() => {
    if (editing) return;
    const refresh = () => {
      if (document.visibilityState !== 'visible') return;
      onRefresh(true);
      // Initiatives and actions declared in the combat dashboard meanwhile.
      void reloadActions();
      setCombatToken((token) => token + 1);
    };
    window.addEventListener('focus', refresh);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.removeEventListener('focus', refresh);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, [editing, onRefresh, reloadActions]);

  // Workspace spec 111: what other users do arrives by itself, through one stream of the game and one of its board.
  // A notice carries no data: the board reads again what it touches and tells who did what. While the layout is being
  // edited nothing is read again, so the edits are not lost; saving then meets the usual version check.
  const memberName = useMemberNames(game.id);
  // What the others do stays in the lower right corner until the user closes it.
  const { push: pushLiveMessage, element: liveMessages } = useLiveMessages();
  const [heard, setHeard] = useState<GameNotice[]>([]);
  const live = useRef({ editing, memberName, actors: game.actors });
  live.current = { editing, memberName, actors: game.actors };
  const onNotices = useCallback(
    (notices: GameNotice[]) => {
      const known = live.current;
      const reload = reloadFor(notices);
      if (!known.editing) {
        if (reload.board || reload.game) onRefresh(true);
        if (reload.round || reload.game) {
          void reloadActions();
          setCombatToken((token) => token + 1);
          setHeard(notices);
        }
      }
      // Another tab of this same user is brought up to date without a message (decision 6).
      const foreign = notices.filter((notice) => notice.by?.userId !== authRef.current.user?.profile.sub);
      if (foreign.length === 0) return;
      pushLiveMessage(
        gameNoticesText(
          foreign,
          {
            user: known.memberName,
            actor: (actorId) => known.actors.find((actor) => actor.id === actorId)?.name,
            action: (actionType) => commonText(combatActionInfo(actionType).labelKey),
          },
          commonText
        )
      );
    },
    [onRefresh, reloadActions, pushLiveMessage, commonText]
  );
  const resync = useCallback(() => {
    if (live.current.editing) return;
    onRefresh(true);
    void reloadActions();
    setCombatToken((token) => token + 1);
  }, [onRefresh, reloadActions]);
  const gameLive = useGameEvents(gameEventsUrl(game.id), { onNotices, onResync: resync, onGone: onBack });
  const boardLive = useGameEvents(boardEventsUrl(game.id), { onNotices, onResync: resync });
  const liveStatus = worstLiveStatus(gameLive, boardLive);

  const colors = useMemo(() => actorColors(game.actors, sides), [game.actors, sides]);
  const healthByActor = useMemo(
    () => new Map(roundActors.map((actor) => [actor.actorId, health(actor.hp)])),
    [roundActors]
  );
  // The gravest effect of each actor, marked on its token, and all of them as text for its tooltip.
  const effectsByActor = useMemo(
    () =>
      new Map(
        roundActors.map((actor) => {
          const penalty = (actor.penalties ?? []).reduce((sum, { value }) => sum + value, 0);
          const lines = actor.effects
            .filter((effect) => effect.status !== 'penalty' || effect.value)
            .map((effect) =>
              [
                commonText(normalizeEffectStatus(effect.status)),
                effect.value && (effect.status === 'grappled' ? `${effect.value} %` : effect.value),
                effect.rounds && commonText('rounds-short', { count: effect.rounds }),
              ]
                .filter(Boolean)
                .join(' ')
            );
          if (penalty) lines.push(`${commonText('penalty')} ${penalty}`);
          return [actor.actorId, { mark: isDown(actor) ? undefined : tokenEffect(actor.effects), lines }] as const;
        })
      ),
    [roundActors, commonText]
  );
  const imagePaths = useMemo(() => new Map(roundActors.map((actor) => [actor.actorId, actor.imageUrl])), [roundActors]);
  const downActors = useMemo(() => new Set(roundActors.filter(isDown).map((actor) => actor.actorId)), [roundActors]);
  // The targets of the open attacks of the selected actor get a ring.
  const selectedId = selection?.type === 'character' ? selection.id : null;
  const targetedActors = useMemo(
    () =>
      new Set(
        (roundActions ?? [])
          .filter((action) => action.actorId === selectedId && isAttack(action) && !isActionClosed(action))
          .flatMap((action) => (action.attacks ?? []).map((attack) => attack.modifiers?.targetId ?? ''))
          .filter(Boolean)
      ),
    [roundActions, selectedId]
  );
  const actions = useMemo(
    () => roundActions && roundActions.filter((action) => action.actionType === 'movement'),
    [roundActions]
  );
  const rates = useMemo(
    () =>
      new Map(roundActors.flatMap(({ actorId, bmr }) => (typeof bmr === 'number' ? [[actorId, bmr] as const] : []))),
    [roundActors]
  );
  const engagement = useMemo(
    () => new Map(roundActors.map((actor) => [actor.actorId, isDown(actor) ? null : (actor.engagementRange ?? null)])),
    [roundActors]
  );
  const initiatives = useMemo(
    () => new Map(roundActors.map(({ actorId, initiative }) => [actorId, initiative])),
    [roundActors]
  );
  const phaseNumber = Number(/^phase_(\d+)$/.exec(game.phase)?.[1] ?? 0);
  // Who has declared in the current phase and whose turn it is, as in the combat dashboard.
  const declarations = useMemo(
    () =>
      phaseNumber > 0 && game.status === 'in_progress' && roundActions
        ? phaseDeclarations(roundActors, roundActions, phaseNumber)
        : undefined,
    [phaseNumber, game.status, roundActors, roundActions]
  );
  // The marks of the phase on the tokens (workspace spec 109): only in the action phases of a game in progress.
  const markers = useMemo(() => {
    if (phaseNumber <= 0 || game.status !== 'in_progress' || !roundActions) return undefined;
    return {
      action: tokenActionMarks(roundActors, roundActions, phaseNumber),
    };
  }, [phaseNumber, game.status, roundActors, roundActions]);
  const actorsById = useMemo(() => new Map(game.actors.map((actor) => [actor.id, actor])), [game.actors]);
  // The action icons over each token (workspace spec 114): the icon of the type in the color of the state.
  const tokenActions = useMemo(() => {
    const stateColor = (state: BarActionState): string =>
      state === 'resolved'
        ? markColors.resolved
        : state === 'failed'
          ? markColors.failed
          : state === 'optimal'
            ? markColors.ready
            : markColors.declared;
    const result = new Map<string, { actions: NonNullable<BoardToken['actions']>; tip: string }>();
    for (const [actorId, { marks, more, urgent }] of markers?.action ?? []) {
      result.set(actorId, {
        actions: {
          icons: marks.map((mark) => ({ icon: mark.actionType, color: stateColor(mark.state) })),
          more,
          alert: { icon: alertIcon, color: markColors.none },
          summary: urgent ? stateColor(urgent) : undefined,
        },
        tip:
          marks.length === 0
            ? t('board-token-no-actions')
            : [
                ...marks.map(
                  (mark) =>
                    `${commonText(combatActionInfo(mark.actionType).labelKey)}: ${t(`board-bar-state-${mark.state}`)}`
                ),
                ...(more > 0 ? [t('board-token-more-actions', { count: more })] : []),
              ].join('\n'),
      });
    }
    return result;
  }, [markers, t, commonText]);
  const iconTypes = useMemo(
    () => [...new Set((roundActions ?? []).map((action) => action.actionType))],
    [roundActions]
  );
  const tokens = useMemo<BoardToken[]>(
    () =>
      game.actors.flatMap((actor) => {
        const position = layout.positions[actor.id];
        return position
          ? [
              {
                id: actor.id,
                name: actor.name,
                position,
                color: colors.get(actor.id),
                facing: layout.facings[actor.id],
                hideName: !showNames,
                ...(showImages ? tokenImage(imagePaths.get(actor.id)) : {}),
                // A dead or unconscious actor has no health bar: it is out of the fight.
                health: !editing && showHealth && !downActors.has(actor.id) ? healthByActor.get(actor.id) : undefined,
                actions: !editing && showActionMarkers ? tokenActions.get(actor.id)?.actions : undefined,
                effect: !editing && showEffects ? effectsByActor.get(actor.id)?.mark : undefined,
                tip: editing
                  ? undefined
                  : [
                      ...(showEffects ? (effectsByActor.get(actor.id)?.lines ?? []) : []),
                      ...(showActionMarkers ? [tokenActions.get(actor.id)?.tip] : []),
                    ]
                      .filter(Boolean)
                      .join('\n'),
                turn: !editing && declarations?.get(actor.id) === 'turn',
                down: downActors.has(actor.id),
                targeted: !editing && targetedActors.has(actor.id),
                engagement: !editing && showEngagement ? (engagement.get(actor.id) ?? undefined) : undefined,
              },
            ]
          : [];
      }),
    [
      game.actors,
      layout.positions,
      layout.facings,
      colors,
      declarations,
      editing,
      engagement,
      showEngagement,
      showImages,
      showNames,
      imagePaths,
      tokenActions,
      showHealth,
      healthByActor,
      showEffects,
      effectsByActor,
      showActionMarkers,
      downActors,
      targetedActors,
    ]
  );
  const unplaced = game.actors.filter((actor) => !layout.positions[actor.id]);
  const selectedActor = selection?.type === 'character' ? actorsById.get(selection.id) : undefined;
  const selectedScenery =
    selection?.type === 'scenery' ? layout.scenery.find(({ id }) => id === selection.id) : undefined;
  const dimensions = parseDimensions(dimensionText);
  const canAct = game.access !== 'read' && game.status !== 'finished';
  const entries = useMemo(() => movementEntries(actions ?? [], board.movements ?? []), [actions, board.movements]);
  // The buttons of the action bar of the selected actor (workspace spec 110).
  const selectedBar = useMemo(() => {
    if (!selectedActor) return null;
    const phaseNow = game.status === 'in_progress' ? Number(/^phase_(\d+)$/.exec(game.phase)?.[1]) || null : null;
    const profile = profiles.get(selectedActor.id);
    return actionBar({
      actor: roundActors.find((actor) => actor.actorId === selectedActor.id),
      actions: (roundActions ?? []).filter((action) => action.actorId === selectedActor.id),
      phase: phaseNow,
      placed: !!layout.positions[selectedActor.id],
      mayMove:
        phaseNow !== null &&
        canDeclareMovement(
          entries.filter((entry) => entry.action.actorId === selectedActor.id),
          phaseNow
        ),
      npc: selectedActor.type === 'npc',
      caster: profile?.kind === 'character' ? profile.caster : undefined,
    });
  }, [selectedActor, game.status, game.phase, profiles, roundActors, roundActions, layout.positions, entries]);
  const toPlace = entries.filter((entry) => entry.state === 'to-place' && actorsById.has(entry.action.actorId));
  const selectedRound = selectedActor && roundActors?.find((each) => each.actorId === selectedActor.id);
  const actorNames = useMemo(() => new Map(game.actors.map((actor) => [actor.id, actor.name])), [game.actors]);
  /** Resolved movements whose token has not been dragged yet, for the stack of actions. */
  const toMove = useMemo(
    () =>
      new Map(entries.filter((entry) => entry.state === 'to-place').map((entry) => [entry.action.id, entry.distance])),
    [entries]
  );
  // How far the selected actor gets in a phase at each pace: a guide to choose where it goes.
  const selectedBmr = selectedActor ? rates.get(selectedActor.id) : undefined;
  const paceCircles = useMemo<BoardRange[]>(
    () =>
      selectedBmr
        ? paceRanges(selectedBmr).map(({ pace, distance }) => ({
            radius: distance,
            label: `${t(`board-pace-${pace}`)} ${feet(distance)}`,
          }))
        : [],
    [selectedBmr, t]
  );
  // How far the ranged weapon of the selected actor shoots, band by band, with what each one adds to the attack.
  const selectedWeapon = selectedActor
    ? roundActors.find((actor) => actor.actorId === selectedActor.id)?.weaponRanges
    : undefined;
  const weaponCircles = useMemo<BoardRange[]>(
    () =>
      (selectedWeapon?.bands ?? []).map(({ to, bonus }) => ({
        radius: to,
        label: `${bonus > 0 ? '+' : ''}${bonus} · ${feet(to)}`,
        color: bandColor(bonus),
        weapon: true,
      })),
    [selectedWeapon]
  );
  const ranges = useMemo(
    () => [...(showPaces ? paceCircles : []), ...(showWeaponRanges ? weaponCircles : [])],
    [showPaces, paceCircles, showWeaponRanges, weaponCircles]
  );
  const paths = useMemo<BoardPath[]>(() => {
    // A movement whose action is gone from the round (deleted in the combat dashboard) is not drawn.
    const known = actions && new Set(actions.map((action) => action.id));
    return (board.movements ?? [])
      .filter((movement) => movement.round === game.round && (!known || known.has(movement.actionId)))
      .map((movement) => ({
        id: movement.actionId,
        from: movement.from,
        to: movement.to ?? movement.destination,
        pending: !movement.to,
        color: colors.get(movement.actorId),
      }));
  }, [actions, board.movements, game.round, colors]);
  const attackPaths = useMemo<BoardPath[]>(
    () =>
      attackLines(roundActions ?? [], layout.positions).map((line) => ({
        id: line.id,
        from: layout.positions[line.actorId],
        to: layout.positions[line.targetId],
        pending: !line.done,
        color: attackColor,
        kind: 'attack',
      })),
    [roundActions, layout.positions]
  );
  // Resolved movements whose token has not been taken to where they end (the drag is for whoever acts in the game).
  const pendingMoves = useMemo<PendingMove[]>(
    () =>
      entries
        .filter(({ action, state }) => state === 'to-place' && !!layout.positions[action.actorId])
        .map(({ action, distance }) => ({ tokenId: action.actorId, distance, draggable: canAct })),
    [entries, layout.positions, canAct]
  );
  // The movement the user can place now: the one of the selected actor, or the only one there is.
  const dragMove =
    pendingMoves.find((move) => move.draggable && move.tokenId === selectedActor?.id) ??
    (pendingMoves.filter((move) => move.draggable).length === 1
      ? pendingMoves.find((move) => move.draggable)
      : undefined);
  const dragHint =
    dragMove &&
    t('board-move-hint-drag', { name: actorsById.get(dragMove.tokenId)?.name, distance: feet(dragMove.distance) });
  const shownPaths = [...(showPaths ? paths : []), ...(showAttacks ? attackPaths : [])];
  // Said only while something is expected of the user: placing, editing, picking a point or dragging a movement.
  const operationHint = placingToken
    ? t('board-hint-place-token', { name: actorsById.get(placingToken)?.name })
    : placing
      ? t('board-hint-place-scenery')
      : editing
        ? t('board-hint-edit')
        : pick
          ? pick.hint
          : dragHint || null;
  const viewOption = (
    key: string,
    name: string,
    icon: ViewOption['icon'],
    on: boolean,
    storageKey: string,
    set: (value: boolean) => void
  ): ViewOption => ({
    key,
    label: t(`board-view-${name}`),
    help: t(`board-view-${name}-help`),
    icon,
    on,
    onToggle: () => {
      writeFlag(storageKey, !on);
      set(!on);
    },
  });
  const viewOptions: ViewOption[] = [
    viewOption(
      'engagement',
      'engagement',
      <AdjustIcon fontSize="small" />,
      showEngagement,
      engagementKey,
      setShowEngagement
    ),
    viewOption('paces', 'paces', <DirectionsRunIcon fontSize="small" />, showPaces, pacesKey, setShowPaces),
    viewOption(
      'weapon-ranges',
      'weapon-ranges',
      <TrackChangesIcon fontSize="small" />,
      showWeaponRanges,
      weaponRangesKey,
      setShowWeaponRanges
    ),
    viewOption('paths', 'paths', <TimelineIcon fontSize="small" />, showPaths, pathsKey, setShowPaths),
    viewOption('attacks', 'attacks', <GpsFixedIcon fontSize="small" />, showAttacks, attacksKey, setShowAttacks),
    viewOption('images', 'images', <PortraitIcon fontSize="small" />, showImages, imagesKey, setShowImages),
    viewOption('names', 'names', <LabelIcon fontSize="small" />, showNames, namesKey, setShowNames),
    viewOption(
      'action-markers',
      'action-markers',
      <BoltIcon fontSize="small" />,
      showActionMarkers,
      actionMarkersKey,
      setShowActionMarkers
    ),
    viewOption('health', 'health', <FavoriteIcon fontSize="small" />, showHealth, healthKey, setShowHealth),
    viewOption('effects', 'effects', <HealingIcon fontSize="small" />, showEffects, effectsKey, setShowEffects),
  ];

  /** Opens an action in the dialog of the dashboard; an attack goes with the distances the board measures. */
  function openInDialog(action: { id: string; actorId: string }, targetId?: string) {
    setPick(null);
    setOpenAction({
      id: action.id,
      targeting: { distances: distancesFrom(action.actorId, layout.positions), targetId: targetId ?? null },
    });
  }

  /**
   * Opens an action to resolve it. The target of an attack is chosen then, not when it is declared (workspace spec 110):
   * one without a target first asks for it with a click on the map, and the distances are the ones of that moment.
   */
  function openActionById(actionId: string) {
    const action = roundActions?.find((each) => each.id === actionId);
    if (!action) {
      openInDialog({ id: actionId, actorId: selectedId ?? '' });
      return;
    }
    if (!canAct || !needsTarget(action) || !layout.positions[action.actorId]) {
      openInDialog(action);
      return;
    }
    setPick({
      hint: t('board-attack-hint-target', { name: actorsById.get(action.actorId)?.name }),
      cancelLabel: t('board-attack-choose-in-dialog'),
      onPoint: (point) => {
        const targetId = actorAt(point, layout.positions, action.actorId);
        if (!targetId) return false;
        openInDialog(action, targetId);
      },
      onCancel: () => openInDialog(action),
    });
  }

  /** Declared with the combat dashboard: nothing opens by itself, the action waits in its button (decision 4). */
  function handleDeclared() {
    setDeclaring(null);
    void reloadActions();
  }

  async function runBar(work: () => Promise<void>) {
    setBarBusy(true);
    try {
      await work();
    } catch (error) {
      notify.error(error);
    } finally {
      setBarBusy(false);
    }
  }

  /**
   * A movement is declared like any other action, without saying where it goes: once it is resolved and its distance
   * is known, its token is dragged inside the circle of that distance.
   */
  function declareMove(actor: BoardActor, free: boolean) {
    const phaseStart = Number(/^phase_(\d+)$/.exec(game.phase)?.[1]);
    if (!phaseStart) return;
    void runBar(async () => {
      try {
        await declareMovement({ gameId: game.id, actorId: actor.id, phase: phaseStart, free }, authRef.current);
      } finally {
        await reloadActions();
        setCombatToken((token) => token + 1);
      }
    });
  }

  /** The token of a resolved movement was dropped: the movement ends there. */
  async function dropMovement(actorId: string, to: Point) {
    const entry = entries.find(({ action, state }) => action.actorId === actorId && state === 'to-place');
    if (!entry) return;
    try {
      onBoard(await endBoardMovement(game.id, entry.action.id, { actorId, round: game.round }, to, authRef.current));
    } catch (error) {
      notify.error(error);
    }
  }

  /** Turns the actor to face the point clicked on the map. */
  function faceActor(actor: BoardActor) {
    const position = layout.positions[actor.id];
    if (!position) return;
    setPick({
      hint: t('board-face-hint', { name: actor.name }),
      onPoint: (point) =>
        void runBar(async () =>
          onBoard(await setActorFacing(game.id, actor.id, facingTowards(position, point), authRef.current))
        ),
    });
  }

  /** A button of the action bar: it opens its action when one is not over, and declares otherwise. */
  function pressBar(actor: BoardActor, button: BarButton, anchorEl: HTMLElement) {
    if (button.openActionId) openActionById(button.openActionId);
    else if (button.key === 'face') faceActor(actor);
    else if (button.key === 'movement' || button.key === 'free-movement')
      declareMove(actor, button.key === 'free-movement');
    else if (button.key === 'more') setDeclaring({ actorId: actor.id, anchorEl });
    else setDeclaring({ actorId: actor.id, anchorEl, entryKey: button.key, requestId: Date.now() });
  }

  /**
   * A movement resolved in the dialog. With a distance, its actor is selected and the dialog closed, so the user sees
   * the circle and drags the token; without one there is nothing to place.
   */
  async function handleActionChanged(action: {
    id: string;
    actorId?: string;
    actionType: string;
    status: string;
    movement?: { calculated?: { distance: number } | null } | null;
  }) {
    if (action.actionType !== 'movement' || action.status !== 'completed') return;
    const distance = action.movement?.calculated?.distance ?? 0;
    if (distance > 0) {
      await reloadActions();
      if (action.actorId && layout.positions[action.actorId]) {
        setSelection({ type: 'character', id: action.actorId });
        setOpenAction(null);
      }
      return;
    }
    // A destination kept from before this way of moving is of no use any more.
    const movement = boardRef.current.movements?.find((each) => each.actionId === action.id);
    if (!movement || movement.to) return;
    try {
      onBoard(await removeBoardMovement(game.id, action.id, authRef.current));
    } catch (error) {
      notify.error(error);
    }
  }

  /**
   * Deletes an action of the round from the stack of the selected actor (workspace spec 112). A movement also leaves
   * the board: its token goes back to where it started.
   */
  const deleteAction = (action: RoundAction) =>
    runBar(async () => {
      await deleteRoundAction(action.id, authRef.current);
      if (openAction?.id === action.id) setOpenAction(null);
      if (boardRef.current.movements?.some((movement) => movement.actionId === action.id)) {
        onBoard(await removeBoardMovement(game.id, action.id, authRef.current));
      }
      await reloadActions();
      onRefresh(true);
    });

  /** Ends a resolved movement with its token where it is. */
  const stayInPlace = (action: RoundAction) =>
    runBar(async () => {
      const position = layout.positions[action.actorId];
      if (!position) return;
      const target = { actorId: action.actorId, round: game.round };
      onBoard(await endBoardMovement(game.id, action.id, target, position, authRef.current));
    });

  /** Takes the token back to where a placed movement started; the movement waits to be placed again. */
  const undoMovement = (action: RoundAction) =>
    runBar(async () => onBoard(await removeBoardMovement(game.id, action.id, authRef.current)));

  function cancelPick() {
    const cancelled = pick;
    setPick(null);
    cancelled?.onCancel?.();
  }

  function select(next: BoardSelection | null) {
    setSelection(next);
    setPlacing(null);
    setPlacingToken(null);
    setPick(null);
  }

  function selectActor(id: string | null) {
    setSelection(id === null ? null : { type: 'character', id });
    setPick(null);
  }

  function placeScenery(kind: SceneryKind, position: Point) {
    const used = new Set([...layout.scenery, ...layout.unknownScenery].map(({ id }) => id));
    let id = `s-${Date.now().toString(36)}-${nextSceneryId.current++}`;
    while (used.has(id)) id = `s-${Date.now().toString(36)}-${nextSceneryId.current++}`;
    const item: Scenery = { id, kind, position, scale: 1, rotation: 0 };
    // Roads and floors lie under everything else.
    setLayout((previous) => ({ ...previous, scenery: addScenery(previous.scenery, item) }));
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

  function moveSelectedDepth(step: 1 | -1) {
    if (!selectedScenery) return;
    setLayout((previous) => ({ ...previous, scenery: moveSceneryDepth(previous.scenery, selectedScenery.id, step) }));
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
      select(null);
      setEditing(false);
      onSaved(saved);
    } catch (error) {
      if (apiErrorCode(error) === 'version-conflict') {
        select(null);
        setEditing(false);
        onConflict();
      } else notify.error(error);
    } finally {
      setSaving(false);
    }
  }

  const phase = /^phase_(\d+)$/.exec(game.phase)?.[1];

  /** "Melee Attack → Glunk": the type of the action as the dashboard names it, and the targets of an attack. */
  /** Level, profession and race of a character, category and level of an NPC; the faction when they are not known. */
  const actorSummary = (actor: BoardActor) => {
    const profile = profiles.get(actor.id);
    if (!profile) return actor.faction.name;
    if (profile.kind === 'npc') {
      return `${commonText(`npc-category-${profile.category}`)} · ${commonText('level')} ${profile.level}`;
    }
    const profession = t('board-actor-profession', {
      profession: commonText(profile.professionId),
      level: profile.level,
    });
    return profile.race ? `${profession} · ${profile.race}` : profession;
  };

  const actorButton = (actor: BoardActor, active: boolean, onClick: () => void) => {
    const declaration = editing ? undefined : declarations?.get(actor.id);
    const initiative = initiatives.get(actor.id);
    const turn = declaration === 'turn';
    return (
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
            borderColor: active ? 'primary.main' : turn ? 'warning.main' : 'transparent',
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
            <Typography variant="caption" color="text.secondary" component="div">
              {actorSummary(actor)}
            </Typography>
            {declaration && (
              <Chip
                size="small"
                variant={turn ? 'filled' : 'outlined'}
                color={turn ? 'warning' : declaration === 'declared' ? 'success' : 'default'}
                label={t(`board-declaration-${declaration}`)}
                sx={{ mt: 0.5, height: 20 }}
              />
            )}
          </Box>
          {typeof initiative === 'number' && (
            <Box sx={{ flexShrink: 0, textAlign: 'right' }} aria-label={t('board-initiative-of', { initiative })}>
              <Typography sx={{ fontWeight: 700, lineHeight: 1.1, fontVariantNumeric: 'tabular-nums' }}>
                {initiative}
              </Typography>
              <Typography variant="caption" color="text.secondary" aria-hidden>
                {t('board-initiative-short')}
              </Typography>
            </Box>
          )}
        </ButtonBase>
      </Box>
    );
  };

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
        {/* The round and its phases are in the header of the combat dashboard below; without it, here. */}
        {(editing || combatUnavailable) && (
          <>
            <Chip size="small" variant="outlined" label={t('board-round', { round: game.round })} />
            {phase && <Chip size="small" variant="outlined" label={t('board-phase', { phase })} />}
          </>
        )}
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
              <Button
                variant="contained"
                onClick={() => {
                  select(null);
                  setEditing(true);
                }}
              >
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
      {/* The round header of the combat dashboard is rendered here by its remote. */}
      {!editing && !combatUnavailable && (
        <Box ref={setHeaderContainer} sx={{ flexShrink: 0, borderBottom: 1, borderColor: 'divider' }} />
      )}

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
            icons={iconShapes}
            scaleLabel={t('board-grid-scale', { grid: layout.dimensions.grid })}
            scenery={layout.scenery}
            paths={editing ? undefined : shownPaths}
            // While a movement waits for its token, only its circle is drawn around it.
            ranges={
              editing || pick?.range !== undefined || pendingMoves.some((move) => move.tokenId === selectedActor?.id)
                ? undefined
                : ranges
            }
            movementRange={editing ? undefined : pick?.range}
            pickingDestination={!editing && !!pick}
            moves={editing || pick ? undefined : pendingMoves}
            onMoveDrop={dropMovement}
            onDestination={(point) => {
              // A click that is not what the request waits for keeps it waiting.
              if (pick?.onPoint(point) !== false) setPick((current) => (current === pick ? null : current));
            }}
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
          {/* The view options and, under them, what the operation under way expects. */}
          <Stack
            spacing={1}
            sx={{
              position: 'absolute',
              top: 12,
              left: 12,
              maxWidth: 'calc(100% - 24px)',
              alignItems: 'flex-start',
              pointerEvents: 'none',
            }}
          >
            <ViewBar label={t('board-view')} options={viewOptions} />
            {operationHint && (
              <Typography
                variant="body2"
                color="text.secondary"
                role="status"
                sx={{
                  bgcolor: 'background.paper',
                  border: 1,
                  borderColor: 'divider',
                  borderRadius: 1,
                  px: 1.25,
                  py: 0.6,
                }}
              >
                {operationHint}
              </Typography>
            )}
          </Stack>
          <ActionIconShapes actionTypes={iconTypes} onShapes={setIconShapes} />
          {/* The stack of actions (left), the action bar (centre) and the effects (right) share the lower edge of the map. */}
          <Box
            sx={{
              position: 'absolute',
              left: 12,
              // The zoom buttons keep the lower right corner.
              right: 76,
              bottom: 12,
              // The bar is centred on the map while it fits beside the stack; on a narrow map it moves right, then scrolls.
              display: 'grid',
              gridTemplateColumns: 'minmax(max-content, 1fr) minmax(0, auto) minmax(max-content, 1fr)',
              alignItems: 'end',
              columnGap: 1,
              pointerEvents: 'none',
            }}
          >
            {!editing && selectedActor && roundActions && (
              <ActionStack
                actorName={selectedActor.name}
                actions={actorActionStack(roundActions, selectedActor.id)}
                phases={4}
                currentPhase={phaseNumber}
                actorNames={actorNames}
                toMove={toMove}
                canStay={canAct && !!layout.positions[selectedActor.id]}
                undoable={canAct ? lastPlacedMovement(entries, selectedActor.id)?.action.id : undefined}
                canDelete={canAct && game.status === 'in_progress' && !combatUnavailable}
                busy={barBusy || !!pick}
                onDelete={(action) => void deleteAction(action)}
                onStay={(action) => void stayInPlace(action)}
                onUndo={(action) => void undoMovement(action)}
                onOpen={(action) => openActionById(action.id)}
              />
            )}
            {!editing && canAct && selectedActor && selectedBar && (
              <ActionBar
                actorName={selectedActor.name}
                buttons={selectedBar}
                disabled={barBusy || combatUnavailable}
                pick={pick}
                onCancelPick={cancelPick}
                onPress={(button, anchorEl) => pressBar(selectedActor, button, anchorEl)}
              />
            )}
            {!editing && selectedActor && selectedRound && (
              <ActorEffects
                actorName={selectedActor.name}
                effects={selectedRound.effects}
                penalties={selectedRound.penalties ?? []}
                nameOf={(actorId) => actorNames.get(actorId)}
              />
            )}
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
                depth={
                  selectedScenery && {
                    index: layout.scenery.indexOf(selectedScenery) + 1,
                    total: layout.scenery.length,
                  }
                }
                onDepth={moveSelectedDepth}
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
            <>
              {combatUnavailable && (
                <Alert
                  severity="warning"
                  action={
                    <Button color="inherit" onClick={onBack}>
                      {t('board-back-to-game')}
                    </Button>
                  }
                >
                  {t('board-move-form-unavailable')}
                </Alert>
              )}
              {toPlace.length > 0 && (
                <Paper component="section" variant="outlined" aria-labelledby="board-to-place" sx={{ p: 2 }}>
                  <Typography id="board-to-place" component="h2" sx={{ fontWeight: 700 }}>
                    {t('board-to-place', { count: toPlace.length })}
                  </Typography>
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {t('board-to-place-help')}
                  </Typography>
                  <Stack component="ul" spacing={0.25} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
                    {[...new Set(toPlace.map((entry) => entry.action.actorId))].map((actorId) => {
                      const actor = actorsById.get(actorId);
                      return actor
                        ? actorButton(actor, selectedActor?.id === actorId, () => selectActor(actorId))
                        : null;
                    })}
                  </Stack>
                </Paper>
              )}
              <Paper component="section" variant="outlined" aria-labelledby="board-actors" sx={{ p: 2 }}>
                <Stack direction="row" sx={{ alignItems: 'center', justifyContent: 'space-between', gap: 1 }}>
                  <Typography id="board-actors" component="h2" sx={{ fontWeight: 700 }}>
                    {t('board-actors')}
                  </Typography>
                  {/* With the round header the order is chosen there. */}
                  {combatUnavailable && (
                    <ToggleButtonGroup
                      exclusive
                      size="small"
                      value={sort}
                      aria-label={t('board-sort')}
                      onChange={(_, next: ActorSort | null) => next && setSort(next)}
                    >
                      <ToggleButton value="name" sx={{ py: 0.25 }}>
                        {t('board-sort-name')}
                      </ToggleButton>
                      <ToggleButton value="initiative" sx={{ py: 0.25 }}>
                        {t('board-sort-initiative')}
                      </ToggleButton>
                    </ToggleButtonGroup>
                  )}
                </Stack>
                {tokens.length === 0 ? (
                  <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
                    {t('board-actors-none')}
                  </Typography>
                ) : (
                  <Stack component="ul" spacing={0.25} sx={{ listStyle: 'none', p: 0, m: 0, mt: 1 }}>
                    {sortActors(
                      game.actors.filter((actor) => layout.positions[actor.id]),
                      sort,
                      initiatives
                    ).map((actor) => actorButton(actor, selectedActor?.id === actor.id, () => selectActor(actor.id)))}
                  </Stack>
                )}
              </Paper>
            </>
          )}
        </Stack>
      </Box>
      {liveMessages}
      {!editing && !combatUnavailable && (
        <RemoteBoardCombat
          gameId={game.id}
          headerContainer={headerContainer}
          sort={sort}
          onSortChange={setSort}
          declare={declaring}
          onDeclareClose={() => setDeclaring(null)}
          onDeclared={handleDeclared}
          actionId={openAction?.id ?? null}
          targeting={openAction?.targeting ?? null}
          onActionClose={() => setOpenAction(null)}
          onActionChanged={(action) => void handleActionChanged(action)}
          onChanged={() => {
            onRefresh(true);
            void reloadActions();
          }}
          refreshToken={combatToken}
          liveStatus={liveStatus}
          heard={heard}
          onFailed={() => setCombatUnavailable(true)}
        />
      )}
    </Box>
  );
};

export default BoardSession;
