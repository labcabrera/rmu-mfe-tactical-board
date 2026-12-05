import { pixelsPerMeter } from './boardDrawing';
import { gatehouseOrigin, type Point } from './game';
import { sceneryCatalog, type SceneryModel } from './sceneryModels';

export { sceneryCatalog };

export type SceneryKind = keyof typeof sceneryCatalog;
export type Scenery = { id: string; kind: SceneryKind; position: Point; scale: number; rotation: number };
export type BoardSelection = { type: 'scenery' | 'character'; id: string };

export const sceneryDragType = 'application/x-rmu-scenery';

export function isSceneryKind(value: string): value is SceneryKind {
  return Object.hasOwn(sceneryCatalog, value);
}

function atGatehouse(x: number, y: number): Point {
  return { x: gatehouseOrigin.x + x / pixelsPerMeter, y: gatehouseOrigin.y + y / pixelsPerMeter };
}

export function createDemoScenery(): Scenery[] {
  return [
    { id: 'gatehouse-road', kind: 'road', position: atGatehouse(500, 415), scale: 1, rotation: 0 },
    { id: 'gatehouse-building', kind: 'building', position: atGatehouse(794, 169), scale: 1, rotation: -9 },
    ...[
      [101, 78, 56], [178, 109, 39], [60, 149, 27], [375, 77, 42],
      [752, 563, 45], [822, 598, 60], [904, 552, 45], [951, 610, 30],
    ].map(([x, y, radius], index): Scenery => ({
      id: `gatehouse-tree-${index}`, kind: 'tree', position: atGatehouse(x, y), scale: radius / 48, rotation: 0,
    })),
  ];
}

export function hitsScenery(item: Scenery, point: Point) {
  const angle = -item.rotation * Math.PI / 180;
  const dx = (point.x - item.position.x) * pixelsPerMeter / item.scale;
  const dy = (point.y - item.position.y) * pixelsPerMeter / item.scale;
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
  ctx.translate(item.position.x * pixelsPerMeter, item.position.y * pixelsPerMeter);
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
  ctx.lineWidth = 2;
  sceneryCatalog[kind].draw(ctx);
}
