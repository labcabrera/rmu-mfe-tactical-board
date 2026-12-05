import { Box, Button, ButtonGroup } from '@mui/material';
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type PointerEvent } from 'react';
import {
  boardPointAt, boundCamera, initialCamera, panCamera, zoomCamera, zoomLimits,
  type Camera, type Viewport,
} from './boardCamera';
import { useBoardText } from '../i18n';
import { drawTerrain, pixelsPerMeter } from './boardDrawing';
import {
  clampToBoard, distanceBetween, isOnBoard, reachableDestination, type BoardDimensions, type Point,
} from './geometry';
import {
  drawScenery, hitsScenery, isSceneryKind, sceneryDragType, type BoardSelection, type Scenery, type SceneryKind,
} from './boardScenery';

/** A token on the board: an actor of the game at a position, in meters. */
export type BoardToken = { id: string; name: string; position: Point; imageUrl?: string; color?: string };
type Token = BoardToken;
const tokenRadius = 24;
const accent = '#f2c981';
const dragThreshold = 6;

type BoardView = { viewport: Viewport; camera: Camera; pixelRatio: number };
type PointerGesture = {
  id: number;
  last: Point;
  dragging: boolean;
  target?: { selection: BoardSelection; offset: Point };
};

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
  scenery: Scenery[];
  editor?: EditorInteractions;
  selectedId: string | null;
  destination?: Point;
  movementRange?: number;
  pickingDestination?: boolean;
  onSelect(id: string): void;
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

function drawToken(
  ctx: CanvasRenderingContext2D,
  token: Token,
  image: HTMLImageElement | undefined,
  selected: boolean,
  board: BoardDimensions
) {
  const mapWidth = board.width * pixelsPerMeter;
  const mapHeight = board.height * pixelsPerMeter;
  const x = token.position.x * pixelsPerMeter;
  const y = token.position.y * pixelsPerMeter;
  ctx.save();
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
    ctx.drawImage(image, (image.naturalWidth - side) / 2, (image.naturalHeight - side) / 2,
      side, side, -tokenRadius, -tokenRadius, tokenRadius * 2, tokenRadius * 2);
  } else {
    ctx.fillStyle = '#f2ead8';
    ctx.font = 'bold 19px system-ui';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tokenInitials(token.name), 0, 0);
  }
  ctx.restore();
  ctx.strokeStyle = selected ? accent : '#c8c4ac';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.stroke();

  ctx.font = selected ? 'bold 16px system-ui' : '600 15px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = token.name;
  const labelWidth = ctx.measureText(label).width + 16;
  const labelX = Math.min(Math.max(0, labelWidth / 2 - x), mapWidth - x - labelWidth / 2);
  const labelY = y + 56 > mapHeight ? -43 : 43;
  ctx.beginPath();
  ctx.roundRect(labelX - labelWidth / 2, labelY - 12, labelWidth, 24, 5);
  ctx.fillStyle = '#161c17ed';
  ctx.fill();
  ctx.fillStyle = selected ? accent : '#ece9da';
  ctx.fillText(label, labelX, labelY);
  ctx.restore();
}

