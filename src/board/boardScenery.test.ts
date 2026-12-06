import { describe, expect, it } from 'vitest';
import { addScenery, hitsScenery, moveSceneryDepth, sceneryCatalog, type Scenery, type SceneryKind } from './boardScenery';
import { sceneryCategories } from './sceneryModels';

const item = (kind: SceneryKind): Scenery => ({ id: 's', kind, position: { x: 100, y: 100 }, scale: 1, rotation: 0 });
// Model units are pixels; the board is in feet.
const feet = (pixels: number) => pixels / 7.62;
const at = (x: number, y: number) => ({ x: 100 + feet(x), y: 100 + feet(y) });

describe('moveSceneryDepth', () => {
  const list = [{ id: 'floor' }, { id: 'wall' }, { id: 'table' }];
  const ids = (items: { id: string }[]) => items.map((each) => each.id);

  it('moves an item one place over or under its neighbour', () => {
    expect(ids(moveSceneryDepth(list, 'floor', 1))).toEqual(['wall', 'floor', 'table']);
    expect(ids(moveSceneryDepth(list, 'table', -1))).toEqual(['floor', 'table', 'wall']);
    expect(ids(list)).toEqual(['floor', 'wall', 'table']);
  });

  it('leaves the list as it is at either end and for an unknown item', () => {
    expect(moveSceneryDepth(list, 'floor', -1)).toBe(list);
    expect(moveSceneryDepth(list, 'table', 1)).toBe(list);
    expect(moveSceneryDepth(list, 'nobody', 1)).toBe(list);
  });
});

describe('addScenery', () => {
  it('puts ground under what stands on the map and anything else on top', () => {
    const road = { ...item('road'), id: 'road' };
    const house = { ...item('barn'), id: 'house' };
    const floor = { ...item('dungeon-floor'), id: 'floor' };
    const table = { ...item('table'), id: 'table' };
    const placed = [road, house, floor, table].reduce(addScenery, [] as Scenery[]);
    expect(placed.map((each) => each.id)).toEqual(['road', 'floor', 'house', 'table']);
  });
});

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

  it('makes the dungeon walls as long as whole squares of five feet, so they line up', () => {
    for (const kind of [
      'dungeon-wall',
      'dungeon-wall-door',
      'dungeon-wall-arch',
      'dungeon-wall-bars',
      'bearing-wall',
    ] as const) {
      expect(feet(sceneryCatalog[kind].width)).toBeCloseTo(10);
    }
    expect(feet(sceneryCatalog['dungeon-wall-long'].width)).toBeCloseTo(20);
    expect(feet(sceneryCatalog['dungeon-floor'].width)).toBeCloseTo(20);
    expect(feet(sceneryCatalog.pillar.width)).toBeCloseTo(5);
  });

  it('selects a wall corner or crossing by its walls, not by the ground between them', () => {
    expect(hitsScenery(item('dungeon-corner'), at(-22, 10))).toBe(true);
    expect(hitsScenery(item('dungeon-corner'), at(10, 10))).toBe(false);
    expect(hitsScenery(item('dungeon-cross-wall'), at(0, 30))).toBe(true);
    expect(hitsScenery(item('dungeon-cross-wall'), at(25, 25))).toBe(false);
  });

  it('selects a round model inside its circle only', () => {
    expect(hitsScenery(item('tower'), at(0, 60))).toBe(true);
    expect(hitsScenery(item('tower'), at(62, 62))).toBe(false);
  });
});
