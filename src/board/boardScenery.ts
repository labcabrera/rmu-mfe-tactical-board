import { pixelsPerFoot } from './boardDrawing';
import type { Point } from './geometry';
import { sceneryCatalog, type SceneryModel } from './sceneryModels';

export { sceneryCatalog };

export type SceneryKind = keyof typeof sceneryCatalog;
export type Scenery = { id: string; kind: SceneryKind; position: Point; scale: number; rotation: number };
export type BoardSelection = { type: 'scenery' | 'character'; id: string };

/** A scenery item as the API stores it: `kind` is a key of the catalog, or one this client does not know. */
export type StoredScenery = Omit<Scenery, 'kind'> & { kind: string };

export const sceneryDragType = 'application/x-rmu-scenery';

export function isSceneryKind(value: string): value is SceneryKind {
  return Object.prototype.hasOwnProperty.call(sceneryCatalog, value);
}

/**
 * The depth of the scenery is its place in the list: each item is drawn over the ones before it, and the tokens of the
 * actors over all of them. Moves an item one place up (`1`, drawn later) or down (`-1`); the same list when it cannot.
 */
export function moveSceneryDepth<T extends { id: string }>(scenery: T[], id: string, step: 1 | -1): T[] {
  const from = scenery.findIndex((item) => item.id === id);
  const to = from + step;
  if (from < 0 || to < 0 || to >= scenery.length) return scenery;
  const moved = scenery.slice();
  [moved[from], moved[to]] = [moved[to], moved[from]];
  return moved;
}

/** Models that are ground: a new one goes under whatever stands on the map. */
const groundKinds: ReadonlySet<string> = new Set(['road', 'dungeon-floor', 'cave-floor']);

/**
 * Adds a new item at its depth: on top of everything, or, when it is ground, over the ground already there and under
 * the rest. The user changes it afterwards with the depth buttons.
 */
export function addScenery(scenery: Scenery[], item: Scenery): Scenery[] {
  if (!groundKinds.has(item.kind)) return [...scenery, item];
  const firstStanding = scenery.findIndex((each) => !groundKinds.has(each.kind));
  const at = firstStanding < 0 ? scenery.length : firstStanding;
  return [...scenery.slice(0, at), item, ...scenery.slice(at)];
}

export function hitsScenery(item: Scenery, point: Point) {
  const angle = -item.rotation * Math.PI / 180;
  const dx = (point.x - item.position.x) * pixelsPerFoot / item.scale;
  const dy = (point.y - item.position.y) * pixelsPerFoot / item.scale;
  const x = dx * Math.cos(angle) - dy * Math.sin(angle);
  const y = dx * Math.sin(angle) + dy * Math.cos(angle);
  const { width, height, hit }: SceneryModel = sceneryCatalog[item.kind];

  if (Math.abs(x) > width / 2 || Math.abs(y) > height / 2) return false;
  if (hit === 'ellipse') return (x / (width / 2)) ** 2 + (y / (height / 2)) ** 2 <= 1;
  return hit ? hit([x, y]) : true;
}

export function drawScenery(ctx: CanvasRenderingContext2D, item: Scenery, selected: boolean, viewportScale: number) {
  const { width, height } = sceneryCatalog[item.kind];
  ctx.save();
  ctx.translate(item.position.x * pixelsPerFoot, item.position.y * pixelsPerFoot);
  ctx.rotate(item.rotation * Math.PI / 180);
  ctx.scale(item.scale, item.scale);
  drawSceneryShape(ctx, item.kind);

  if (selected) {
    const screenUnit = 1 / (viewportScale * item.scale);
    const padding = 4 * screenUnit;
    ctx.strokeStyle = '#f2c981';
    ctx.lineWidth = 2 * screenUnit;
    ctx.setLineDash([5 * screenUnit, 4 * screenUnit]);
    ctx.strokeRect(-width / 2 - padding, -height / 2 - padding, width + 2 * padding, height + 2 * padding);
  }
  ctx.restore();
}

export function drawSceneryShape(ctx: CanvasRenderingContext2D, kind: SceneryKind) {
  ctx.save();
  ctx.lineWidth = 2;
  sceneryCatalog[kind].draw(ctx);
  ctx.restore();
}
