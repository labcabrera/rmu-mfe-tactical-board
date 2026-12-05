import { Box, Button, ButtonGroup } from '@mui/material';
import { useEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import {
  boardPointAt, boundCamera, initialCamera, panCamera, zoomCamera, zoomLimits,
  type Camera, type Viewport,
} from './boardCamera';
import { board, distanceBetween, isOnBoard, type Character, type Participant, type Point } from './game';
import { drawTerrain, mapHeight, mapWidth, pixelsPerMeter } from './boardDrawing';

type Token = Participant & { character: Character };
const tokenRadius = 24;
const accent = '#f2c981';
const dragThreshold = 6;

type BoardView = { viewport: Viewport; camera: Camera; pixelRatio: number };
type PointerGesture = { id: number; last: Point; dragging: boolean };

interface Props {
  tokens: Token[];
  characters: Character[];
  selectedId: string | null;
  destination?: Point;
  pickingDestination: boolean;
  onSelect(id: string): void;
  onDestination(point: Point): void;
}

function drawToken(ctx: CanvasRenderingContext2D, token: Token, image: HTMLImageElement | undefined, selected: boolean) {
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
  ctx.fillStyle = '#4c4a3b';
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
    ctx.fillText(token.character.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join(''), 0, 0);
  }
  ctx.restore();
  ctx.strokeStyle = selected ? accent : '#c8c4ac';
  ctx.lineWidth = selected ? 4 : 2;
  ctx.stroke();

  ctx.font = selected ? 'bold 16px system-ui' : '600 15px system-ui';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const label = token.character.name;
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

export function GameBoard({ tokens, characters, selectedId, destination, pickingDestination, onSelect, onDestination }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [images, setImages] = useState<Map<string, HTMLImageElement>>(() => new Map());
  const [view, setView] = useState<BoardView | null>(null);
  const [dragging, setDragging] = useState(false);
  const gesture = useRef<PointerGesture | null>(null);
  const [startingPositions] = useState(() => tokens.map(({ position }) => position));
  const selected = tokens.find(({ characterId }) => characterId === selectedId);

  useEffect(() => {
    const canvas = canvasRef.current!;
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width <= 0 || height <= 0) return;
      const viewport = { width, height };
      setView((current) => ({
        viewport,
        camera: current ? boundCamera(current.camera, viewport) : initialCamera(startingPositions, viewport),
        pixelRatio: window.devicePixelRatio || 1,
      }));
    });
    observer.observe(canvas);
    return () => observer.disconnect();
  }, [startingPositions]);

  useEffect(() => {
    const loading = new Map<string, HTMLImageElement>();
    for (const { imageUrl: url } of characters) {
      if (!url || loading.has(url)) continue;
      const image = new Image();
      image.onload = () => setImages(new Map(loading));
      loading.set(url, image);
      image.src = url;
    }
    setImages(new Map());
    return () => { for (const image of loading.values()) image.onload = null; };
  }, [characters]);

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
    drawTerrain(ctx, topLeft, bottomRight);

    if (selected && destination) {
      const sourceX = selected.position.x * pixelsPerMeter;
      const sourceY = selected.position.y * pixelsPerMeter;
      const destX = destination.x * pixelsPerMeter;
      const destY = destination.y * pixelsPerMeter;
      ctx.save();
      ctx.strokeStyle = accent;
      ctx.fillStyle = '#e9bd7330';
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(sourceX, sourceY);
      ctx.lineTo(destX, destY);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.beginPath();
      ctx.arc(destX, destY, 12, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }

    for (const token of tokens) {
      if (token !== selected) drawToken(ctx, token, images.get(token.character.imageUrl), false);
    }
    if (selected) drawToken(ctx, selected, images.get(selected.character.imageUrl), true);
  }, [view, tokens, selected, destination, images]);

  function startPointer(event: PointerEvent<HTMLCanvasElement>) {
    if (!view || event.button !== 0 || gesture.current) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    gesture.current = { id: event.pointerId, last: { x: event.clientX, y: event.clientY }, dragging: false };
  }

  function trackPointer(event: PointerEvent<HTMLCanvasElement>) {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const delta = { x: event.clientX - current.last.x, y: event.clientY - current.last.y };
    if (!current.dragging && Math.hypot(delta.x, delta.y) < dragThreshold) return;
    if (!current.dragging) setDragging(true);
    current.dragging = true;
    current.last = { x: event.clientX, y: event.clientY };
    setView((previous) => previous && {
      ...previous,
      camera: panCamera(previous.camera, previous.viewport, delta),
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

    const rect = event.currentTarget.getBoundingClientRect();
    const screen = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    if (screen.x < 0 || screen.y < 0 || screen.x > rect.width || screen.y > rect.height) return;
    const point = boardPointAt(screen, view.camera, view.viewport);
    if (!isOnBoard(point)) return;
    if (pickingDestination) {
      onDestination({ x: Math.round(point.x * 10) / 10, y: Math.round(point.y * 10) / 10 });
      return;
    }
    const hit = [...tokens.filter((token) => token !== selected), ...(selected ? [selected] : [])]
      .reverse()
      .find(({ position }) => distanceBetween(position, point) <= (tokenRadius + 5) / pixelsPerMeter);
    if (hit) onSelect(hit.characterId);
  }

  function handleKey(event: KeyboardEvent<HTMLCanvasElement>) {
    if (!pickingDestination || !selected) return;
    const offsets: Record<string, Point> = {
      ArrowLeft: { x: -1, y: 0 }, ArrowRight: { x: 1, y: 0 },
      ArrowUp: { x: 0, y: -1 }, ArrowDown: { x: 0, y: 1 },
    };
    const offset = offsets[event.key];
    if (!offset) return;
    event.preventDefault();
    const point = destination ?? selected.position;
    onDestination({
      x: Math.max(0, Math.min(board.width, point.x + offset.x)),
      y: Math.max(0, Math.min(board.height, point.y + offset.y)),
    });
  }

  function changeZoom(direction: 1 | -1) {
    setView((current) => current && {
      ...current,
      camera: zoomCamera(current.camera, current.viewport, direction),
    });
  }

  const limits = view && zoomLimits(view.viewport);

  return (
    <Box sx={{ position: 'relative', flex: 1, minHeight: 0, minWidth: 0, bgcolor: '#171f1a' }}>
      <Box
        component="canvas"
        ref={canvasRef}
        width={view ? Math.round(view.viewport.width * view.pixelRatio) : 0}
        height={view ? Math.round(view.viewport.height * view.pixelRatio) : 0}
        tabIndex={0}
        aria-label="Game board. Drag to pan. During destination selection, use arrow keys to move the destination by one meter."
        onPointerDown={startPointer}
        onPointerMove={trackPointer}
        onPointerUp={endPointer}
        onPointerCancel={clearPointer}
        onLostPointerCapture={clearPointer}
        onKeyDown={handleKey}
        sx={{
          position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block', touchAction: 'none',
          cursor: dragging ? 'grabbing' : pickingDestination ? 'crosshair' : 'grab',
          '&:focus-visible': { outline: '2px solid', outlineColor: 'primary.main', outlineOffset: '-2px' },
        }}
      />
      <ButtonGroup
        orientation="vertical"
        variant="outlined"
        aria-label="Map zoom"
        sx={{ position: 'absolute', left: 12, bottom: 12, bgcolor: 'background.paper', boxShadow: 3 }}
      >
        <Button aria-label="Zoom in" disabled={!view || !limits || view.camera.scale >= limits.max}
          onClick={() => changeZoom(1)} sx={{ minWidth: 44, minHeight: 44, fontSize: '1.25rem', lineHeight: 1 }}>+</Button>
        <Button aria-label="Zoom out" disabled={!view || !limits || view.camera.scale <= limits.min}
          onClick={() => changeZoom(-1)} sx={{ minWidth: 44, minHeight: 44, fontSize: '1.25rem', lineHeight: 1 }}>−</Button>
      </ButtonGroup>
    </Box>
  );
}
