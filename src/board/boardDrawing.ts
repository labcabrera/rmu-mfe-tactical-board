import type { BoardDimensions, Point } from './geometry';

export const pixelsPerMeter = 25;

export function drawTerrain(
  ctx: CanvasRenderingContext2D,
  topLeft: Point,
  bottomRight: Point,
  board: BoardDimensions
) {
  const mapWidth = board.width * pixelsPerMeter;
  const mapHeight = board.height * pixelsPerMeter;
  const left = Math.max(0, topLeft.x * pixelsPerMeter);
  const top = Math.max(0, topLeft.y * pixelsPerMeter);
  const right = Math.min(mapWidth, bottomRight.x * pixelsPerMeter);
  const bottom = Math.min(mapHeight, bottomRight.y * pixelsPerMeter);
  ctx.save();
  ctx.beginPath();
  ctx.rect(left, top, right - left, bottom - top);
  ctx.clip();

  const ground = ctx.createLinearGradient(0, 0, mapWidth, mapHeight);
  ground.addColorStop(0, '#343b32');
  ground.addColorStop(0.58, '#2a3229');
  ground.addColorStop(1, '#1d2723');
  ctx.fillStyle = ground;
  ctx.fillRect(left, top, right - left, bottom - top);

  ctx.fillStyle = '#ffffff10';
  const tileSize = 100;
  for (let tileY = Math.floor(top / tileSize); tileY * tileSize < bottom; tileY++) {
    for (let tileX = Math.floor(left / tileSize); tileX * tileSize < right; tileX++) {
      const seed = tileX * 59 + tileY * 73;
      for (let i = 0; i < 10; i++) {
        const x = tileX * tileSize + (seed + i * 19.37) % tileSize;
        const y = tileY * tileSize + (seed + i * i * 0.633 + i * 39.17) % tileSize;
        ctx.fillRect(x, y, 1 + (i % 7), 1);
      }
    }
  }

  const grid = board.grid * pixelsPerMeter;
  ctx.beginPath();
  for (let x = Math.ceil(left / grid) * grid; x <= right; x += grid) {
    ctx.moveTo(x, top);
    ctx.lineTo(x, bottom);
  }
  for (let y = Math.ceil(top / grid) * grid; y <= bottom; y += grid) {
    ctx.moveTo(left, y);
    ctx.lineTo(right, y);
  }
  ctx.strokeStyle = '#c5c6a426';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.restore();
}
