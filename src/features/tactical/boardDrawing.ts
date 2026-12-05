import { board, gatehouseOrigin, type Point } from './game';

export const pixelsPerMeter = 25;
export const mapWidth = board.width * pixelsPerMeter;
export const mapHeight = board.height * pixelsPerMeter;

export function drawTerrain(ctx: CanvasRenderingContext2D, topLeft: Point, bottomRight: Point) {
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

  const gatehouseX = gatehouseOrigin.x * pixelsPerMeter;
  const gatehouseY = gatehouseOrigin.y * pixelsPerMeter;
  if (right >= gatehouseX && left <= gatehouseX + 1000 && bottom >= gatehouseY && top <= gatehouseY + 700) {
    ctx.save();
    ctx.translate(gatehouseX, gatehouseY);
    drawGatehouse(ctx);
    ctx.restore();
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

function drawGatehouse(ctx: CanvasRenderingContext2D) {
  ctx.fillStyle = '#3e4136';
  ctx.beginPath();
  ctx.moveTo(0, 535);
  ctx.bezierCurveTo(168, 460, 254, 464, 345, 405);
  ctx.bezierCurveTo(560, 263, 692, 349, 820, 287);
  ctx.lineTo(1000, 207);
  ctx.lineTo(1000, 305);
  ctx.bezierCurveTo(712, 480, 613, 350, 389, 492);
  ctx.bezierCurveTo(271, 573, 133, 555, 0, 624);
  ctx.fill();

  ctx.save();
  ctx.translate(650, 114);
  ctx.rotate(-0.15);
  ctx.fillStyle = '#11181388';
  ctx.fillRect(9, 12, 268, 152);
  ctx.fillStyle = '#4b4d40';
  ctx.fillRect(0, 0, 268, 152);
  ctx.fillStyle = '#343b32';
  ctx.fillRect(18, 19, 232, 114);
  ctx.fillStyle = '#626151';
  ctx.fillRect(0, 0, 268, 3);
  ctx.fillRect(0, 0, 3, 152);
  ctx.fillStyle = '#3b3e34';
  ctx.fillRect(104, 132, 61, 20);
  ctx.restore();

  for (const [x, y, radius] of [
    [101, 78, 56], [178, 109, 39], [60, 149, 27], [375, 77, 42],
    [752, 563, 45], [822, 598, 60], [904, 552, 45], [951, 610, 30],
  ]) {
    ctx.fillStyle = '#141d18aa';
    ctx.beginPath();
    ctx.arc(x + 7, y + 9, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#29392d';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#50604766';
    ctx.lineWidth = 2;
    ctx.stroke();
  }
}
