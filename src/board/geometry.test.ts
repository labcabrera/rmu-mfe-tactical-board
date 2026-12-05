import { describe, expect, it } from 'vitest';
import { facingArc, facingTowards } from './geometry';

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
