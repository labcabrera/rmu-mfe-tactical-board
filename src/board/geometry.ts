export type Point = { x: number; y: number };

/** Size of the board and of its grid, in feet. */
export type BoardDimensions = { width: number; height: number; grid: number };

/** The board the API proposes for a game that has none yet (workspace specs 104 and 106). */
export const defaultDimensions: BoardDimensions = { width: 500, height: 350, grid: 5 };

export function distanceBetween(origin: Point, destination: Point) {
  return Math.hypot(destination.x - origin.x, destination.y - origin.y);
}

/** Where something at `origin` faces when it looks at `target`: degrees clockwise from the positive x axis, 0 to 360. */
export function facingTowards(origin: Point, target: Point): number {
  const degrees = (Math.atan2(target.y - origin.y, target.x - origin.x) * 180) / Math.PI;
  return Math.round((((degrees % 360) + 360) % 360) * 10) / 10;
}

/** The arc of an actor a point falls in: the front takes half the circle, each flank 60 degrees and the rear 60. */
export type FacingArc = 'front' | 'flank' | 'rear';

export function facingArc(facing: number, origin: Point, target: Point): FacingArc {
  const turn = Math.abs(((facingTowards(origin, target) - facing + 540) % 360) - 180);
  return turn <= 90 ? 'front' : turn <= 150 ? 'flank' : 'rear';
}

export function reachableDestination(origin: Point, destination: Point, range: number): Point {
  const distance = distanceBetween(origin, destination);
  if (distance <= range) return destination;

  const portion = range / distance;
  return {
    x: origin.x + (destination.x - origin.x) * portion,
    y: origin.y + (destination.y - origin.y) * portion,
  };
}

/**
 * Where a token dragged to `point` ends when its movement covers `range` feet from `origin`: the point itself inside
 * the circle, or the point of the circle towards it; never off the board. To a tenth of a foot.
 */
export function movementDrop(origin: Point, point: Point, range: number, board: BoardDimensions): Point {
  const reached = clampToBoard(reachableDestination(origin, point, Math.max(0, range)), board);
  // Rounding must not push it over the circle.
  const tenth = (value: number, from: number) => (value >= from ? Math.floor(value * 10) : Math.ceil(value * 10)) / 10;
  return { x: tenth(reached.x, origin.x), y: tenth(reached.y, origin.y) };
}

export function isOnBoard({ x, y }: Point, board: BoardDimensions) {
  return x >= 0 && x <= board.width && y >= 0 && y <= board.height;
}

export function clampToBoard(point: Point, board: BoardDimensions): Point {
  return {
    x: Math.max(0, Math.min(board.width, point.x)),
    y: Math.max(0, Math.min(board.height, point.y)),
  };
}
