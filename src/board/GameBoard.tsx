import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from 'react';
import { Box, Button, ButtonGroup, Typography } from '@mui/material';
import { useBoardText } from '../i18n';
import {
  boardPointAt,
  boundCamera,
  initialCamera,
  panCamera,
  wheelCamera,
  zoomCamera,
  zoomLimits,
  type Camera,
  type Viewport,
} from './boardCamera';
import { drawTerrain, pixelsPerFoot } from './boardDrawing';
import {
  drawScenery,
  hitsScenery,
  isSceneryKind,
  sceneryDragType,
  type BoardSelection,
  type Scenery,
  type SceneryKind,
} from './boardScenery';
import {
  clampToBoard,
  distanceBetween,
  isOnBoard,
  movementDrop,
  reachableDestination,
  type BoardDimensions,
  type Point,
} from './geometry';
import { effectDiscRadius, effectPosition, type TokenEffect } from './tokenEffects';
import { actionDiscRadius, actionIconSize, actionIconX, facingArrow, tokenRadius } from './tokenMarks';

/** A token on the board: an actor of the game at a position, in feet. */
/** `turn`: the actor is the next to declare in the phase, and its token gets a ring. */
export type BoardToken = {
  id: string;
  name: string;
  /** Draws the token without the label of its name. */
  hideName?: boolean;
  position: Point;
  imageUrl?: string;
  /** Tried when `imageUrl` does not load (a thumbnail that was never built). */
  imageFallbackUrl?: string;
  color?: string;
  turn?: boolean;
  /** Out of the fight: drawn faded. */
  down?: boolean;
  /** Target of an open attack of the selected token: a ring in the color of the attacks. */
  targeted?: boolean;
  /**
   * Marks to the right of the token: one icon per action of its actor in the round, each in the color of
   * its state, and how many more do not fit. Without icons its actor has declared nothing and `alert` is drawn. Too
   * small on screen, the row becomes one mark: the alert, or a dot in the `summary` color.
   */
  actions?: {
    icons: { icon: string; color: string }[];
    more?: number;
    alert?: { icon: string; color: string };
    summary?: string;
  };
  /** What the pointer over the token says, for example its actions. */
  tip?: string;
  /** Where its actor faces, in degrees clockwise from the positive x axis: an arrow on the edge of the token. */
  facing?: number;
  /** Health bar over the token: how full it is (0 to 1) and its color. */
  health?: { ratio: number; level: 'good' | 'hurt' | 'critical' };
  /** The gravest effect of its actor: a small mark on the edge of the token. */
  effect?: TokenEffect;
  /** Reach of its melee attacks, in feet: a shaded zone around the token. */
  engagement?: number;
};
type Token = BoardToken;
/** A circle around the selected token, with its label on it. */
export type BoardRange = {
  radius: number;
  label: string;
  /** Its own color; otherwise the one of its place in the list. */
  color?: string;
  /** A range of the weapon: a solid circle, with its label on the lower half so it keeps clear of the paces. */
  weapon?: boolean;
};

/** A movement drawn on the board: an arrow to where it goes while `pending`, the trail it left once done. */
export type BoardPath = {
  id: string;
  from: Point;
  to: Point;
  pending: boolean;
  color?: string;
  /** An attack keeps its color while pending and ends at the edge of the target token. */
  kind?: 'attack';
};

