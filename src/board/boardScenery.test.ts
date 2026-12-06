import { describe, expect, it } from 'vitest';
import { hitsScenery, sceneryCatalog, type Scenery, type SceneryKind } from './boardScenery';
import { sceneryCategories } from './sceneryModels';

const item = (kind: SceneryKind): Scenery => ({ id: 's', kind, position: { x: 100, y: 100 }, scale: 1, rotation: 0 });
// Model units are pixels; the board is in feet.
const feet = (pixels: number) => pixels / 7.62;
const at = (x: number, y: number) => ({ x: 100 + feet(x), y: 100 + feet(y) });

describe('scenery catalog', () => {
  it('has every model in a category of the palette', () => {
    for (const model of Object.values(sceneryCatalog)) expect(sceneryCategories).toContain(model.category);
    expect(Object.values(sceneryCatalog).filter((model) => model.category === 'Ruins').length).toBeGreaterThan(5);
  });

  it('does not select an L-shaped house or a manor through their open ground', () => {
    expect(hitsScenery(item('l-house'), at(-60, -50))).toBe(true);
    expect(hitsScenery(item('l-house'), at(60, 60))).toBe(true);
    expect(hitsScenery(item('l-house'), at(-60, 60))).toBe(false);
    expect(hitsScenery(item('manor'), at(-120, 80))).toBe(true);
    expect(hitsScenery(item('manor'), at(0, -80))).toBe(true);
    expect(hitsScenery(item('manor'), at(0, 60))).toBe(false);
  });

  it('selects a round model inside its circle only', () => {
    expect(hitsScenery(item('tower'), at(0, 60))).toBe(true);
    expect(hitsScenery(item('tower'), at(62, 62))).toBe(false);
  });
});
