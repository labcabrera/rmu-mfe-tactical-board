import { describe, expect, it } from 'vitest';
import { actionIconX } from './tokenMarks';

describe('actionIconX', () => {
  const near = actionIconX(undefined);

  it('stays next to the token when the arrowhead points elsewhere', () => {
    for (const facing of [35, 90, 180, 270, -35]) expect(actionIconX(facing)).toBe(near);
  });

  it('clears the arrowhead that points at it', () => {
    // Tip at 30, 2 of room and the radius of the disc (9).
    expect(actionIconX(0)).toBe(41);
  });

  it('moves out less the more the arrowhead turns away, the same on both sides', () => {
    expect(actionIconX(13)).toBeLessThan(actionIconX(5));
    expect(actionIconX(13)).toBeGreaterThan(near);
    expect(actionIconX(-13)).toBe(actionIconX(13));
    expect(actionIconX(347)).toBe(actionIconX(13));
  });
});
