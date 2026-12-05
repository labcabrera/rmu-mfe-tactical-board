import { pixelsPerMeter } from '../src/board/boardDrawing';
import type { Scenery } from '../src/board/boardScenery';
import { gatehouseOrigin, type Point } from './game';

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
