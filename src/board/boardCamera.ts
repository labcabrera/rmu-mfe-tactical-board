import type { BoardDimensions, Point } from './geometry';

export type Viewport = { width: number; height: number };
export type Camera = { center: Point; scale: number };

const zoomStep = 1.25;
/** Pixels per foot at the closest zoom: about four times the scale of the drawings. */
const closestScale = 30;

export function zoomLimits({ width, height }: Viewport, board: BoardDimensions) {
  const min = Math.min(width / board.width, height / board.height);
  return { min, max: Math.max(min * zoomStep, closestScale) };
}

function clamp(value: number, min: number, max: number) {
  return Math.min(max, Math.max(min, value));
}

function boundAxis(center: number, visibleHalf: number, mapSize: number) {
  return visibleHalf >= mapSize / 2 ? mapSize / 2 : clamp(center, visibleHalf, mapSize - visibleHalf);
}

export function boundCamera(camera: Camera, viewport: Viewport, board: BoardDimensions): Camera {
  const { min, max } = zoomLimits(viewport, board);
  const scale = clamp(camera.scale, min, max);
  return {
    scale,
    center: {
      x: boundAxis(camera.center.x, viewport.width / (2 * scale), board.width),
      y: boundAxis(camera.center.y, viewport.height / (2 * scale), board.height),
    },
  };
}

export function initialCamera(positions: Point[], viewport: Viewport, board: BoardDimensions): Camera {
  const xs = positions.map(({ x }) => x);
  const ys = positions.map(({ y }) => y);
  const left = xs.length ? Math.min(...xs) : board.width / 2;
  const right = xs.length ? Math.max(...xs) : left;
  const top = ys.length ? Math.min(...ys) : board.height / 2;
  const bottom = ys.length ? Math.max(...ys) : top;
  return boundCamera(
    {
      center: { x: (left + right) / 2, y: (top + bottom) / 2 },
      // Pixels per foot: at most the scale of the drawings, and at least 110' by 80' in view.
      scale: Math.min(
        7.62,
        viewport.width / Math.max(110, right - left + 30),
        viewport.height / Math.max(80, bottom - top + 30)
      ),
    },
    viewport,
    board
  );
}

export function zoomCamera(camera: Camera, viewport: Viewport, board: BoardDimensions, direction: 1 | -1) {
  return boundCamera({ ...camera, scale: camera.scale * zoomStep ** direction }, viewport, board);
}

/**
 * Zoom of the mouse wheel: the point of the board under the pointer stays under it. `delta` is the vertical scroll in
 * pixels; a notch of a wheel is about 100 and a trackpad sends many small ones.
 */
export function wheelCamera(camera: Camera, viewport: Viewport, board: BoardDimensions, delta: number, pointer: Point) {
  const { min, max } = zoomLimits(viewport, board);
  const scale = clamp(camera.scale * zoomStep ** (-delta / 200), min, max);
  const anchor = boardPointAt(pointer, camera, viewport);
  return boundCamera(
    {
      scale,
      center: {
        x: anchor.x - (pointer.x - viewport.width / 2) / scale,
        y: anchor.y - (pointer.y - viewport.height / 2) / scale,
      },
    },
    viewport,
    board
  );
}

export function panCamera(camera: Camera, viewport: Viewport, board: BoardDimensions, delta: Point) {
  return boundCamera(
    {
      ...camera,
      center: {
        x: camera.center.x - delta.x / camera.scale,
        y: camera.center.y - delta.y / camera.scale,
      },
    },
    viewport,
    board
  );
}

export function boardPointAt(point: Point, camera: Camera, viewport: Viewport): Point {
  return {
    x: camera.center.x + (point.x - viewport.width / 2) / camera.scale,
    y: camera.center.y + (point.y - viewport.height / 2) / camera.scale,
  };
}
