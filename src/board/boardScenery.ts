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