function drawPath(ctx: CanvasRenderingContext2D, path: BoardPath, scale: number) {
  const fromX = path.from.x * pixelsPerFoot;
  const fromY = path.from.y * pixelsPerFoot;
  const centerX = path.to.x * pixelsPerFoot;
  const centerY = path.to.y * pixelsPerFoot;
  const full = Math.hypot(centerX - fromX, centerY - fromY);
  if (full < 1) return;
  // An attack stops at the token it strikes, so its head is not under it.
  const trim = path.kind === 'attack' ? Math.min(tokenRadius + 4, full / 2) : 0;
  const toX = centerX - ((centerX - fromX) / full) * trim;
  const toY = centerY - ((centerY - fromY) / full) * trim;
  const length = full - trim;
  ctx.save();
  ctx.globalAlpha = path.pending ? 0.95 : 0.55;
  ctx.strokeStyle = path.pending && path.kind !== 'attack' ? accent : (path.color ?? '#c8c4ac');
  ctx.fillStyle = ctx.strokeStyle;
  ctx.lineWidth = (path.pending ? 2.5 : 2) / scale;
  if (path.pending) ctx.setLineDash([8 / scale, 6 / scale]);
  ctx.beginPath();
  ctx.moveTo(fromX, fromY);
  ctx.lineTo(toX, toY);
  ctx.stroke();
  ctx.setLineDash([]);
  if (path.pending || path.kind === 'attack') {
    const head = Math.min(14 / scale, length / 2);
    const angle = Math.atan2(toY - fromY, toX - fromX);
    ctx.beginPath();
    ctx.moveTo(toX, toY);
    ctx.lineTo(toX - head * Math.cos(angle - 0.45), toY - head * Math.sin(angle - 0.45));
    ctx.lineTo(toX - head * Math.cos(angle + 0.45), toY - head * Math.sin(angle + 0.45));
    ctx.closePath();
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(fromX, fromY, 4 / scale, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}
const accent = '#f2c981';
const dragThreshold = 6;
const turnColor = '#f0a83a';
/** Below this scale the action icons of a token become one mark. */
const actionIconsScale = 0.8;
const actionIconStep = 19;
const healthColors = { good: '#3fb950', hurt: '#e3b341', critical: '#e5484d' };
const healthBarOffset = { near: 10, ring: 15, arrow: 18 };
/** How much of their color the edge and the marks of a token keep while another one is selected. */
const mutedAlpha = 0.55;
/** Effects keep more of it: who is stunned matters when choosing a target. */
const mutedEffectAlpha = 0.8;

/** Degrees between where a token faces and straight up; 180 when it faces nowhere. */
const turnedFromUp = (facing: number | undefined) =>
  facing === undefined ? 180 : Math.abs(((((facing + 90) % 360) + 540) % 360) - 180);
// The zone an actor threatens is a faint wash of its own color: its flanks a little stronger, its rear the strongest.
const engagementAlpha = { front: 0.07, flank: 0.13, rear: 0.2 };
const attackColor = '#e5484d';
/** Slowest pace first: cool to warm. */
const rangeColors = ['#8fb7c9', '#9ccf9a', '#d8d48a', '#e9bd73', '#e59a66', '#e07a6a'];

type BoardView = { viewport: Viewport; camera: Camera; pixelRatio: number };
type PointerGesture = {
  id: number;
  last: Point;
  dragging: boolean;
  target?: { selection: BoardSelection; offset: Point };
  /** A token being taken to where its resolved movement ends. */
  move?: { tokenId: string; origin: Point; distance: number; offset: Point };
};

/** A resolved movement waiting for its token to be dragged: it may end up to `distance` feet from where it is. */
export type PendingMove = { tokenId: string; distance: number; draggable: boolean };

interface EditorInteractions {
  selection: BoardSelection | null;
  placing: SceneryKind | null;
  onSelect(selection: BoardSelection | null): void;
  onMove(selection: BoardSelection, position: Point): void;
  onPlace(kind: SceneryKind, position: Point): void;
  /** Actor waiting for a click on the map to get its position. */
  placingToken?: string | null;
  onPlaceToken?(id: string, position: Point): void;
}

interface Props {
  board: BoardDimensions;
  tokens: Token[];
  /** The shapes of the icons the tokens name in `actions`, each drawn in a 24 by 24 box. */
  icons?: ReadonlyMap<string, Path2D>;
  /** Says the scale of the map over the zoom buttons. */
  scaleLabel?: string;
  scenery: Scenery[];
  /** Reach of the selected token at each pace, in feet: one labeled circle each. */
  ranges?: BoardRange[];
  /** Movements of the round (workspace spec 106). */
  paths?: BoardPath[];
  editor?: EditorInteractions;
  selectedId: string | null;
  destination?: Point;
  movementRange?: number;
  pickingDestination?: boolean;
  /**
   * Resolved movements to place: a circle of their distance around each token, which is dragged to where it ends. The
   * centre of the token never leaves the circle.
   */
  moves?: PendingMove[];
  /** The token was dropped; while the promise is pending it stays where it was dropped. */
  onMoveDrop?(tokenId: string, to: Point): Promise<void>;
  /** A token was clicked, or null: the click was on anything else. */
  onSelect(id: string | null): void;
  onDestination?(point: Point): void;
}

/** Up to two initials, from the words of the name that start with a letter or a digit: "Eriol (archer)" is "E". */
export function tokenInitials(name: string) {
  const words = name.split(/\s+/).filter((word) => /^[\p{L}\p{N}]/u.test(word));
  return (words.length ? words : [name.trim() || '?'])
    .slice(0, 2)
    .map((word) => [...word][0])
    .join('')
    .toUpperCase();
}

const markInk = '#10151a';

/** One action icon, dark on a disc of the color of its state, centred on the origin. */
function drawActionIcon(ctx: CanvasRenderingContext2D, shape: Path2D | undefined, color: string) {
  ctx.beginPath();
  ctx.arc(0, 0, actionDiscRadius, 0, Math.PI * 2);
  ctx.fillStyle = color;
  ctx.fill();
  ctx.strokeStyle = markInk;
  ctx.lineWidth = 1.5;
  ctx.stroke();
  // Until its icon is loaded the disc keeps its place and its color.
  if (!shape) return;
  ctx.save();
  const size = actionIconSize / 24;
  ctx.scale(size, size);
  ctx.translate(-12, -12);
  ctx.fillStyle = markInk;
  ctx.fill(shape);
  ctx.restore();
}

const effectShapes = new Map<string, Path2D>();
function effectShape(shape: string): Path2D {
  let path = effectShapes.get(shape);
  if (!path) effectShapes.set(shape, (path = new Path2D(shape)));
  return path;
}

/**
 * The effect of a token on its edge: a shape on a dark disc, unlike the actions, which are dark on a disc of color. A
 * pale dot on it says there are more effects. Small on screen it is a dot of its color.
 */
function drawTokenEffect(ctx: CanvasRenderingContext2D, token: Token, scale: number, muted = false) {
  if (!token.effect || scale < 0.45) return;
  const { shape, color, more } = token.effect;
  const { x, y } = effectPosition(token.facing);
  ctx.save();
  ctx.translate(token.position.x * pixelsPerFoot + x, token.position.y * pixelsPerFoot + y);
  if (muted) ctx.globalAlpha = mutedEffectAlpha;
  const small = scale < actionIconsScale;
  ctx.beginPath();
  ctx.arc(0, 0, small ? 6 : effectDiscRadius, 0, Math.PI * 2);
  ctx.fillStyle = small ? color : markInk;
  ctx.fill();
  ctx.strokeStyle = small ? markInk : color;
  ctx.lineWidth = small ? 2 : 1.6;
  ctx.stroke();
  if (!small) {
    ctx.fillStyle = color;
    ctx.fill(effectShape(shape), 'evenodd');
    if (more) {
      ctx.beginPath();
      ctx.arc(-7, -5, 3.2, 0, Math.PI * 2);
      ctx.fillStyle = '#f2ead8';
      ctx.fill();
      ctx.strokeStyle = markInk;
      ctx.lineWidth = 1;
      ctx.stroke();
    }
  }
  ctx.restore();
}

/** The edge of a movement area, with a dark outline so that it is seen over any token. */
function strokeArea(ctx: CanvasRenderingContext2D, scale: number, color = accent) {
  ctx.lineWidth = 4 / scale;
  ctx.strokeStyle = '#101410';
  ctx.stroke();
  ctx.lineWidth = 2 / scale;
  ctx.strokeStyle = color;
  ctx.stroke();
}

function drawToken(
  ctx: CanvasRenderingContext2D,
  token: Token,
  image: HTMLImageElement | undefined,
  selected: boolean,
  board: BoardDimensions,
  scale = 1,
  icons?: ReadonlyMap<string, Path2D>,
  muted = false
) {
  const mapWidth = board.width * pixelsPerFoot;
  const mapHeight = board.height * pixelsPerFoot;
  const x = token.position.x * pixelsPerFoot;
  const y = token.position.y * pixelsPerFoot;
  ctx.save();
  if (token.down) ctx.globalAlpha = 0.45;
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 2, tokenRadius + 5, 0, Math.PI * 2);
  ctx.fillStyle = '#101510bb';
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, tokenRadius, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();
  ctx.fillStyle = token.color ?? '#4c4a3b';
  ctx.fillRect(-tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
  if (image?.complete && image.naturalWidth > 0) {
    const side = Math.min(image.naturalWidth, image.naturalHeight);
    ctx.drawImage(
      image,
      (image.naturalWidth - side) / 2,
      (image.naturalHeight - side) / 2,
      side,
      side,
      -tokenRadius,
      -tokenRadius,
      tokenRadius * 2,
      tokenRadius * 2
    );
  } else {
    ctx.fillStyle = '#f2ead8';
    ctx.font = 'bold 15px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tokenInitials(token.name), 0, 0);
  }
  if (muted) {
    // Another token is selected: this one goes gray and darker. Blended, since Safari has no `ctx.filter`.
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'saturation';
    ctx.fillStyle = '#808080';
    ctx.fillRect(-tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#262926a6';
    ctx.fillRect(-tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
  }
  ctx.restore();
  // An image, or the gray of a muted token, hides the color of the side: the edge of the token carries it.
  const pictured = muted || (!!image?.complete && image.naturalWidth > 0);
  ctx.strokeStyle = selected ? accent : pictured ? (token.color ?? '#c8c4ac') : '#c8c4ac';
  ctx.lineWidth = selected ? 4 : pictured ? 3 : 2;
  const alpha = ctx.globalAlpha;
  const markAlpha = muted ? Math.min(alpha, mutedAlpha) : alpha;
  ctx.globalAlpha = markAlpha;
  ctx.stroke();
  // The rings of the targets and of the turn keep their color.
  ctx.globalAlpha = alpha;
  if (token.targeted) {
    ctx.beginPath();
    ctx.arc(0, 0, tokenRadius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = attackColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  }
  if (token.turn) {
    ctx.beginPath();
    ctx.arc(0, 0, tokenRadius + 6, 0, Math.PI * 2);
    ctx.strokeStyle = turnColor;
    ctx.lineWidth = 3;
    ctx.stroke();
  }

  ctx.globalAlpha = markAlpha;
  if (token.facing !== undefined) {
    // An arrowhead on the edge of the token, pointing where its actor faces.
    ctx.save();
    ctx.rotate((token.facing * Math.PI) / 180);
    ctx.beginPath();
    for (const { x: cornerX, y: cornerY } of facingArrow) ctx.lineTo(cornerX, cornerY);
    ctx.closePath();
    ctx.fillStyle = selected ? accent : '#f2ead8';
    ctx.fill();
    ctx.strokeStyle = '#10151a';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.restore();
  }

  // The marks of the phase; too small on screen they would only be noise.
  if (scale >= 0.45) {
    if (token.health) {
      const width = tokenRadius * 2;
      // Close to the token; further out when its ring or the arrowhead of its facing is there.
      const ringed = token.targeted || token.turn;
      const place = turnedFromUp(token.facing) < 40 ? 'arrow' : ringed ? 'ring' : 'near';
      const top = -(tokenRadius + healthBarOffset[place]);
      ctx.beginPath();
      ctx.roundRect(-width / 2 - 1, top - 1, width + 2, 7, 3);
      ctx.fillStyle = '#10151a';
      ctx.fill();
      if (token.health.ratio > 0) {
        ctx.beginPath();
        ctx.roundRect(-width / 2, top, Math.max(2, width * token.health.ratio), 5, 2);
        ctx.fillStyle = healthColors[token.health.level];
        ctx.fill();
      }
    }
    if (token.actions) {
      const { icons: marks, more = 0, alert, summary } = token.actions;
      // A row to the right of the token, against its edge; further out only as the arrowhead of its facing needs.
      ctx.save();
      ctx.translate(actionIconX(token.facing), 0);
      if (marks.length === 0) {
        if (alert) drawActionIcon(ctx, icons?.get(alert.icon), alert.color);
      } else if (scale < actionIconsScale) {
        ctx.beginPath();
        ctx.arc(0, 0, 6, 0, Math.PI * 2);
        ctx.fillStyle = summary ?? marks[0].color;
        ctx.fill();
        ctx.strokeStyle = '#10151a';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else {
        for (const mark of marks) {
          drawActionIcon(ctx, icons?.get(mark.icon), mark.color);
          ctx.translate(actionIconStep, 0);
        }
        if (more > 0) {
          ctx.beginPath();
          ctx.arc(0, 0, actionDiscRadius, 0, Math.PI * 2);
          ctx.fillStyle = '#ece9da';
          ctx.fill();
          ctx.strokeStyle = markInk;
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.font = 'bold 10px system-ui';
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillStyle = markInk;
          ctx.fillText(`+${more}`, 0, 0.5);
        }
      }
      ctx.restore();
    }
  }

  if (!token.hideName) {
    ctx.font = selected ? 'bold 12px system-ui' : '600 11px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const label = token.name;
    const labelWidth = ctx.measureText(label).width + 10;
    const labelX = Math.min(Math.max(0, labelWidth / 2 - x), mapWidth - x - labelWidth / 2);
    // Against the token, under it; near the bottom edge over it, above the health bar when there is one.
    const labelY = y + 42 > mapHeight ? (token.health ? -48 : -30) : 30;
    ctx.beginPath();
    ctx.roundRect(labelX - labelWidth / 2, labelY - 8, labelWidth, 16, 4);
    ctx.fillStyle = '#161c17ed';
    ctx.fill();
    ctx.fillStyle = selected ? accent : '#ece9da';
    ctx.fillText(label, labelX, labelY + 0.5);
  }
  ctx.restore();
}

export function GameBoard({
  board,
  tokens,
  icons,
  scaleLabel,
  scenery,
  paths,
  ranges,
  editor,
  selectedId,
  destination,
  movementRange,
  pickingDestination = false,
  onSelect,
  onDestination,
  moves,
  onMoveDrop,
}: Props) {
  const t = useBoardText();
  const mapWidth = board.width * pixelsPerFoot;
  const mapHeight = board.height * pixelsPerFoot;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const [view, setView] = useState<BoardView | null>(null);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<PointerGesture | null>(null);
  // Where the token of a resolved movement is while it is dragged, and until the board answers the drop.
  const [moveDrag, setMoveDrag] = useState<{ tokenId: string; origin: Point; position: Point } | null>(null);
  const [startingPositions] = useState(() => tokens.map(({ position }) => position));
  const selected = tokens.find(({ id }) => id === selectedId);
  const selectedSceneryId = editor?.selection?.type === 'scenery' ? editor.selection.id : undefined;
  const imageKey = tokens
    .map(({ imageUrl, imageFallbackUrl }) => `${imageUrl ?? ''}>${imageFallbackUrl ?? ''}`)
    .join('|');

  useEffect(() => {
    const canvas = canvasRef.current!;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      const viewport = { width, height };
      setView((current) => ({
        viewport,
        camera: current
          ? boundCamera(current.camera, viewport, board)
          : initialCamera(startingPositions, viewport, board),
        pixelRatio: window.devicePixelRatio || 1,
      }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [startingPositions, board]);

  useEffect(() => {
    const loading = new Map<string, HTMLImageElement>();
    for (const { imageUrl: url, imageFallbackUrl: fallback } of tokens) {
      if (!url || loading.has(url)) continue;
      const image = new Image();
      image.onload = () => setImages(new Map(loading));
      image.onerror = () => {
        image.onerror = null;
        if (fallback && fallback !== url) image.src = fallback;
      };
      loading.set(url, image);
      image.src = url;
    }
    setImages(new Map());
    return () => {
      for (const image of loading.values()) {
        image.onload = null;
        image.onerror = null;
      }
    };
    // Only the set of images matters: a token that moves keeps its image.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [imageKey]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || !view) return;
    const { camera, viewport } = view;
    const ratioX = canvas.width / viewport.width;
    const ratioY = canvas.height / viewport.height;
    const topLeft = boardPointAt({ x: 0, y: 0 }, camera, viewport);
    const bottomRight = boardPointAt({ x: viewport.width, y: viewport.height }, camera, viewport);
    const scale = camera.scale / pixelsPerFoot;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(
      scale * ratioX,
      0,
      0,
      scale * ratioY,
      -topLeft.x * camera.scale * ratioX,
      -topLeft.y * camera.scale * ratioY
    );
    drawTerrain(ctx, topLeft, bottomRight, board);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, mapWidth, mapHeight);
    ctx.clip();
    for (const item of scenery) drawScenery(ctx, item, item.id === selectedSceneryId, scale);
    const shown = (token: Token) =>
      moveDrag && !editor && token.id === moveDrag.tokenId ? { ...token, position: moveDrag.position } : token;
    // The zone each actor threatens, under the paths and the tokens: only the one of the selected token when there is
    // one, where it is being dragged.
    const zones = (selected ? [shown(selected)] : tokens).filter((token) => token.engagement);
    if (zones.length > 0) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, mapWidth, mapHeight);
      ctx.clip();
      for (const token of zones) {
        if (!token.engagement) continue;
        const centerX = token.position.x * pixelsPerFoot;
        const centerY = token.position.y * pixelsPerFoot;
        const reach = tokenRadius + token.engagement * pixelsPerFoot;
        if (token.facing !== undefined) {
          // Front, flanks and rear of the actor (half the circle, 60 degrees each flank and 60 the rear).
          const front = (token.facing * Math.PI) / 180;
          const zone = token.color ?? '#c8c4ac';
          const arc = (from: number, to: number, alpha: number) => {
            ctx.beginPath();
            ctx.moveTo(centerX, centerY);
            ctx.arc(centerX, centerY, reach, front + from, front + to);
            ctx.closePath();
            ctx.globalAlpha = alpha;
            ctx.fillStyle = zone;
            ctx.fill();
          };
          const sixth = Math.PI / 3;
          arc(-Math.PI / 2, Math.PI / 2, engagementAlpha.front);
          arc(Math.PI / 2, Math.PI / 2 + sixth, engagementAlpha.flank);
          arc(-Math.PI / 2 - sixth, -Math.PI / 2, engagementAlpha.flank);
          arc(Math.PI / 2 + sixth, Math.PI / 2 + 2 * sixth, engagementAlpha.rear);
          ctx.globalAlpha = 0.22;
          ctx.strokeStyle = token.color ?? '#c8c4ac';
          ctx.lineWidth = 1 / scale;
          ctx.beginPath();
          for (const edge of [Math.PI / 2, Math.PI / 2 + sixth, -Math.PI / 2, -Math.PI / 2 - sixth]) {
            ctx.moveTo(centerX + Math.cos(front + edge) * tokenRadius, centerY + Math.sin(front + edge) * tokenRadius);
            ctx.lineTo(centerX + Math.cos(front + edge) * reach, centerY + Math.sin(front + edge) * reach);
          }
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(centerX, centerY, reach, 0, Math.PI * 2);
        } else {
          ctx.beginPath();
          ctx.arc(centerX, centerY, reach, 0, Math.PI * 2);
          ctx.globalAlpha = engagementAlpha.front;
          ctx.fillStyle = token.color ?? '#c8c4ac';
          ctx.fill();
        }
        ctx.globalAlpha = 0.32;
        ctx.strokeStyle = token.color ?? '#c8c4ac';
        ctx.lineWidth = 1 / scale;
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.restore();

    if (paths?.length) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, mapWidth, mapHeight);
      ctx.clip();
      for (const path of paths) drawPath(ctx, path, scale);
      ctx.restore();
    }

    if (selected && ranges?.length) {
      const sourceX = selected.position.x * pixelsPerFoot;
      const sourceY = selected.position.y * pixelsPerFoot;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, mapWidth, mapHeight);
      ctx.clip();
      ctx.lineWidth = 1.5 / scale;
      ctx.font = `600 ${12 / scale}px system-ui`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      const placed = { pace: 0, weapon: 0 };
      // A shot goes to the front of its actor: with a facing, the bands of a weapon cover that half only.
      const front = selected.facing === undefined ? undefined : (selected.facing * Math.PI) / 180;
      let farthest = 0;
      ranges.forEach(({ radius, label, color: own, weapon }, index) => {
        // From the edge of the token, as every distance on the board: the circle is where its front gets.
        const pixels = tokenRadius + radius * pixelsPerFoot;
        const color = own ?? rangeColors[index % rangeColors.length];
        const place = weapon ? placed.weapon++ : placed.pace++;
        ctx.globalAlpha = 0.85;
        ctx.strokeStyle = color;
        ctx.setLineDash(weapon ? [] : [6 / scale, 5 / scale]);
        ctx.beginPath();
        if (weapon && front !== undefined) {
          ctx.arc(sourceX, sourceY, pixels, front - Math.PI / 2, front + Math.PI / 2);
          farthest = Math.max(farthest, pixels);
        } else {
          ctx.arc(sourceX, sourceY, pixels, 0, Math.PI * 2);
        }
        ctx.stroke();
        ctx.setLineDash([]);
        // A circle too small on screen keeps no label: it would cover the token. Zooming in shows it.
        if (pixels * scale < 34) return;
        // The labels go round the circles so the ones of close paces do not pile up.
        const sector = weapon && front !== undefined;
        let angle = sector
          ? front + (place % 2 === 0 ? 1 : -1) * Math.ceil(place / 2) * 0.3
          : (weapon ? Math.PI / 2 : -Math.PI / 2) + place * 0.8;
        if (weapon) {
          // The circle of a weapon is often larger than the view: its label goes to the nearest point of it in sight.
          const margin = 44 / scale;
          const inSight = (candidate: number) => {
            const pointX = sourceX + Math.cos(candidate) * pixels;
            const pointY = sourceY + Math.sin(candidate) * pixels;
            return (
              pointX >= Math.max(0, topLeft.x * pixelsPerFoot) + margin &&
              pointX <= Math.min(mapWidth, bottomRight.x * pixelsPerFoot) - margin &&
              pointY >= Math.max(0, topLeft.y * pixelsPerFoot) + margin &&
              pointY <= Math.min(mapHeight, bottomRight.y * pixelsPerFoot) - margin
            );
          };
          const step = Math.PI / 18;
          const turns = Array.from({ length: 36 }, (_, turn) => (turn % 2 === 0 ? 1 : -1) * Math.ceil(turn / 2) * step);
          const inArc = (candidate: number) =>
            front === undefined ||
            Math.abs(Math.atan2(Math.sin(candidate - front), Math.cos(candidate - front))) <= 1.4;
          const visible = turns.map((turn) => angle + turn).find((candidate) => inArc(candidate) && inSight(candidate));
          if (visible === undefined) return;
          angle = visible;
        }
        const labelX = sourceX + Math.cos(angle) * pixels;
        const labelY = sourceY + Math.sin(angle) * pixels;
        const width = ctx.measureText(label).width + 10 / scale;
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#161c17ee';
        ctx.beginPath();
        ctx.roundRect(labelX - width / 2, labelY - 9 / scale, width, 18 / scale, 4 / scale);
        ctx.fill();
        ctx.fillStyle = color;
        ctx.fillText(label, labelX, labelY);
      });
      if (front !== undefined && farthest > 0) {
        // The two sides of the half the weapon covers, out to its last band.
        ctx.globalAlpha = 0.5;
        ctx.strokeStyle = '#e6e2c8';
        ctx.lineWidth = 1 / scale;
        ctx.beginPath();
        for (const side of [front - Math.PI / 2, front + Math.PI / 2]) {
          ctx.moveTo(sourceX + Math.cos(side) * tokenRadius, sourceY + Math.sin(side) * tokenRadius);
          ctx.lineTo(sourceX + Math.cos(side) * farthest, sourceY + Math.sin(side) * farthest);
        }
        ctx.stroke();
      }
      ctx.restore();
    }

    for (const token of tokens) {
      if (token !== selected)
        drawToken(
          ctx,
          shown(token),
          token.imageUrl ? images.get(token.imageUrl) : undefined,
          false,
          board,
          scale,
          icons,
          !!selected && !editor
        );
    }
    // Over every token, so that in a melee a neighbour does not hide them.
    for (const token of tokens) {
      if (token !== selected) drawTokenEffect(ctx, shown(token), scale, !!selected && !editor);
    }
    if (selected) {
      drawToken(
        ctx,
        shown(selected),
        selected.imageUrl ? images.get(selected.imageUrl) : undefined,
        true,
        board,
        scale,
        icons
      );
      drawTokenEffect(ctx, shown(selected), scale);
    }

    // The areas of a movement go over the tokens: a short one would be hidden under its own.
    if (selected && movementRange !== undefined) {
      const sourceX = selected.position.x * pixelsPerFoot;
      const sourceY = selected.position.y * pixelsPerFoot;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, mapWidth, mapHeight);
      ctx.clip();

      ctx.strokeStyle = accent;
      ctx.fillStyle = '#e9bd7322';
      ctx.lineWidth = 2 / scale;
      ctx.beginPath();
      ctx.arc(sourceX, sourceY, tokenRadius + movementRange * pixelsPerFoot, 0, Math.PI * 2);
      ctx.fill();
      strokeArea(ctx, scale);

      if (destination) {
        const endpoint = reachableDestination(selected.position, destination, movementRange);
        const endX = endpoint.x * pixelsPerFoot;
        const endY = endpoint.y * pixelsPerFoot;
        ctx.setLineDash([8 / scale, 6 / scale]);
        ctx.beginPath();
        ctx.moveTo(sourceX, sourceY);
        ctx.lineTo(endX, endY);
        ctx.stroke();
        ctx.setLineDash([]);
        ctx.fillStyle = '#e9bd7340';
        ctx.beginPath();
        ctx.arc(endX, endY, 7 / scale, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }

      ctx.restore();
    }

    // Resolved movements waiting to be placed: how far each token may be taken.
    if (!editor && moves?.length) {
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, mapWidth, mapHeight);
      ctx.clip();
      for (const move of moves) {
        const token = tokens.find(({ id }) => id === move.tokenId);
        if (!token) continue;
        const origin = moveDrag?.tokenId === move.tokenId ? moveDrag.origin : token.position;
        const centerX = origin.x * pixelsPerFoot;
        const centerY = origin.y * pixelsPerFoot;
        ctx.strokeStyle = accent;
        ctx.fillStyle = '#e9bd7322';
        ctx.lineWidth = 2 / scale;
        ctx.setLineDash(move.draggable ? [] : [6 / scale, 5 / scale]);
        ctx.beginPath();
        ctx.arc(centerX, centerY, move.distance * pixelsPerFoot, 0, Math.PI * 2);
        ctx.fill();
        strokeArea(ctx, scale);
        ctx.setLineDash([]);
        if (moveDrag?.tokenId === move.tokenId) {
          const endX = moveDrag.position.x * pixelsPerFoot;
          const endY = moveDrag.position.y * pixelsPerFoot;
          if (token.engagement) {
            // Where its melee attacks would reach from there, to stop within reach of an enemy or out of it.
            ctx.beginPath();
            ctx.arc(endX, endY, tokenRadius + token.engagement * pixelsPerFoot, 0, Math.PI * 2);
            strokeArea(ctx, scale, attackColor);
            ctx.strokeStyle = accent;
          }
          ctx.setLineDash([8 / scale, 6 / scale]);
          ctx.beginPath();
          ctx.moveTo(centerX, centerY);
          ctx.lineTo(endX, endY);
          ctx.stroke();
          ctx.setLineDash([]);
          // Where it started, and how far it has gone.
          ctx.beginPath();
          ctx.arc(centerX, centerY, 5 / scale, 0, Math.PI * 2);
          ctx.fillStyle = accent;
          ctx.fill();
          const covered = Math.round(distanceBetween(origin, moveDrag.position) * 10) / 10;
          ctx.font = `600 ${13 / scale}px sans-serif`;
          ctx.textAlign = 'center';
          ctx.lineWidth = 3 / scale;
          ctx.strokeStyle = '#101410';
          const labelY = endY - tokenRadius - 10 / scale;
          ctx.strokeText(`${covered}′ / ${Math.round(move.distance * 10) / 10}′`, endX, labelY);
          ctx.fillStyle = '#f5e3bd';
          ctx.fillText(`${covered}′ / ${Math.round(move.distance * 10) / 10}′`, endX, labelY);
        }
      }
      ctx.restore();
    }
  }, [
    icons,
    moves,
    moveDrag,
    editor,
    view,
    tokens,
    scenery,
    paths,
    ranges,
    selected,
    selectedSceneryId,
    destination,
    movementRange,
    images,
    board,
    mapWidth,
    mapHeight,
  ]);

  function pointFromClient(client: Point, canvas: HTMLCanvasElement, current: BoardView, requireInside = false) {
    const rect = canvas.getBoundingClientRect();
    const screen = { x: client.x - rect.left, y: client.y - rect.top };
    if (requireInside && (screen.x < 0 || screen.y < 0 || screen.x > rect.width || screen.y > rect.height)) return;
    return boardPointAt(screen, current.camera, current.viewport);
  }

  function tokenAt(point: Point) {
    const hits = (token: Token) => distanceBetween(token.position, point) <= (tokenRadius + 4) / pixelsPerFoot;
    return selected && hits(selected) ? selected : tokens.slice().reverse().find(hits);
  }

  function entityAt(point: Point) {
    const token = tokenAt(point);
    if (token) return { selection: { type: 'character', id: token.id } as const, position: token.position };
    const item = scenery
      .slice()
      .reverse()
      .find((entry) => hitsScenery(entry, point));
    if (item) return { selection: { type: 'scenery', id: item.id } as const, position: item.position };
  }

  function startPointer(event: PointerEvent<HTMLCanvasElement>) {
    if (!view || event.button !== 0 || gesture.current) return;
    const last = { x: event.clientX, y: event.clientY };
    const point = pointFromClient(last, event.currentTarget, view, true);
    const placingAny = editor?.placing || editor?.placingToken;
    const hit = editor && !placingAny && point && isOnBoard(point, board) ? entityAt(point) : undefined;
    const target =
      hit && point
        ? {
            selection: hit.selection,
            offset: { x: hit.position.x - point.x, y: hit.position.y - point.y },
          }
        : undefined;
    // Outside the editor, the token of a resolved movement is taken to where the movement ends.
    const movable =
      !editor && !pickingDestination && !moveDrag && point && isOnBoard(point, board) ? tokenAt(point) : undefined;
    const pending = movable && moves?.find((each) => each.draggable && each.tokenId === movable.id);
    const move =
      movable && pending
        ? {
            tokenId: movable.id,
            origin: movable.position,
            distance: pending.distance,
            offset: { x: movable.position.x - point!.x, y: movable.position.y - point!.y },
          }
        : undefined;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, last, dragging: false, target, move };
  }

  function trackPointer(event: PointerEvent<HTMLCanvasElement>) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const client = { x: event.clientX, y: event.clientY };
    const delta = { x: client.x - current.last.x, y: client.y - current.last.y };
    if (delta.x === 0 && delta.y === 0) return;
    if (!current.dragging && Math.hypot(delta.x, delta.y) < dragThreshold) return;
    if (!current.dragging) {
      setDragging(true);
      if (current.target) editor?.onSelect(current.target.selection);
    }
    current.dragging = true;
    current.last = client;

    if (current.move) {
      const point = view && pointFromClient(client, event.currentTarget, view);
      if (!point) return;
      const { tokenId, origin, distance, offset } = current.move;
      if (selectedId !== tokenId) onSelect(tokenId);
      setMoveDrag({
        tokenId,
        origin,
        position: movementDrop(origin, { x: point.x + offset.x, y: point.y + offset.y }, distance, board),
      });
      return;
    }

    if (current.target) {
      if (!editor || !view) return;
      const point = pointFromClient(client, event.currentTarget, view);
      if (point)
        editor.onMove(
          current.target.selection,
          clampToBoard(
            {
              x: point.x + current.target.offset.x,
              y: point.y + current.target.offset.y,
            },
            board
          )
        );
      return;
    }

    setView(
      (previous) =>
        previous && {
          ...previous,
          camera: panCamera(previous.camera, previous.viewport, board, delta),
        }
    );
  }

  function clearPointer(event: PointerEvent<HTMLCanvasElement>) {
    if (gesture.current?.id !== event.pointerId) return;
    gesture.current = null;
    setDragging(false);
  }

  function endPointer(event: PointerEvent<HTMLCanvasElement>) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    trackPointer(event);
    clearPointer(event);
    if (current.dragging && current.move) {
      const tokenId = current.move.tokenId;
      // Read through the setter: the last move of the pointer has just set it.
      setMoveDrag((drag) => {
        if (drag?.tokenId !== tokenId) return drag;
        const drop = onMoveDrop?.(tokenId, drag.position) ?? Promise.resolve();
        void drop.catch(() => undefined).finally(() => setMoveDrag((latest) => (latest === drag ? null : latest)));
        return drag;
      });
      return;
    }
    if (!view || current.dragging) return;

    const point = pointFromClient({ x: event.clientX, y: event.clientY }, event.currentTarget, view, true);
    if (!point) return;
    if (!isOnBoard(point, board)) {
      // A click outside the map, like one on empty ground, lets go of the selected token.
      if (!editor && !pickingDestination) onSelect(null);
      return;
    }
    if (editor) {
      if (editor.placingToken) editor.onPlaceToken?.(editor.placingToken, point);
      else if (editor.placing) editor.onPlace(editor.placing, point);
      else editor.onSelect(entityAt(point)?.selection ?? null);
      return;
    }
    if (pickingDestination) {
      onDestination?.({ x: Math.round(point.x * 10) / 10, y: Math.round(point.y * 10) / 10 });
      return;
    }
    // A click on anything but a token deselects.
    onSelect(tokenAt(point)?.id ?? null);
  }

  function allowSceneryDrop(event: DragEvent<HTMLCanvasElement>) {
    if (!editor || !event.dataTransfer.types.includes(sceneryDragType)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = 'copy';
  }

  function dropScenery(event: DragEvent<HTMLCanvasElement>) {
    if (!editor || !view || !event.dataTransfer.types.includes(sceneryDragType)) return;
    event.preventDefault();
    const kind = event.dataTransfer.getData(sceneryDragType);
    const point = pointFromClient({ x: event.clientX, y: event.clientY }, event.currentTarget, view, true);
    if (isSceneryKind(kind) && point && isOnBoard(point, board)) editor.onPlace(kind, point);
  }

  function handleKey(event: KeyboardEvent<HTMLCanvasElement>) {
    if (editor && event.key === 'Escape') {
      editor.onSelect(null);
      return;
    }
    if (editor?.placing && view && event.key === 'Enter') {
      event.preventDefault();
      editor.onPlace(editor.placing, view.camera.center);
      return;
    }
    const offsets: Record<string, Point> = {
      ArrowLeft: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 },
    };
    const offset = offsets[event.key];
    if (!offset) return;
    if (editor) {
      if (!editor.selection) return;
      const position =
        editor.selection.type === 'character'
          ? selected?.position
          : scenery.find(({ id }) => id === editor.selection?.id)?.position;
      if (!position) return;
      event.preventDefault();
      editor.onMove(
        editor.selection,
        clampToBoard(
          {
            x: position.x + offset.x,
            y: position.y + offset.y,
          },
          board
        )
      );
      return;
    }
    if (!pickingDestination || !selected) return;
    event.preventDefault();
    const point = destination ?? selected.position;
    onDestination?.(clampToBoard({ x: point.x + offset.x, y: point.y + offset.y }, board));
  }

  // The wheel zooms on the point under the pointer. React listens to it as passive, and the page would scroll too.
  const boardRef = useRef(board);
  boardRef.current = board;
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      const bounds = canvas.getBoundingClientRect();
      const pointer = { x: event.clientX - bounds.left, y: event.clientY - bounds.top };
      // Lines (a wheel in Firefox) and pages count as pixels.
      const delta = event.deltaY * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? bounds.height : 1);
      setView(
        (current) =>
          current && {
            ...current,
            camera: wheelCamera(current.camera, current.viewport, boardRef.current, delta, pointer),
          }
      );
    };
    canvas.addEventListener('wheel', onWheel, { passive: false });
    return () => canvas.removeEventListener('wheel', onWheel);
  }, []);

  function changeZoom(direction: 1 | -1) {
    setView(
      (current) =>
        current && {
          ...current,
          camera: zoomCamera(current.camera, current.viewport, board, direction),
        }
    );
  }

  const limits = view && zoomLimits(view.viewport, board);

  return (
    <Box sx={{ position: 'relative', flex: 1, minHeight: 0, minWidth: 0, bgcolor: '#171f1a' }}>
      <Box
        component="canvas"
        ref={canvasRef}
        width={view ? Math.round(view.viewport.width * view.pixelRatio) : 0}
        height={view ? Math.round(view.viewport.height * view.pixelRatio) : 0}
        tabIndex={0}
        aria-label={editor ? t('board-canvas-editor-label') : t('board-canvas-label')}
        onPointerDown={startPointer}
        onPointerMove={(event) => {
          trackPointer(event);
          // What the token under a resting pointer says: the native tooltip of the canvas.
          if (gesture.current || !view) return;
          const point = pointFromClient({ x: event.clientX, y: event.clientY }, event.currentTarget, view);
          const tip = (point && tokenAt(point)?.tip) || '';
          if (event.currentTarget.title !== tip) event.currentTarget.title = tip;
        }}
        onPointerUp={endPointer}
        onPointerCancel={clearPointer}
        onLostPointerCapture={clearPointer}
        onDragOver={allowSceneryDrop}
        onDrop={dropScenery}
        onKeyDown={handleKey}
        sx={{
          position: 'absolute',
          inset: 0,
          width: '100%',
          height: '100%',
          display: 'block',
          touchAction: 'none',
          cursor: dragging
            ? 'grabbing'
            : pickingDestination || editor?.placing || editor?.placingToken
              ? 'crosshair'
              : 'grab',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
        }}
      />
      {scaleLabel && (
        <Typography
          variant="caption"
          color="text.secondary"
          sx={{
            position: 'absolute',
            right: 12,
            // Over the two zoom buttons.
            bottom: 12 + 88 + 6,
            px: 0.75,
            py: 0.25,
            borderRadius: 1,
            bgcolor: 'background.paper',
            border: 1,
            borderColor: 'divider',
            pointerEvents: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {scaleLabel}
        </Typography>
      )}
      <ButtonGroup
        orientation="vertical"
        variant="outlined"
        aria-label={t('board-zoom')}
        sx={{ position: 'absolute', right: 12, bottom: 12, bgcolor: 'background.paper', boxShadow: 3 }}
      >
        <Button
          aria-label={t('board-zoom-in')}
          disabled={!view || !limits || view.camera.scale >= limits.max}
          onClick={() => changeZoom(1)}
          sx={{ minWidth: 44, minHeight: 44, fontSize: '1.25rem', lineHeight: 1 }}
        >
          {'+'}
        </Button>
        <Button
          aria-label={t('board-zoom-out')}
          disabled={!view || !limits || view.camera.scale <= limits.min}
          onClick={() => changeZoom(-1)}
          sx={{ minWidth: 44, minHeight: 44, fontSize: '1.25rem', lineHeight: 1 }}
        >
          {'−'}
        </Button>
      </ButtonGroup>
    </Box>
  );
}
