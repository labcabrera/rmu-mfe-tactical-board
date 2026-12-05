export type Point = { x: number; y: number };

/** Size of the board and of its grid, in feet. */
export type BoardDimensions = { width: number; height: number; grid: number };

/** The board the API proposes for a game that has none yet (workspace specs 104 and 106). */
export const defaultDimensions: BoardDimensions = { width: 500, height: 350, grid: 5 };

export function distanceBetween(origin: Point, destination: Point) {
  return Math.hypot(destination.x - origin.x, destination.y - origin.y);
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

export function isOnBoard({ x, y }: Point, board: BoardDimensions) {
  return x >= 0 && x <= board.width && y >= 0 && y <= board.height;
}

export function clampToBoard(point: Point, board: BoardDimensions): Point {
  return {
    x: Math.max(0, Math.min(board.width, point.x)),
    y: Math.max(0, Math.min(board.height, point.y)),
  };
}
