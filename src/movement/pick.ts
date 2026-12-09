import type { Point } from '../board/geometry';

/**
 * A click on the map the board is waiting for: `range` draws a circle of that many feet around the token. `onPoint`
 * returns false when the click was not what it waits for, and the wait goes on. `onCancel` runs when the user gives up.
 */
export type PickRequest = {
  range?: number;
  hint: string;
  cancelLabel?: string;
  onPoint(point: Point): boolean | void;
  onCancel?(): void;
};
