import { describe, expect, it } from 'vitest';
import { boardPointAt, wheelCamera, zoomLimits } from './boardCamera';

const viewport = { width: 1000, height: 800 };
const board = { width: 400, height: 300, grid: 5 };
const camera = { center: { x: 200, y: 150 }, scale: 5 };

describe('wheelCamera', () => {
  it('zooms in when the wheel goes up and out when it goes down', () => {
    const pointer = { x: 500, y: 400 };
    expect(wheelCamera(camera, viewport, board, -100, pointer).scale).toBeGreaterThan(camera.scale);
    expect(wheelCamera(camera, viewport, board, 100, pointer).scale).toBeLessThan(camera.scale);
  });

  it('keeps under the pointer the point of the board that was there', () => {
    const pointer = { x: 700, y: 300 };
    const before = boardPointAt(pointer, camera, viewport);
    const after = boardPointAt(pointer, wheelCamera(camera, viewport, board, -100, pointer), viewport);
    expect(after.x).toBeCloseTo(before.x);
    expect(after.y).toBeCloseTo(before.y);
  });

  it('stays within the zoom limits', () => {
    const { min, max } = zoomLimits(viewport, board);
    const pointer = { x: 10, y: 10 };
    expect(wheelCamera(camera, viewport, board, 100000, pointer).scale).toBeCloseTo(min);
    expect(wheelCamera(camera, viewport, board, -100000, pointer).scale).toBeCloseTo(max);
  });
});