export function GameBoard({
  board, tokens, scenery, editor, selectedId, destination, movementRange, pickingDestination = false, onSelect,
  onDestination,
}: Props) {
  const t = useBoardText();
  const mapWidth = board.width * pixelsPerMeter;
  const mapHeight = board.height * pixelsPerMeter;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const [view, setView] = useState<BoardView | null>(null);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<PointerGesture | null>(null);
  const [startingPositions] = useState(() => tokens.map(({ position }) => position));
  const selected = tokens.find(({ id }) => id === selectedId);
  const selectedSceneryId = editor?.selection?.type === 'scenery' ? editor.selection.id : undefined;
  const imageKey = tokens.map(({ imageUrl }) => imageUrl ?? '').join('|');

  useEffect(() => {
    const canvas = canvasRef.current!;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      const viewport = { width, height };
      setView((current) => ({
        viewport,
        camera: current ? boundCamera(current.camera, viewport, board) : initialCamera(startingPositions, viewport, board),
        pixelRatio: window.devicePixelRatio || 1,
      }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [startingPositions, board]);

  useEffect(() => {
    const loading = new Map<string, HTMLImageElement>();
    for (const { imageUrl: url } of tokens) {
      if (!url || loading.has(url)) continue;
      const image = new Image();
      image.onload = () => setImages(new Map(loading));
      loading.set(url, image);
      image.src = url;
    }
    setImages(new Map());
    return () => { for (const image of loading.values()) image.onload = null; };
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
    const scale = camera.scale / pixelsPerMeter;
    ctx.resetTransform();
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.setTransform(
      scale * ratioX, 0, 0, scale * ratioY,
      -topLeft.x * camera.scale * ratioX, -topLeft.y * camera.scale * ratioY,
    );
    drawTerrain(ctx, topLeft, bottomRight, board);

    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, mapWidth, mapHeight);
    ctx.clip();
    for (const item of scenery) drawScenery(ctx, item, item.id === selectedSceneryId, scale);
    ctx.restore();

    if (selected && movementRange !== undefined) {
      const sourceX = selected.position.x * pixelsPerMeter;
      const sourceY = selected.position.y * pixelsPerMeter;
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, mapWidth, mapHeight);
      ctx.clip();

      ctx.strokeStyle = accent;
      ctx.fillStyle = '#e9bd7322';
      ctx.lineWidth = 2 / scale;
      ctx.beginPath();
      ctx.arc(sourceX, sourceY, movementRange * pixelsPerMeter, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();

      if (destination) {
        const endpoint = reachableDestination(selected.position, destination, movementRange);
        const endX = endpoint.x * pixelsPerMeter;
        const endY = endpoint.y * pixelsPerMeter;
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

    for (const token of tokens) {
      if (token !== selected) drawToken(ctx, token, token.imageUrl ? images.get(token.imageUrl) : undefined, false, board);
    }
    if (selected) drawToken(ctx, selected, selected.imageUrl ? images.get(selected.imageUrl) : undefined, true, board);
  }, [view, tokens, scenery, selected, selectedSceneryId, destination, movementRange, images, board, mapWidth, mapHeight]);

  function pointFromClient(client: Point, canvas: HTMLCanvasElement, current: BoardView, requireInside = false) {
    const rect = canvas.getBoundingClientRect();
    const screen = { x: client.x - rect.left, y: client.y - rect.top };
    if (requireInside && (screen.x < 0 || screen.y < 0 || screen.x > rect.width || screen.y > rect.height)) return;
    return boardPointAt(screen, current.camera, current.viewport);
  }

  function tokenAt(point: Point) {
    const hits = (token: Token) => distanceBetween(token.position, point) <= (tokenRadius + 5) / pixelsPerMeter;
    return selected && hits(selected) ? selected : tokens.slice().reverse().find(hits);
  }

  function entityAt(point: Point) {
    const token = tokenAt(point);
    if (token) return { selection: { type: 'character', id: token.id } as const, position: token.position };
    const item = scenery.slice().reverse().find((entry) => hitsScenery(entry, point));
    if (item) return { selection: { type: 'scenery', id: item.id } as const, position: item.position };
  }

  function startPointer(event: PointerEvent<HTMLCanvasElement>) {
    if (!view || event.button !== 0 || gesture.current) return;
    const last = { x: event.clientX, y: event.clientY };
    const point = pointFromClient(last, event.currentTarget, view, true);
    const placingAny = editor?.placing || editor?.placingToken;
    const hit = editor && !placingAny && point && isOnBoard(point, board) ? entityAt(point) : undefined;
    const target = hit && point ? {
      selection: hit.selection,
      offset: { x: hit.position.x - point.x, y: hit.position.y - point.y },
    } : undefined;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, last, dragging: false, target };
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

    if (current.target) {
      if (!editor || !view) return;
      const point = pointFromClient(client, event.currentTarget, view);
      if (point) editor.onMove(current.target.selection, clampToBoard({
        x: point.x + current.target.offset.x,
        y: point.y + current.target.offset.y,
      }, board));
      return;
    }

    setView((previous) => previous && {
      ...previous,
      camera: panCamera(previous.camera, previous.viewport, board, delta),
    });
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
    if (!view || current.dragging) return;

    const point = pointFromClient({ x: event.clientX, y: event.clientY }, event.currentTarget, view, true);
    if (!point || !isOnBoard(point, board)) return;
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
    const hit = tokenAt(point);
    if (hit) onSelect(hit.id);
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
      ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
    };
    const offset = offsets[event.key];
    if (!offset) return;
    if (editor) {
      if (!editor.selection) return;
      const position = editor.selection.type === 'character'
        ? selected?.position
        : scenery.find(({ id }) => id === editor.selection?.id)?.position;
      if (!position) return;
      event.preventDefault();
      editor.onMove(editor.selection, clampToBoard({
        x: position.x + offset.x,
        y: position.y + offset.y,
      }, board));
      return;
    }
    if (!pickingDestination || !selected) return;
    event.preventDefault();
    const point = destination ?? selected.position;
    onDestination?.(clampToBoard({ x: point.x + offset.x, y: point.y + offset.y }, board));
  }

  function changeZoom(direction: 1 | -1) {
    setView((current) => current && {
      ...current,
      camera: zoomCamera(current.camera, current.viewport, board, direction),
    });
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
        onPointerMove={trackPointer}
        onPointerUp={endPointer}
        onPointerCancel={clearPointer}
        onLostPointerCapture={clearPointer}
        onDragOver={allowSceneryDrop}
        onDrop={dropScenery}
        onKeyDown={handleKey}
        sx={{
          position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none',
          cursor: dragging ? 'grabbing' : pickingDestination || editor?.placing || editor?.placingToken ? 'crosshair' : 'grab',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
        }}
      />
      <ButtonGroup
        orientation="vertical"
        variant="outlined"
        aria-label={t('board-zoom')}
        sx={{ position: 'absolute', right: 12, bottom: 12, bgcolor: 'background.paper', boxShadow: 3 }}
      >
        <Button aria-label={t('board-zoom-in')} disabled={!view || !limits || view.camera.scale >= limits.max}
          onClick={() => changeZoom(1)} sx={{ minWidth: 44, minHeight: 44, fontSize: '1.25rem', lineHeight: 1 }}>{'+'}</Button>
        <Button aria-label={t('board-zoom-out')} disabled={!view || !limits || view.camera.scale <= limits.min}
          onClick={() => changeZoom(-1)} sx={{ minWidth: 44, minHeight: 44, fontSize: '1.25rem', lineHeight: 1 }}>{'−'}</Button>
      </ButtonGroup>
    </Box>
  );
}
