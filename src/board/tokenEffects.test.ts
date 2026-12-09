import { describe, expect, it } from 'vitest';
import { effectPosition, tokenEffect } from './tokenEffects';

const colorOf = (status: string) => tokenEffect([{ status }])?.color;

describe('tokenEffect', () => {
  it('marks the gravest effect and tells there are more', () => {
    const mark = tokenEffect([{ status: 'bleeding', value: 2 }, { status: 'stunned' }]);
    expect(mark).toEqual({ ...tokenEffect([{ status: 'stunned' }]), more: true });
    expect(colorOf('stunned')).not.toBe(colorOf('bleeding'));
  });

  it('leaves out penalties and minor effects, also when counting more', () => {
    expect(tokenEffect([])).toBeUndefined();
    expect(tokenEffect([{ status: 'penalty', value: -15 }, { status: 'initiative_penalty' }])).toBeUndefined();
    expect(tokenEffect([{ status: 'bleeding' }, { status: 'penalty' }])?.more).toBe(false);
  });
});

describe('effectPosition', () => {
  it('is the upper left edge unless the arrowhead points there', () => {
    for (const facing of [undefined, 0, 90, 135, 180, 270]) expect(effectPosition(facing).y).toBeLessThan(0);
    for (const facing of [225, 200, 250, -135]) expect(effectPosition(facing).y).toBeGreaterThan(0);
  });
});
