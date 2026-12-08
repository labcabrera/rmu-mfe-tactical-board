import type { Point } from './geometry';

/** 2.5' on the board: a token fills a 5' square. */
export const tokenRadius = 19;
export const actionIconSize = 14;
/** Radius of the disc of an action icon. */
export const actionDiscRadius = actionIconSize / 2 + 2;
/** The arrowhead of the facing of a token that faces right, from its center: the tip and the two corners of its base. */
export const facingArrow: readonly [Point, Point, Point] = [
  { x: tokenRadius + 11, y: 0 },
  { x: tokenRadius + 1, y: -6.5 },
  { x: tokenRadius + 1, y: 6.5 },
];

/** From the edge of the token to the center of its first action icon, with no arrowhead in the way. */
const actionOffset = 15;
/** Room between the arrowhead and the icon. */
const arrowGap = 2;

function distanceToSegment(point: Point, from: Point, to: Point): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const along = ((point.x - from.x) * dx + (point.y - from.y) * dy) / (dx * dx + dy * dy);
  const place = Math.min(1, Math.max(0, along));
  return Math.hypot(point.x - from.x - place * dx, point.y - from.y - place * dy);
}

/**
 * How far to the right of the center of a token its first action icon goes: next to the token, and only as much further
 * as the arrowhead of its facing (in degrees) needs at that angle.
 */
export function actionIconX(facing: number | undefined): number {
  const near = tokenRadius + actionOffset;
  if (facing === undefined) return near;
  const angle = (facing * Math.PI) / 180;
  const [tip, left, right] = facingArrow.map(({ x, y }) => ({
    x: x * Math.cos(angle) - y * Math.sin(angle),
    y: x * Math.sin(angle) + y * Math.cos(angle),
  }));
  const room = actionDiscRadius + arrowGap;
  const farthest = facingArrow[0].x + room;
  for (let x = near; x < farthest; x += 0.5) {
    const center = { x, y: 0 };
    if (Math.min(distanceToSegment(center, tip, left), distanceToSegment(center, tip, right)) >= room) return x;
  }
  return farthest;
}
