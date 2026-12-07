import { describe, expect, it } from 'vitest';
import { distanceBetween, facingArc, facingTowards, movementDrop } from './geometry';

const origin = { x: 100, y: 100 };

describe('facingTowards', () => {
  it('measures clockwise from the right, as the board is drawn', () => {
    expect(facingTowards(origin, { x: 150, y: 100 })).toBe(0);
    expect(facingTowards(origin, { x: 100, y: 150 })).toBe(90);
    expect(facingTowards(origin, { x: 50, y: 100 })).toBe(180);
    expect(facingTowards(origin, { x: 100, y: 50 })).toBe(270);
    expect(facingTowards(origin, { x: 150, y: 150 })).toBe(45);
  });
});

describe('facingArc', () => {
  const at = (degrees: number) => ({
    x: origin.x + Math.cos((degrees * Math.PI) / 180) * 10,
    y: origin.y + Math.sin((degrees * Math.PI) / 180) * 10,
  });

  it('gives the front half the circle, each flank 60 degrees and the rear 60', () => {
    expect(facingArc(0, origin, at(0))).toBe('front');
    expect(facingArc(0, origin, at(89))).toBe('front');
    expect(facingArc(0, origin, at(-89))).toBe('front');
    expect(facingArc(0, origin, at(120))).toBe('flank');
    expect(facingArc(0, origin, at(-120))).toBe('flank');
    expect(facingArc(0, origin, at(151))).toBe('rear');
    expect(facingArc(0, origin, at(180))).toBe('rear');
  });

  it('turns with the actor', () => {
    expect(facingArc(350, origin, at(20))).toBe('front');
    expect(facingArc(270, origin, at(90))).toBe('rear');
    expect(facingArc(90, origin, at(215))).toBe('flank');
  });
});

describe('movementDrop', () => {
  const board = { width: 500, height: 350, grid: 5 };

  it('leaves the token where it is dropped inside the circle', () => {
    expect(movementDrop(origin, { x: 112.34, y: 95 }, 20, board)).toEqual({ x: 112.3, y: 95 });
    expect(movementDrop(origin, origin, 20, board)).toEqual(origin);
  });

  it('stops a token dragged further on the circle, towards where it was dragged', () => {
    expect(movementDrop(origin, { x: 300, y: 100 }, 20, board)).toEqual({ x: 120, y: 100 });
    expect(movementDrop(origin, { x: 100, y: 0 }, 12.5, board)).toEqual({ x: 100, y: 87.5 });
    const diagonal = movementDrop(origin, { x: 400, y: 320 }, 33.3, board);
    expect(distanceBetween(origin, diagonal)).toBeLessThanOrEqual(33.3);
    expect(distanceBetween(origin, diagonal)).toBeGreaterThan(33.1);
  });

  it('keeps it on the board and does not move it without distance', () => {
    expect(movementDrop({ x: 495, y: 10 }, { x: 600, y: 10 }, 50, board)).toEqual({ x: 500, y: 10 });
    expect(movementDrop(origin, { x: 300, y: 100 }, 0, board)).toEqual(origin);
  });
});
