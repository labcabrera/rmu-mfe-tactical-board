export const sceneryCategories = ['Buildings', 'Ruins', 'Dungeon', 'Furniture', 'Nature', 'Props'] as const;

export type SceneryCategory = (typeof sceneryCategories)[number];

type Canvas = CanvasRenderingContext2D;
type Vertex = readonly [x: number, y: number];

export interface SceneryModel {
  label: string;
  category: SceneryCategory;
  width: number;
  height: number;
  hit?: 'ellipse' | ((point: Vertex) => boolean);
  draw(ctx: Canvas): void;
}

const roadOutline = [
  [-500, 120], [-340, 70], [-250, 50], [-155, -10], [50, -90], [210, -94], [320, -128], [500, -208],
  [500, -110], [343, -29], [229, 1], [70, 5], [-111, 77], [-215, 136], [-360, 165], [-500, 209],
] as const;

function insideRoad([x, y]: Vertex) {
  let inside = false;
  for (let i = 0, j = roadOutline.length - 1; i < roadOutline.length; j = i++) {
    const [xi, yi] = roadOutline[i];
    const [xj, yj] = roadOutline[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function polygon(ctx: Canvas, vertices: readonly [Vertex, ...Vertex[]], fill: string, stroke?: string) {
  ctx.beginPath();
  ctx.moveTo(...vertices[0]);
  for (const [x, y] of vertices.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  if (stroke) {
    ctx.strokeStyle = stroke;
    ctx.stroke();
  }
}

function circle(ctx: Canvas, x: number, y: number, radius: number, fill: string) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

function line(ctx: Canvas, points: readonly Vertex[], stroke: string, width = 2) {
  ctx.beginPath();
  ctx.moveTo(...points[0]);
  for (const [x, y] of points.slice(1)) ctx.lineTo(x, y);
  ctx.strokeStyle = stroke;
  ctx.lineWidth = width;
  ctx.stroke();
  ctx.lineWidth = 2;
}

function rect(ctx: Canvas, x: number, y: number, width: number, height: number, fill: string) {
  ctx.fillStyle = fill;
  ctx.fillRect(x, y, width, height);
}

/** Loose stones around a ruin. */
function rubble(ctx: Canvas, stones: readonly (readonly [x: number, y: number, size: number])[], fill: string) {
  for (const [x, y, size] of stones) {
    polygon(ctx, [[x, y], [x + size, y - size * 0.3], [x + size * 1.2, y + size * 0.6], [x + size * 0.2, y + size * 0.9]],
      fill, '#373b33');
  }
}

const inRect = ([x, y]: Vertex, left: number, top: number, right: number, bottom: number) =>
  x >= left && x <= right && y >= top && y <= bottom;

/** Five feet, the usual square of a map, in model units; the dungeon pieces are multiples of it so they line up. */
const SQUARE = 38.1;
/** Thickness of a dungeon wall: two feet. */
const WALL = 15.24;

const masonry = { fill: '#77756a', light: '#98958a', joint: '#4d4c44', edge: '#2b2c28' };

/** A stretch of masonry wall in a rectangle, with the joints of its blocks across its short side. */
function stoneWall(ctx: Canvas, x: number, y: number, width: number, height: number) {
  const along = width >= height;
  rect(ctx, x, y, width, height, masonry.fill);
  if (along) rect(ctx, x, y, width, height * 0.3, masonry.light);
  else rect(ctx, x, y, width * 0.3, height, masonry.light);
  const length = along ? width : height;
  const blocks = Math.max(1, Math.round(length / 19));
  for (let i = 1; i < blocks; i++) {
    const at = (length * i) / blocks;
    if (along) line(ctx, [[x + at, y], [x + at, y + height]], masonry.joint, 1);
    else line(ctx, [[x, y + at], [x + width, y + at]], masonry.joint, 1);
  }
  ctx.strokeStyle = masonry.edge;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(x, y, width, height);
  ctx.lineWidth = 2;
}

const caveRock = { fill: '#3f3c34', light: '#5d594c', crack: '#2a2823', edge: '#1f1e1a' };

/** A mass of living rock: its outline, a lighter face on the inside and a few cracks. */
function rockMass(ctx: Canvas, outline: readonly [Vertex, ...Vertex[]], cracks: readonly (readonly Vertex[])[] = []) {
  polygon(ctx, outline, caveRock.fill, caveRock.edge);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(...outline[0]);
  for (const [x, y] of outline.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.clip();
  ctx.beginPath();
  ctx.moveTo(...outline[0]);
  for (const [x, y] of outline.slice(1)) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.strokeStyle = caveRock.light;
  ctx.lineWidth = 7;
  ctx.stroke();
  ctx.restore();
  ctx.lineWidth = 2;
  for (const crack of cracks) line(ctx, crack, caveRock.crack, 1.2);
}

/** An arc of ragged rock around the origin, between two radii: the points of its two edges. */
function raggedArc(inner: number, outer: number, from: number, to: number, steps: number): [Vertex, ...Vertex[]] {
  const wobble = [0, 5, -4, 7, -6, 3, -3, 6, -5, 4, -2, 5];
  const points: Vertex[] = [];
  for (let i = 0; i <= steps; i++) {
    const angle = from + ((to - from) * i) / steps;
    const radius = outer + wobble[i % wobble.length] * 0.6;
    points.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
  for (let i = steps; i >= 0; i--) {
    const angle = from + ((to - from) * i) / steps;
    const radius = inner + wobble[(i * 5 + 3) % wobble.length];
    points.push([radius * Math.cos(angle), radius * Math.sin(angle)]);
  }
  return points as [Vertex, ...Vertex[]];
}

export const sceneryCatalog = {
  building: {
    label: 'Building', category: 'Buildings', width: 268, height: 152,
    draw(ctx) {
      ctx.fillStyle = '#11181388';
      ctx.fillRect(-125, -64, 268, 152);
      ctx.fillStyle = '#4b4d40';
      ctx.fillRect(-134, -76, 268, 152);
      ctx.fillStyle = '#343b32';
      ctx.fillRect(-116, -57, 232, 114);
      ctx.fillStyle = '#73705e';
      ctx.fillRect(-134, -76, 268, 3);
      ctx.fillRect(-134, -76, 3, 152);
      ctx.fillStyle = '#3b3e34';
      ctx.fillRect(-30, 56, 61, 20);
    },
  },
  tree: {
    label: 'Tree', category: 'Nature', width: 96, height: 96, hit: 'ellipse',
    draw(ctx) {
      ctx.fillStyle = '#141d18aa';
      ctx.beginPath();
      ctx.arc(7, 9, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#29392d';
      ctx.strokeStyle = '#506047';
      ctx.beginPath();
      ctx.arc(0, 0, 48, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#455441';
      ctx.beginPath();
      ctx.ellipse(-9, -11, 25, 16, -0.5, 0, Math.PI * 2);
      ctx.fill();
    },
  },
  barrel: {
    label: 'Barrel', category: 'Props', width: 50, height: 50, hit: 'ellipse',
    draw(ctx) {
      ctx.fillStyle = '#805738';
      ctx.strokeStyle = '#33271e';
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(0, 0, 23, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.strokeStyle = '#b38557';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(-14, -15);
      ctx.lineTo(-14, 15);
      ctx.moveTo(2, -20);
      ctx.lineTo(2, 20);
      ctx.moveTo(14, -15);
      ctx.lineTo(14, 15);
      ctx.stroke();
    },
  },
  crate: {
    label: 'Crate', category: 'Props', width: 62, height: 62,
    draw(ctx) {
      ctx.fillStyle = '#87603d';
      ctx.strokeStyle = '#46331e';
      ctx.lineWidth = 5;
      ctx.fillRect(-30, -30, 60, 60);
      ctx.strokeRect(-28, -28, 56, 56);
      ctx.beginPath();
      ctx.moveTo(-26, -26);
      ctx.lineTo(26, 26);
      ctx.stroke();
    },
  },
  rock: {
    label: 'Rock', category: 'Nature', width: 84, height: 59, hit: 'ellipse',
    draw(ctx) {
      ctx.fillStyle = '#686962';
      ctx.strokeStyle = '#40443d';
      ctx.beginPath();
      ctx.moveTo(-40, -4);
      ctx.lineTo(-27, -21);
      ctx.lineTo(9, -29);
      ctx.lineTo(38, -9);
      ctx.lineTo(32, 21);
      ctx.lineTo(-9, 27);
      ctx.lineTo(-33, 18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    },
  },
  road: {
    label: 'Road', category: 'Props', width: 1000, height: 420, hit: insideRoad,
    draw(ctx) {
      ctx.fillStyle = '#595547';
      ctx.beginPath();
      ctx.moveTo(...roadOutline[0]);
      for (const [x, y] of roadOutline.slice(1)) ctx.lineTo(x, y);
      ctx.closePath();
      ctx.fill();
    },
  },
  'timber-house': {
    label: 'Timber house', category: 'Buildings', width: 194, height: 141,
    draw(ctx) {
      ctx.fillStyle = '#171a15a0';
      ctx.fillRect(-87, -57, 178, 126);
      ctx.fillStyle = '#503c2f';
      ctx.fillRect(-94, -65, 182, 123);
      polygon(ctx, [[-89, -61], [83, -61], [83, -5], [-89, -5]], '#8b4e37');
      polygon(ctx, [[-89, -5], [83, -5], [83, 53], [-89, 53]], '#633d31');
      ctx.strokeStyle = '#ad6748';
      for (let x = -76; x < 82; x += 16) {
        ctx.beginPath();
        ctx.moveTo(x, -59);
        ctx.lineTo(x, -8);
        ctx.stroke();
      }
      ctx.fillStyle = '#c18155';
      ctx.fillRect(-89, -7, 172, 4);
      ctx.fillStyle = '#382c27';
      ctx.fillRect(44, -33, 23, 24);
      ctx.fillStyle = '#9b8973';
      ctx.fillRect(47, -36, 20, 20);
      ctx.fillStyle = '#332823';
      ctx.fillRect(51, -32, 12, 12);
      ctx.fillStyle = '#766451';
      ctx.fillRect(-21, 54, 42, 8);
    },
  },
  'stone-cottage': {
    label: 'Stone cottage', category: 'Buildings', width: 140, height: 176,
    draw(ctx) {
      ctx.fillStyle = '#161a16a0';
      ctx.fillRect(-56, -77, 125, 163);
      ctx.fillStyle = '#928a70';
      ctx.fillRect(-63, -82, 124, 160);
      polygon(ctx, [[-57, -76], [0, -76], [0, 71], [-57, 71]], '#636e70');
      polygon(ctx, [[0, -76], [55, -76], [55, 71], [0, 71]], '#444d53');
      ctx.strokeStyle = '#858d8a';
      for (let y = -63; y < 70; y += 14) {
        ctx.beginPath();
        ctx.moveTo(-55, y);
        ctx.lineTo(-2, y + 3);
        ctx.stroke();
      }
      ctx.fillStyle = '#a4aaa2';
      ctx.fillRect(-2, -76, 4, 147);
      ctx.fillStyle = '#ada28b';
      ctx.fillRect(-49, 31, 25, 23);
      ctx.fillStyle = '#383b39';
      ctx.fillRect(-44, 35, 15, 15);
      ctx.fillStyle = '#554a3b';
      ctx.fillRect(-15, 70, 30, 11);
    },
  },
  'ruined-house': {
    label: 'Ruined house', category: 'Ruins', width: 214, height: 152,
    draw(ctx) {
      polygon(ctx, [[-103, -65], [94, -70], [104, 69], [-88, 72]], '#49473c');
      polygon(ctx, [[-104, -64], [-25, -69], [-16, -56], [-88, -51], [-86, 22], [-99, 29]], '#9b8e73', '#373b33');
      polygon(ctx, [[35, -69], [92, -70], [101, 46], [86, 40], [77, -55], [26, -53]], '#827764', '#373b33');
      polygon(ctx, [[-90, 50], [-55, 52], [-44, 68], [-86, 72]], '#95876c', '#373b33');
      polygon(ctx, [[10, 54], [21, 48], [84, 48], [100, 66], [17, 72]], '#7d735f', '#373b33');
      polygon(ctx, [[-63, -30], [-42, -41], [-16, -5], [-35, 7]], '#5a4a38');
      for (const [x, y] of [[-21, 33], [48, 27], [-70, 39], [6, -32], [69, -23], [32, -11]]) {
        ctx.fillStyle = '#a0947a';
        ctx.fillRect(x, y, 10, 7);
      }
    },
  },
  'long-house': {
    label: 'Long house', category: 'Buildings', width: 336, height: 126,
    draw(ctx) {
      rect(ctx, -158, -50, 326, 113, '#151a14a0');
      rect(ctx, -168, -63, 326, 113, '#4a3d2a');
      polygon(ctx, [[-164, -59], [154, -59], [154, -6], [-164, -6]], '#a8904f');
      polygon(ctx, [[-164, -6], [154, -6], [154, 46], [-164, 46]], '#82703f');
      for (let x = -152; x < 150; x += 14) {
        line(ctx, [[x, -57], [x + 3, -9]], '#c2a964', 1.5);
        line(ctx, [[x + 5, -3], [x + 2, 44]], '#65562f', 1.5);
      }
      rect(ctx, -164, -9, 318, 5, '#5e4b2c');
      // Smoke holes over the hearths.
      for (const x of [-70, 60]) {
        rect(ctx, x - 9, -13, 18, 13, '#2a2219');
        rect(ctx, x - 6, -10, 12, 7, '#15120e');
      }
      rect(ctx, -22, 46, 44, 9, '#6f5a3c');
    },
  },
  'l-house': {
    label: 'L-shaped house', category: 'Buildings', width: 236, height: 206,
    hit: (point) => inRect(point, -118, -103, 118, -5) || inRect(point, 14, -5, 118, 103),
    draw(ctx) {
      polygon(ctx, [[-108, -93], [124, -93], [124, 109], [24, 109], [24, 5], [-108, 5]], '#151a14a0');
      polygon(ctx, [[-118, -103], [114, -103], [114, 99], [14, 99], [14, -5], [-118, -5]], '#5a4636');
      // Main roof, with its ridge along the long side.
      polygon(ctx, [[-113, -98], [109, -98], [64, -54], [-113, -54]], '#a3553c');
      polygon(ctx, [[-113, -54], [64, -54], [19, -10], [-113, -10]], '#7c4130');
      // Wing, with its ridge across.
      polygon(ctx, [[109, -98], [109, 94], [64, 94], [64, -54]], '#8e4a35');
      polygon(ctx, [[64, -54], [64, 94], [19, 94], [19, -10]], '#b05f43');
      for (let x = -100; x < 60; x += 15) line(ctx, [[x, -96], [x, -56]], '#bd6c4f', 1.5);
      for (let y = -40; y < 92; y += 15) line(ctx, [[21, y], [62, y]], '#c9785a', 1.5);
      line(ctx, [[-113, -54], [64, -54], [64, 94]], '#d99a78', 3);
      line(ctx, [[64, -54], [109, -98]], '#d99a78', 2);
      line(ctx, [[64, -54], [19, -10]], '#d99a78', 2);
      rect(ctx, -84, -78, 22, 22, '#3a2f29');
      rect(ctx, -81, -81, 20, 20, '#9a8a76');
      rect(ctx, -77, -77, 12, 12, '#2c2420');
      rect(ctx, -60, -5, 34, 8, '#7a6652');
    },
  },
  barn: {
    label: 'Barn', category: 'Buildings', width: 256, height: 176,
    draw(ctx) {
      rect(ctx, -118, -76, 246, 164, '#151a14a0');
      rect(ctx, -128, -88, 246, 164, '#3d2f24');
      polygon(ctx, [[-124, -84], [114, -84], [114, -6], [-124, -6]], '#6f5038');
      polygon(ctx, [[-124, -6], [114, -6], [114, 72], [-124, 72]], '#56402e');
      for (let x = -110; x < 112; x += 20) {
        line(ctx, [[x, -82], [x, -8]], '#8a6747', 1.5);
        line(ctx, [[x, -4], [x, 70]], '#3f2f22', 1.5);
      }
      rect(ctx, -124, -9, 238, 6, '#a07a52');
      // Double doors, ajar, and the hay loft hatch.
      polygon(ctx, [[-36, 72], [-2, 72], [-8, 88], [-40, 84]], '#8b6a45', '#3d2f24');
      polygon(ctx, [[2, 72], [36, 72], [40, 84], [8, 88]], '#8b6a45', '#3d2f24');
      rect(ctx, 60, -62, 30, 26, '#2b211a');
      rect(ctx, 64, -58, 22, 18, '#c9b064');
    },
  },
  tower: {
    label: 'Tower', category: 'Buildings', width: 140, height: 140, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 8, 9, 66, '#121814a0');
      circle(ctx, 0, 0, 68, '#6f6e63');
      for (let i = 0; i < 12; i++) {
        const angle = i * Math.PI / 6;
        ctx.save();
        ctx.rotate(angle);
        rect(ctx, 54, -9, 15, 18, '#99968a');
        rect(ctx, 54, -9, 15, 4, '#b4b1a3');
        ctx.restore();
      }
      circle(ctx, 0, 0, 53, '#4f5149');
      circle(ctx, 0, 0, 49, '#67685d');
      for (const radius of [16, 32]) {
        ctx.beginPath();
        ctx.arc(0, 0, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#55564d';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      rect(ctx, -32, 8, 22, 22, '#3c2f22');
      rect(ctx, -30, 10, 18, 18, '#7b5d3c');
      line(ctx, [[-30, 19], [-12, 19]], '#3c2f22', 2);
    },
  },
  'round-hut': {
    label: 'Round hut', category: 'Buildings', width: 108, height: 108, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 6, 7, 50, '#121814a0');
      circle(ctx, 0, 0, 52, '#6d5a36');
      circle(ctx, 0, 0, 48, '#a48d52');
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, 48, -0.3, Math.PI - 0.3);
      ctx.closePath();
      ctx.fillStyle = '#86733f';
      ctx.fill();
      for (let i = 0; i < 16; i++) {
        const angle = i * Math.PI / 8 + 0.1;
        line(ctx, [[8 * Math.cos(angle), 8 * Math.sin(angle)], [46 * Math.cos(angle), 46 * Math.sin(angle)]],
          i % 2 ? '#c3ab68' : '#6a5a31', 1.5);
      }
      circle(ctx, 0, 0, 8, '#4a3d25');
      circle(ctx, 0, 0, 4, '#1c1711');
      rect(ctx, -11, 46, 22, 8, '#5a4a30');
    },
  },
  manor: {
    label: 'Manor', category: 'Buildings', width: 346, height: 246,
    hit: (point) => inRect(point, -173, -123, 173, -23) || inRect(point, -173, -23, -73, 123)
      || inRect(point, 73, -23, 173, 123),
    draw(ctx) {
      const outline = [[-173, -123], [173, -123], [173, 123], [73, 123], [73, -23], [-73, -23], [-73, 123],
        [-173, 123]] as const;
      ctx.save();
      ctx.translate(10, 10);
      polygon(ctx, [outline[0], ...outline.slice(1)], '#151a14a0');
      ctx.restore();
      // Paved courtyard between the wings.
      rect(ctx, -73, -23, 146, 146, '#5b584c');
      for (let y = -5; y < 120; y += 22) line(ctx, [[-71, y], [71, y]], '#4b493f', 1);
      for (let x = -50; x < 70; x += 28) line(ctx, [[x, -21], [x, 121]], '#4b493f', 1);
      polygon(ctx, [outline[0], ...outline.slice(1)], '#3f4347');
      // Slate roofs: the main body and the two wings.
      polygon(ctx, [[-168, -118], [168, -118], [118, -73], [-118, -73]], '#6f7a80');
      polygon(ctx, [[-118, -73], [118, -73], [78, -28], [-78, -28]], '#4f585e');
      polygon(ctx, [[-168, -118], [-118, -73], [-118, 118], [-168, 118]], '#5c666c');
      polygon(ctx, [[-118, -73], [-78, -28], [-78, 118], [-118, 118]], '#7c888d');
      polygon(ctx, [[168, -118], [118, -73], [118, 118], [168, 118]], '#49525a');
      polygon(ctx, [[118, -73], [78, -28], [78, 118], [118, 118]], '#66727a');
      line(ctx, [[-118, 118], [-118, -73], [118, -73], [118, 118]], '#a9b3b4', 3);
      line(ctx, [[-168, -118], [-118, -73]], '#a9b3b4', 2);
      line(ctx, [[168, -118], [118, -73]], '#a9b3b4', 2);
      for (const x of [-60, 60]) {
        rect(ctx, x - 12, -108, 24, 20, '#2f3133');
        rect(ctx, x - 9, -111, 21, 18, '#8d8672');
        rect(ctx, x - 5, -107, 13, 10, '#25221f');
      }
      rect(ctx, -20, -23, 40, 9, '#8a7a5e');
    },
  },
  'ruined-tower': {
    label: 'Ruined tower', category: 'Ruins', width: 150, height: 150, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 0, 0, 70, '#45443a');
      circle(ctx, 0, 0, 50, '#514f43');
      // What is left of the wall: most of the ring, broken to the south-east.
      for (const [from, to, color, width] of [
        [2.2, 6.4, '#373b33', 26], [2.25, 6.35, '#8f8672', 21], [2.3, 5.0, '#a39a84', 9],
        [0.9, 1.5, '#373b33', 26], [0.95, 1.45, '#7f7766', 21],
      ] as const) {
        ctx.beginPath();
        ctx.arc(0, 0, 60, from, to);
        ctx.strokeStyle = color;
        ctx.lineWidth = width;
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      for (const angle of [2.7, 3.3, 3.9, 4.5, 5.1, 5.7]) {
        line(ctx, [[50 * Math.cos(angle), 50 * Math.sin(angle)], [70 * Math.cos(angle), 70 * Math.sin(angle)]],
          '#5d584b', 1.5);
      }
      rubble(ctx, [[36, 30, 13], [52, 44, 10], [22, 46, 9], [58, 16, 8], [8, 20, 11], [-18, 8, 8], [30, 62, 7]],
        '#9a917b');
      line(ctx, [[-34, -22], [-6, -30], [10, -12]], '#3f3d34', 2);
    },
  },
  'ruined-wall': {
    label: 'Ruined wall', category: 'Ruins', width: 236, height: 52,
    draw(ctx) {
      polygon(ctx, [[-116, -8], [-52, -11], [-44, 3], [-58, 12], [-114, 11]], '#8f8672', '#373b33');
      polygon(ctx, [[-114, -6], [-54, -9], [-52, -2], [-113, 1]], '#aaa18a');
      polygon(ctx, [[-14, -12], [48, -10], [52, 10], [-4, 13], [-20, 4]], '#857c69', '#373b33');
      polygon(ctx, [[-12, -10], [46, -8], [47, -1], [-14, -2]], '#a39a84');
      polygon(ctx, [[82, -9], [116, -11], [116, 10], [78, 12], [72, 2]], '#8f8672', '#373b33');
      polygon(ctx, [[84, -7], [114, -9], [114, -2], [82, 0]], '#aaa18a');
      for (const x of [-92, -72, 8, 28, 98]) line(ctx, [[x, -9], [x + 1, 10]], '#5d584b', 1.5);
      rubble(ctx, [[-42, 6, 10], [-32, -14, 8], [-26, 12, 7], [56, -16, 9], [60, 8, 11], [70, -8, 6], [-48, -20, 6]],
        '#9a917b');
    },
  },
  'ruined-temple': {
    label: 'Ruined temple', category: 'Ruins', width: 316, height: 206,
    draw(ctx) {
      polygon(ctx, [[-158, -98], [150, -103], [158, 96], [-152, 103]], '#4a493f');
      polygon(ctx, [[-140, -80], [134, -84], [140, 78], [-136, 84]], '#6a675a', '#3c3d35');
      for (let x = -100; x < 130; x += 46) line(ctx, [[x, -80], [x + 3, 80]], '#57554a', 1);
      for (let y = -40; y < 80; y += 40) line(ctx, [[-138, y], [138, y - 3]], '#57554a', 1);
      line(ctx, [[-20, -82], [-34, -30], [-8, 4], [-26, 50], [-10, 82]], '#3a3a32', 2);
      line(ctx, [[-8, 4], [40, 18], [70, 60]], '#3a3a32', 1.5);
      // Two rows of columns: some stand, some are stumps, some lie on the floor.
      for (const [x, y, radius] of [[-112, -58, 13], [-56, -60, 13], [56, -61, 13], [112, -62, 9], [-110, 60, 13],
        [0, 58, 9], [58, 57, 13]] as const) {
        circle(ctx, x + 3, y + 4, radius + 2, '#22241fa0');
        circle(ctx, x, y, radius + 2, '#3c3d35');
        circle(ctx, x, y, radius, '#b3ab95');
        circle(ctx, x - 2, y - 2, radius * 0.55, '#cdc5ae');
      }
      ctx.save();
      ctx.translate(-2, -52);
      ctx.rotate(0.5);
      polygon(ctx, [[-34, -11], [34, -11], [34, 11], [-34, 11]], '#a39b86', '#3c3d35');
      for (const x of [-20, -6, 8, 22]) line(ctx, [[x, -10], [x, 10]], '#7b7565', 1.5);
      ctx.restore();
      ctx.save();
      ctx.translate(-56, 56);
      ctx.rotate(-0.25);
      polygon(ctx, [[-24, -10], [24, -10], [24, 10], [-24, 10]], '#9a927e', '#3c3d35');
      ctx.restore();
      // The altar and the steps of the entrance.
      polygon(ctx, [[96, -22], [128, -23], [129, 20], [97, 21]], '#8a8371', '#3c3d35');
      rect(ctx, 102, -16, 20, 30, '#a59d88');
      polygon(ctx, [[-158, -30], [-140, -30], [-138, 32], [-156, 33]], '#7c7767', '#3c3d35');
      rubble(ctx, [[112, 50, 12], [128, 66, 8], [20, -20, 9], [-90, 10, 8], [84, 70, 9], [-128, -4, 7]], '#a39b86');
    },
  },
  'ruined-keep': {
    label: 'Ruined keep', category: 'Ruins', width: 256, height: 246,
    draw(ctx) {
      polygon(ctx, [[-124, -118], [122, -121], [128, 118], [-120, 123]], '#47463c');
      polygon(ctx, [[-98, -92], [96, -94], [100, 92], [-94, 96]], '#55534a');
      const wall = '#8b8370';
      const top = '#a69e88';
      // North and west walls stand; the east one is breached and the south-east corner has fallen.
      polygon(ctx, [[-124, -118], [122, -121], [122, -94], [-98, -92], [-96, 70], [-122, 76]], wall, '#373b33');
      polygon(ctx, [[-118, -112], [116, -115], [116, -106], [-110, -104], [-109, 68], [-117, 70]], top);
      polygon(ctx, [[96, -94], [122, -94], [124, -30], [112, -22], [98, -34]], wall, '#373b33');
      polygon(ctx, [[102, -92], [116, -92], [117, -36], [103, -40]], top);
      polygon(ctx, [[100, 24], [114, 14], [126, 22], [126, 62], [110, 70], [100, 58]], wall, '#373b33');
      polygon(ctx, [[-120, 98], [-94, 96], [-30, 95], [-24, 108], [-36, 122], [-120, 123]], wall, '#373b33');
      polygon(ctx, [[-114, 104], [-34, 102], [-34, 110], [-114, 114]], top);
      polygon(ctx, [[10, 96], [44, 94], [52, 108], [40, 120], [8, 121]], wall, '#373b33');
      // Inner partition and the stump of the stairs.
      polygon(ctx, [[-98, -8], [-30, -10], [-26, 2], [-98, 6]], '#7a7362', '#373b33');
      polygon(ctx, [[30, -92], [44, -92], [46, -40], [34, -34]], '#7a7362', '#373b33');
      for (let i = 0; i < 4; i++) rect(ctx, 52 + i * 10, -86, 8, 26 - i * 5, i % 2 ? '#8f8774' : '#a09883');
      for (const x of [-80, -40, 0, 40, 80]) line(ctx, [[x, -119], [x + 1, -95]], '#5d584b', 1.5);
      for (const y of [-60, -20, 30]) line(ctx, [[-122, y], [-98, y - 1]], '#5d584b', 1.5);
      rubble(ctx, [[70, 78, 15], [92, 96, 12], [56, 104, 10], [104, -8, 10], [90, 6, 8], [-10, 106, 9], [60, 40, 9],
        [-60, 40, 8], [20, 20, 7], [78, 60, 8]], '#9a917b');
    },
  },
  'burnt-cottage': {
    label: 'Burnt cottage', category: 'Ruins', width: 166, height: 146,
    draw(ctx) {
      polygon(ctx, [[-80, -70], [78, -72], [82, 70], [-78, 72]], '#2c2b26');
      polygon(ctx, [[-64, -54], [62, -56], [66, 54], [-62, 56]], '#3a3832');
      circle(ctx, -10, 6, 30, '#24231f');
      circle(ctx, 22, -14, 20, '#24231f');
      // Stone footing of the walls, and the chimney that still stands.
      polygon(ctx, [[-80, -70], [78, -72], [78, -58], [-66, -56], [-64, 20], [-78, 24]], '#77705f', '#2e2f29');
      polygon(ctx, [[64, -58], [78, -58], [80, 10], [66, 4]], '#6c6656', '#2e2f29');
      polygon(ctx, [[-78, 58], [-20, 57], [-16, 70], [-78, 72]], '#77705f', '#2e2f29');
      polygon(ctx, [[50, 44], [80, 40], [82, 70], [46, 71]], '#857d6a', '#2e2f29');
      rect(ctx, 56, 48, 16, 14, '#1b1a17');
      // Charred beams of the fallen roof.
      for (const [from, to] of [[[-58, -44], [40, 30]], [[-50, 40], [30, -46]], [[-20, -50], [-8, 48]],
        [[10, -40], [58, -8]], [[-56, 4], [20, 44]]] as const) {
        line(ctx, [from, to], '#15130f', 9);
        line(ctx, [from, to], '#3b2d22', 5);
        line(ctx, [[from[0] + 2, from[1] - 1], [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2 - 1]], '#5a4332', 1.5);
      }
      rubble(ctx, [[-36, 60, 8], [28, 54, 7], [70, 18, 8], [-72, 34, 7]], '#8a826f');
    },
  },
  'ruined-arch': {
    label: 'Ruined arch', category: 'Ruins', width: 176, height: 76,
    draw(ctx) {
      rect(ctx, -76, -12, 160, 30, '#151a1470');
      // Two pillars, the stretch of lintel that holds and the blocks that fell in front.
      polygon(ctx, [[-86, -20], [-48, -22], [-46, 18], [-84, 20]], '#857c69', '#373b33');
      polygon(ctx, [[-80, -15], [-53, -16], [-52, 12], [-79, 13]], '#a9a089');
      polygon(ctx, [[48, -22], [86, -20], [84, 20], [46, 18]], '#857c69', '#373b33');
      polygon(ctx, [[53, -16], [80, -15], [79, 13], [52, 12]], '#a9a089');
      polygon(ctx, [[-48, -14], [2, -16], [10, -4], [0, 10], [-46, 10]], '#948b76', '#373b33');
      polygon(ctx, [[-46, -10], [0, -12], [2, -6], [-46, -3]], '#b3aa92');
      for (const x of [-34, -20, -6]) line(ctx, [[x, -13], [x + 1, 9]], '#5d584b', 1.5);
      polygon(ctx, [[14, 14], [36, 8], [44, 24], [24, 34]], '#948b76', '#373b33');
      polygon(ctx, [[22, -12], [40, -18], [46, -4], [30, 2]], '#8a826f', '#373b33');
      rubble(ctx, [[-10, 22, 10], [4, 30, 7], [50, 26, 8], [-30, 24, 6], [12, -30, 7]], '#9a917b');
    },
  },
  // Dungeon pieces. Walls are two feet thick and as long as two or four squares of five feet, so they line up on the grid.
  'dungeon-wall': {
    label: 'Wall', category: 'Dungeon', width: 2 * SQUARE, height: WALL,
    draw(ctx) {
      stoneWall(ctx, -SQUARE, -WALL / 2, 2 * SQUARE, WALL);
    },
  },
  'dungeon-wall-long': {
    label: 'Long wall', category: 'Dungeon', width: 4 * SQUARE, height: WALL,
    draw(ctx) {
      stoneWall(ctx, -2 * SQUARE, -WALL / 2, 4 * SQUARE, WALL);
    },
  },
  'dungeon-wall-door': {
    label: 'Wall with a door', category: 'Dungeon', width: 2 * SQUARE, height: WALL + 4,
    draw(ctx) {
      stoneWall(ctx, -SQUARE, -WALL / 2, SQUARE - 15, WALL);
      stoneWall(ctx, 15, -WALL / 2, SQUARE - 15, WALL);
      // The threshold and the door, closed, with its iron bands.
      rect(ctx, -15, -WALL / 2, 30, WALL, '#4a4840');
      rect(ctx, -15, -4, 30, 8, '#33251a');
      rect(ctx, -14, -3, 28, 6, '#8a6a45');
      rect(ctx, -14, -3, 28, 2, '#a5825a');
      for (const x of [-8, 6]) rect(ctx, x, -4, 2, 8, '#55585a');
      circle(ctx, 11, 0, 1.6, '#c9a85a');
    },
  },
  'dungeon-wall-open-door': {
    label: 'Wall with an open door', category: 'Dungeon', width: 2 * SQUARE, height: WALL / 2 + 32,
    draw(ctx) {
      ctx.translate(0, -(32 - WALL / 2) / 2);
      stoneWall(ctx, -SQUARE, -WALL / 2, SQUARE - 15, WALL);
      stoneWall(ctx, 15, -WALL / 2, SQUARE - 15, WALL);
      rect(ctx, -15, -WALL / 2, 30, WALL, '#4a4840');
      // The door swung into the room, and the arc it sweeps.
      ctx.beginPath();
      ctx.arc(-15, 0, 30, 0, Math.PI / 2);
      ctx.strokeStyle = '#8a887c';
      ctx.lineWidth = 0.8;
      ctx.setLineDash([3, 3]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.lineWidth = 2;
      rect(ctx, -18, 0, 7, 31, '#33251a');
      rect(ctx, -17, 1, 5, 29, '#8a6a45');
      rect(ctx, -17, 1, 2, 29, '#a5825a');
      for (const y of [7, 22]) rect(ctx, -18, y, 7, 2, '#55585a');
    },
  },
  'dungeon-wall-arch': {
    label: 'Wall with an opening', category: 'Dungeon', width: 2 * SQUARE, height: WALL + 6,
    draw(ctx) {
      stoneWall(ctx, -SQUARE, -WALL / 2, SQUARE - 17, WALL);
      stoneWall(ctx, 17, -WALL / 2, SQUARE - 17, WALL);
      rect(ctx, -17, -WALL / 2, 34, WALL, '#4a4840');
      // The jambs stand out from the wall.
      for (const x of [-22, 14]) {
        rect(ctx, x, -WALL / 2 - 3, 8, WALL + 6, masonry.light);
        ctx.strokeStyle = masonry.edge;
        ctx.lineWidth = 1.5;
        ctx.strokeRect(x, -WALL / 2 - 3, 8, WALL + 6);
        ctx.lineWidth = 2;
      }
    },
  },
  'dungeon-wall-bars': {
    label: 'Wall with a grate', category: 'Dungeon', width: 2 * SQUARE, height: WALL,
    draw(ctx) {
      stoneWall(ctx, -SQUARE, -WALL / 2, SQUARE - 17, WALL);
      stoneWall(ctx, 17, -WALL / 2, SQUARE - 17, WALL);
      rect(ctx, -17, -WALL / 2, 34, WALL, '#3a3933');
      rect(ctx, -17, -1.5, 34, 3, '#2b2c2d');
      for (let x = -14; x <= 14; x += 5.6) {
        circle(ctx, x, 0, 2.2, '#1f2021');
        circle(ctx, x - 0.4, -0.4, 1.2, '#8e9396');
      }
    },
  },
  'dungeon-corner': {
    label: 'Wall corner', category: 'Dungeon', width: SQUARE + WALL, height: SQUARE + WALL,
    hit: ([x, y]) => y <= -(SQUARE + WALL) / 2 + WALL || x <= -(SQUARE + WALL) / 2 + WALL,
    draw(ctx) {
      const half = (SQUARE + WALL) / 2;
      stoneWall(ctx, -half, -half + WALL, WALL, SQUARE);
      stoneWall(ctx, -half + WALL, -half, SQUARE, WALL);
      // The corner stone ties both walls.
      rect(ctx, -half, -half, WALL, WALL, masonry.light);
      ctx.strokeStyle = masonry.edge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-half, -half, WALL, WALL);
      ctx.lineWidth = 2;
    },
  },
  'dungeon-t-wall': {
    label: 'Wall junction', category: 'Dungeon', width: 2 * SQUARE, height: SQUARE + WALL,
    hit: ([x, y]) => y <= -(SQUARE + WALL) / 2 + WALL || Math.abs(x) <= WALL / 2,
    draw(ctx) {
      const top = -(SQUARE + WALL) / 2;
      stoneWall(ctx, -WALL / 2, top + WALL, WALL, SQUARE);
      stoneWall(ctx, -SQUARE, top, 2 * SQUARE, WALL);
    },
  },
  'dungeon-cross-wall': {
    label: 'Wall crossing', category: 'Dungeon', width: 2 * SQUARE, height: 2 * SQUARE,
    hit: ([x, y]) => Math.abs(x) <= WALL / 2 || Math.abs(y) <= WALL / 2,
    draw(ctx) {
      stoneWall(ctx, -WALL / 2, -SQUARE, WALL, 2 * SQUARE);
      stoneWall(ctx, -SQUARE, -WALL / 2, 2 * SQUARE, WALL);
      rect(ctx, -WALL / 2, -WALL / 2, WALL, WALL, masonry.light);
    },
  },
  'bearing-wall': {
    label: 'Load-bearing wall', category: 'Dungeon', width: 2 * SQUARE, height: SQUARE,
    draw(ctx) {
      // A thick wall, five feet deep: nothing gets through it. Hatched as the solid parts of a plan.
      rect(ctx, -SQUARE, -SQUARE / 2, 2 * SQUARE, SQUARE, '#5b594f');
      ctx.save();
      ctx.beginPath();
      ctx.rect(-SQUARE, -SQUARE / 2, 2 * SQUARE, SQUARE);
      ctx.clip();
      for (let x = -3 * SQUARE; x < 2 * SQUARE; x += 9) line(ctx, [[x, SQUARE / 2], [x + SQUARE, -SQUARE / 2]], '#3f3e37', 1.5);
      ctx.restore();
      ctx.strokeStyle = masonry.light;
      ctx.lineWidth = 3;
      ctx.strokeRect(-SQUARE + 1.5, -SQUARE / 2 + 1.5, 2 * SQUARE - 3, SQUARE - 3);
      ctx.strokeStyle = masonry.edge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-SQUARE, -SQUARE / 2, 2 * SQUARE, SQUARE);
      ctx.lineWidth = 2;
    },
  },
  'solid-block': {
    label: 'Solid block', category: 'Dungeon', width: 2 * SQUARE, height: 2 * SQUARE,
    draw(ctx) {
      // Ten feet of solid stone, to fill what is not room or corridor.
      rect(ctx, -SQUARE, -SQUARE, 2 * SQUARE, 2 * SQUARE, '#4d4b43');
      ctx.save();
      ctx.beginPath();
      ctx.rect(-SQUARE, -SQUARE, 2 * SQUARE, 2 * SQUARE);
      ctx.clip();
      for (let x = -4 * SQUARE; x < 2 * SQUARE; x += 9) line(ctx, [[x, SQUARE], [x + 2 * SQUARE, -SQUARE]], '#36352f', 1.5);
      ctx.restore();
      ctx.strokeStyle = masonry.edge;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(-SQUARE, -SQUARE, 2 * SQUARE, 2 * SQUARE);
      ctx.lineWidth = 2;
    },
  },
  pillar: {
    label: 'Pillar', category: 'Dungeon', width: SQUARE, height: SQUARE,
    draw(ctx) {
      rect(ctx, -SQUARE / 2 + 3, -SQUARE / 2 + 3, SQUARE, SQUARE, '#12161380');
      rect(ctx, -SQUARE / 2, -SQUARE / 2, SQUARE, SQUARE, masonry.edge);
      rect(ctx, -SQUARE / 2 + 1.5, -SQUARE / 2 + 1.5, SQUARE - 3, SQUARE - 3, masonry.fill);
      rect(ctx, -SQUARE / 2 + 6, -SQUARE / 2 + 6, SQUARE - 12, SQUARE - 12, masonry.light);
      line(ctx, [[-SQUARE / 2 + 1.5, -SQUARE / 2 + 1.5], [-SQUARE / 2 + 6, -SQUARE / 2 + 6]], masonry.joint, 1);
      line(ctx, [[SQUARE / 2 - 1.5, -SQUARE / 2 + 1.5], [SQUARE / 2 - 6, -SQUARE / 2 + 6]], masonry.joint, 1);
      line(ctx, [[-SQUARE / 2 + 1.5, SQUARE / 2 - 1.5], [-SQUARE / 2 + 6, SQUARE / 2 - 6]], masonry.joint, 1);
      line(ctx, [[SQUARE / 2 - 1.5, SQUARE / 2 - 1.5], [SQUARE / 2 - 6, SQUARE / 2 - 6]], masonry.joint, 1);
    },
  },
  'round-pillar': {
    label: 'Column', category: 'Dungeon', width: 30, height: 30, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 3, 3, 14, '#12161380');
      circle(ctx, 0, 0, 15, masonry.edge);
      circle(ctx, 0, 0, 13.5, masonry.fill);
      circle(ctx, 0, 0, 9.5, masonry.light);
      circle(ctx, -2, -2, 5, '#b3b0a3');
    },
  },
  'dungeon-floor': {
    label: 'Flagstone floor', category: 'Dungeon', width: 4 * SQUARE, height: 4 * SQUARE,
    draw(ctx) {
      // Twenty feet of flagstones, one slab to each square; put it under the walls.
      rect(ctx, -2 * SQUARE, -2 * SQUARE, 4 * SQUARE, 4 * SQUARE, '#5f5d52');
      const shades = ['#66645a', '#5a584e', '#62605a', '#6b695e'];
      for (let row = 0; row < 4; row++) {
        for (let column = 0; column < 4; column++) {
          rect(ctx, -2 * SQUARE + column * SQUARE + 1, -2 * SQUARE + row * SQUARE + 1, SQUARE - 2, SQUARE - 2,
            shades[(row * 3 + column * 5) % shades.length]);
        }
      }
      line(ctx, [[-50, -76], [-40, -52], [-58, -40]], '#45443c', 1);
      line(ctx, [[20, 30], [38, 44], [34, 70]], '#45443c', 1);
    },
  },
  'dungeon-stairs': {
    label: 'Stairs', category: 'Dungeon', width: 2 * SQUARE, height: 2 * SQUARE,
    draw(ctx) {
      rect(ctx, -SQUARE, -SQUARE, 2 * SQUARE, 2 * SQUARE, '#2e2d28');
      // Steps going down towards the upper side, each one darker.
      const steps = 7;
      for (let i = 0; i < steps; i++) {
        const y = SQUARE - ((i + 1) * 2 * SQUARE) / steps;
        const shade = 116 - i * 12;
        rect(ctx, -SQUARE + 3, y, 2 * SQUARE - 6, (2 * SQUARE) / steps - 1.5, `rgb(${shade}, ${shade - 2}, ${shade - 12})`);
      }
      for (const x of [-SQUARE, SQUARE - 3]) rect(ctx, x, -SQUARE, 3, 2 * SQUARE, masonry.light);
      polygon(ctx, [[0, -22], [8, -8], [3, -8], [3, 18], [-3, 18], [-3, -8], [-8, -8]], '#d8cfbb');
    },
  },
  'cave-wall': {
    label: 'Cave wall', category: 'Dungeon', width: 166, height: 52,
    draw(ctx) {
      rockMass(ctx, [[-82, -8], [-66, -22], [-44, -17], [-26, -25], [-4, -18], [14, -24], [36, -15], [58, -22],
        [82, -10], [78, 8], [60, 20], [38, 14], [18, 24], [-6, 17], [-28, 25], [-50, 16], [-70, 22], [-80, 10]],
      [[[-52, -10], [-40, 2], [-46, 12]], [[8, -14], [16, 0], [6, 12]], [[50, -12], [44, 4]]]);
    },
  },
  'cave-wall-bend': {
    label: 'Cave wall bend', category: 'Dungeon', width: 150, height: 150,
    hit: ([x, y]) => {
      const radius = Math.hypot(x + 68, y + 68);
      return radius >= 82 && radius <= 146;
    },
    draw(ctx) {
      ctx.translate(-68, -68);
      rockMass(ctx, raggedArc(92, 134, 0.04, Math.PI / 2 - 0.04, 11),
        [[[112, 20], [124, 34], [116, 50]], [[70, 82], [86, 88], [84, 104]], [[24, 104], [38, 118]]]);
    },
  },
  'cave-rock': {
    label: 'Rock mass', category: 'Dungeon', width: 150, height: 118, hit: 'ellipse',
    draw(ctx) {
      rockMass(ctx, [[-72, -6], [-58, -34], [-34, -44], [-14, -56], [16, -50], [40, -54], [62, -32], [74, -6],
        [66, 22], [46, 38], [28, 56], [-2, 50], [-28, 57], [-52, 40], [-70, 22]],
      [[[-40, -24], [-22, -8], [-30, 14], [-12, 30]], [[-22, -8], [6, -16], [26, -4]], [[26, -4], [30, 22], [48, 26]],
        [[6, -16], [12, -38]]]);
    },
  },
  'cave-floor': {
    label: 'Cave floor', category: 'Dungeon', width: 250, height: 196, hit: 'ellipse',
    draw(ctx) {
      // Bare earth and gravel with a ragged edge, to lay under a cavern.
      polygon(ctx, [[-122, -10], [-108, -52], [-76, -70], [-52, -94], [-10, -86], [26, -96], [62, -78], [98, -70],
        [112, -34], [124, 2], [106, 36], [96, 70], [58, 82], [26, 96], [-14, 86], [-50, 94], [-82, 70], [-110, 50]],
      '#514a3c');
      polygon(ctx, [[-104, -8], [-92, -44], [-64, -58], [-44, -78], [-8, -72], [24, -80], [54, -64], [84, -56],
        [96, -28], [106, 2], [90, 30], [82, 58], [50, 68], [22, 80], [-12, 72], [-42, 78], [-70, 58], [-94, 42]],
      '#5d5545');
      for (const [x, y, r] of [[-60, -30, 3], [-20, 10, 2.5], [30, -40, 3], [60, 20, 2.5], [-40, 44, 3], [10, 50, 2],
        [70, -20, 2], [-80, 10, 2], [0, -50, 2.5], [44, 46, 3], [-10, -16, 2]] as const) circle(ctx, x, y, r, '#7a715d');
      line(ctx, [[-70, -6], [-40, 4], [-20, -10], [10, 2]], '#463f33', 1.2);
      line(ctx, [[30, 14], [56, 4], [80, 12]], '#463f33', 1.2);
    },
  },
  stalagmite: {
    label: 'Stalagmite', category: 'Dungeon', width: 34, height: 34, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 3, 4, 14, '#12161380');
      polygon(ctx, [[-16, 2], [-10, -12], [2, -17], [14, -9], [17, 4], [9, 15], [-6, 16]], caveRock.fill, caveRock.edge);
      polygon(ctx, [[-10, 1], [-6, -8], [2, -11], [9, -5], [10, 3], [5, 9], [-4, 10]], caveRock.light);
      polygon(ctx, [[-4, 0], [-1, -5], [3, -4], [5, 1], [2, 5], [-2, 4]], '#8a8573');
      circle(ctx, 0, 0, 1.6, '#c2bca6');
    },
  },
  // Furniture, seen from above and close to its real size: a foot is 7.62 units.
  bed: {
    label: 'Bed', category: 'Furniture', width: 32, height: 56,
    draw(ctx) {
      rect(ctx, -13, -25, 30, 54, '#12161380');
      rect(ctx, -16, -28, 32, 56, '#4a3626');
      rect(ctx, -14, -24, 28, 50, '#d8cfbb');
      // Blanket, folded back under the pillow.
      rect(ctx, -14, -8, 28, 34, '#7d3b34');
      rect(ctx, -14, -8, 28, 5, '#a85a4c');
      line(ctx, [[-14, 8], [14, 8]], '#693029', 1);
      line(ctx, [[-14, 18], [14, 18]], '#693029', 1);
      polygon(ctx, [[-10, -22], [10, -22], [11, -12], [-11, -12]], '#f0e9d8', '#a39a85');
      rect(ctx, -16, -28, 32, 4, '#6b4f36');
    },
  },
  'double-bed': {
    label: 'Double bed', category: 'Furniture', width: 52, height: 60,
    draw(ctx) {
      rect(ctx, -23, -27, 50, 58, '#12161380');
      rect(ctx, -26, -30, 52, 60, '#4a3626');
      rect(ctx, -24, -25, 48, 53, '#d8cfbb');
      rect(ctx, -24, -8, 48, 36, '#34506b');
      rect(ctx, -24, -8, 48, 6, '#5d7f9c');
      // A fur thrown over the foot of the bed.
      polygon(ctx, [[-24, 12], [24, 9], [24, 28], [-24, 28]], '#6b5a44');
      line(ctx, [[-24, 12], [24, 9]], '#8a765a', 1.5);
      for (const x of [-12, 12]) polygon(ctx, [[x - 9, -23], [x + 9, -23], [x + 10, -12], [x - 10, -12]], '#f0e9d8', '#a39a85');
      rect(ctx, -26, -30, 52, 5, '#6b4f36');
      for (const x of [-26, 22]) rect(ctx, x, -31, 4, 7, '#33251a');
    },
  },
  wardrobe: {
    label: 'Wardrobe', category: 'Furniture', width: 50, height: 22,
    draw(ctx) {
      rect(ctx, -22, -8, 48, 21, '#12161380');
      rect(ctx, -25, -11, 50, 22, '#3c2b1e');
      rect(ctx, -23, -9, 46, 18, '#6b4c32');
      rect(ctx, -23, -9, 46, 4, '#86623f');
      line(ctx, [[0, -9], [0, 9]], '#3c2b1e', 1.5);
      // The doors open towards the front edge.
      rect(ctx, -25, 7, 50, 4, '#59402b');
      circle(ctx, -3, 9, 1.6, '#c9a85a');
      circle(ctx, 3, 9, 1.6, '#c9a85a');
    },
  },
  chest: {
    label: 'Chest', category: 'Furniture', width: 30, height: 20,
    draw(ctx) {
      rect(ctx, -13, -8, 29, 20, '#12161380');
      rect(ctx, -15, -10, 30, 20, '#3a2a1c');
      rect(ctx, -13, -8, 26, 16, '#7a5836');
      rect(ctx, -13, -8, 26, 5, '#946d45');
      for (const x of [-8, 6]) rect(ctx, x, -10, 3, 20, '#55585a');
      rect(ctx, -2, 4, 4, 6, '#c9a85a');
      circle(ctx, 0, 7, 1, '#3a2a1c');
    },
  },
  table: {
    label: 'Table', category: 'Furniture', width: 58, height: 32,
    draw(ctx) {
      rect(ctx, -26, -13, 56, 32, '#12161380');
      rect(ctx, -29, -16, 58, 32, '#4a3626');
      rect(ctx, -27, -14, 54, 28, '#8a6a45');
      for (const y of [-7, 0, 7]) line(ctx, [[-27, y], [27, y]], '#735637', 1);
      // A plate, a mug and a loaf left on it.
      circle(ctx, -14, -3, 5, '#cfc7b3');
      circle(ctx, -14, -3, 3, '#b7ae98');
      circle(ctx, 2, 6, 2.6, '#5d5f5b');
      circle(ctx, 2, 6, 1.4, '#7b4a2e');
      ctx.beginPath();
      ctx.ellipse(15, -4, 6, 3.5, 0.4, 0, Math.PI * 2);
      ctx.fillStyle = '#b98a4e';
      ctx.fill();
    },
  },
  'round-table': {
    label: 'Round table', category: 'Furniture', width: 40, height: 40, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 3, 3, 19, '#12161380');
      circle(ctx, 0, 0, 20, '#4a3626');
      circle(ctx, 0, 0, 18, '#8a6a45');
      for (const x of [-9, 0, 9]) line(ctx, [[x, -Math.sqrt(324 - x * x)], [x, Math.sqrt(324 - x * x)]], '#735637', 1);
      // A candle in its holder.
      circle(ctx, 0, 0, 4.5, '#5d5f5b');
      circle(ctx, 0, 0, 2.4, '#e9dfc4');
      circle(ctx, 0, 0, 1.1, '#f1bb65');
    },
  },
  chair: {
    label: 'Chair', category: 'Furniture', width: 18, height: 19,
    draw(ctx) {
      rect(ctx, -7, -7, 17, 18, '#12161380');
      rect(ctx, -8, -6, 16, 15, '#4a3626');
      rect(ctx, -6.5, -4, 13, 11.5, '#94714a');
      rect(ctx, -9, -9.5, 18, 4.5, '#33251a');
      rect(ctx, -8, -9, 16, 2, '#6b4f36');
    },
  },
  stool: {
    label: 'Stool', category: 'Furniture', width: 14, height: 14, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 1.5, 1.5, 6.5, '#12161380');
      circle(ctx, 0, 0, 7, '#4a3626');
      circle(ctx, 0, 0, 5.5, '#94714a');
      circle(ctx, 0, 0, 2, '#7d5d3c');
    },
  },
  bench: {
    label: 'Bench', category: 'Furniture', width: 54, height: 14,
    draw(ctx) {
      rect(ctx, -25, -5, 53, 14, '#12161380');
      rect(ctx, -27, -7, 54, 14, '#4a3626');
      rect(ctx, -25.5, -5.5, 51, 11, '#8a6a45');
      line(ctx, [[-25, 0], [25, 0]], '#735637', 1);
      for (const x of [-20, 20]) rect(ctx, x - 1.5, -7, 3, 14, '#5f4630');
    },
  },
  bookshelf: {
    label: 'Bookshelf', category: 'Furniture', width: 56, height: 18,
    draw(ctx) {
      rect(ctx, -25, -6, 54, 18, '#12161380');
      rect(ctx, -28, -9, 56, 18, '#3c2b1e');
      rect(ctx, -26, -7, 52, 14, '#2a1f17');
      // The backs of the books, seen from above.
      const colors = ['#7d3b34', '#34506b', '#5b6b3a', '#8a6a45', '#5a3c5e', '#9a8a5a', '#40564f'];
      let x = -25;
      for (let i = 0; x < 23; i++) {
        const width = 2.5 + (i * 7) % 3;
        const depth = 9 + (i * 5) % 4;
        rect(ctx, x, 6 - depth, width, depth, colors[i % colors.length]);
        x += width + 0.6;
      }
      rect(ctx, -28, 6, 56, 3, '#59402b');
    },
  },
  desk: {
    label: 'Desk', category: 'Furniture', width: 46, height: 26,
    draw(ctx) {
      rect(ctx, -20, -10, 44, 26, '#12161380');
      rect(ctx, -23, -13, 46, 26, '#3c2b1e');
      rect(ctx, -21, -11, 42, 22, '#6f5035');
      rect(ctx, -21, -11, 42, 4, '#59402b');
      // An open book, a sheet of parchment, the inkwell and its quill.
      polygon(ctx, [[-16, -4], [-7, -5], [-7, 7], [-16, 8]], '#e9dfc4', '#8a7f68');
      polygon(ctx, [[-7, -5], [2, -4], [2, 8], [-7, 7]], '#f0e9d8', '#8a7f68');
      for (const y of [-1, 2, 5]) line(ctx, [[-14, y], [-9, y - 0.5]], '#8a7f68', 0.7);
      polygon(ctx, [[7, -2], [17, -4], [19, 7], [9, 9]], '#dccfa8');
      circle(ctx, 15, -7, 2.4, '#1d1b1a');
      line(ctx, [[15, -7], [21, -12]], '#e9dfc4', 1.2);
    },
  },
  fireplace: {
    label: 'Fireplace', category: 'Furniture', width: 52, height: 28,
    draw(ctx) {
      // Stone surround against the wall, open to the room on the lower side.
      polygon(ctx, [[-26, -14], [26, -14], [26, 14], [16, 14], [16, -2], [-16, -2], [-16, 14], [-26, 14]],
        '#7d7c70', '#3b3e38');
      for (const x of [-13, 0, 13]) line(ctx, [[x, -14], [x, -2]], '#55564d', 1);
      for (const x of [-21, 21]) line(ctx, [[x - 5, 4], [x + 5, 4]], '#55564d', 1);
      rect(ctx, -16, -2, 32, 14, '#1d1a17');
      line(ctx, [[-11, 8], [11, 3]], '#5a4332', 4);
      line(ctx, [[-10, 2], [10, 9]], '#4a3626', 4);
      polygon(ctx, [[-7, 8], [-6, -1], [-2, 3], [2, -4], [6, 3], [8, 9], [0, 11]], '#d57a39');
      polygon(ctx, [[-3, 8], [0, 1], [2, 4], [4, 8], [0, 10]], '#f1bb65');
      rect(ctx, -20, 12, 40, 2, '#5d5f5b');
    },
  },
  rug: {
    label: 'Rug', category: 'Furniture', width: 78, height: 50,
    draw(ctx) {
      for (let x = -36; x <= 36; x += 4) {
        line(ctx, [[x, -25], [x, -21]], '#d8c79a', 1);
        line(ctx, [[x, 21], [x, 25]], '#d8c79a', 1);
      }
      rect(ctx, -38, -22, 76, 44, '#7a2f2c');
      rect(ctx, -34, -18, 68, 36, '#c9a85a');
      rect(ctx, -32, -16, 64, 32, '#8f3a33');
      polygon(ctx, [[0, -13], [22, 0], [0, 13], [-22, 0]], '#c9a85a');
      polygon(ctx, [[0, -9], [15, 0], [0, 9], [-15, 0]], '#34506b');
      polygon(ctx, [[0, -4], [7, 0], [0, 4], [-7, 0]], '#d8c79a');
      for (const [x, y] of [[-26, -11], [26, -11], [-26, 11], [26, 11]] as const) {
        polygon(ctx, [[x, y - 3], [x + 3, y], [x, y + 3], [x - 3, y]], '#c9a85a');
      }
    },
  },
  counter: {
    label: 'Counter', category: 'Furniture', width: 92, height: 22,
    draw(ctx) {
      rect(ctx, -43, -8, 90, 22, '#12161380');
      rect(ctx, -46, -11, 92, 22, '#3c2b1e');
      rect(ctx, -44, -9, 88, 18, '#7a5836');
      rect(ctx, -44, -9, 88, 4, '#946d45');
      for (const x of [-22, 0, 22]) line(ctx, [[x, -9], [x, 9]], '#5f4630', 1);
      // Mugs, a jug and a small keg at one end.
      for (const [x, y] of [[-30, 1], [-12, 3], [9, 0]] as const) {
        circle(ctx, x, y, 2.8, '#5d5f5b');
        circle(ctx, x, y, 1.6, '#7b4a2e');
      }
      circle(ctx, -3, -3, 3.6, '#a8a08c');
      circle(ctx, -3, -3, 2, '#3f2a1e');
      rect(ctx, 28, -7, 13, 14, '#6b4c32');
      for (const x of [31, 37]) rect(ctx, x, -7, 1.5, 14, '#55585a');
    },
  },
  'tree-stump': {
    label: 'Tree stump', category: 'Nature', width: 46, height: 46, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 3, 4, 21, '#121814a0');
      polygon(ctx, [[-22, -4], [-15, -17], [-2, -22], [13, -18], [22, -5], [20, 10], [9, 21], [-8, 21], [-20, 11]],
        '#4d3b2a', '#2c2219');
      circle(ctx, 0, 0, 16, '#b3945f');
      for (const radius of [5, 10, 14]) {
        ctx.beginPath();
        ctx.arc(-1, 1, radius, 0, Math.PI * 2);
        ctx.strokeStyle = '#86683f';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      line(ctx, [[-1, 1], [11, -9]], '#6b5232', 1.2);
    },
  },
  'old-stump': {
    label: 'Old stump', category: 'Nature', width: 78, height: 74, hit: 'ellipse',
    draw(ctx) {
      // Roots spreading over the ground.
      polygon(ctx, [[-38, -6], [-22, -16], [-14, -34], [0, -24], [16, -36], [22, -18], [38, -10], [26, 4], [36, 22],
        [16, 20], [6, 36], [-8, 22], [-28, 30], [-24, 10]], '#43352a', '#271f18');
      circle(ctx, 0, -1, 22, '#5a4735');
      // The cut is hollow and rotten on one side; moss grows on the other.
      circle(ctx, 0, -1, 18, '#a58a5c');
      polygon(ctx, [[-4, -8], [8, -12], [14, -2], [8, 9], [-3, 7], [-8, 0]], '#2a2119');
      for (const radius of [13, 16]) {
        ctx.beginPath();
        ctx.arc(0, -1, radius, 2.2, 5.2);
        ctx.strokeStyle = '#7d643f';
        ctx.lineWidth = 1.2;
        ctx.stroke();
      }
      ctx.lineWidth = 2;
      polygon(ctx, [[-20, -6], [-12, -16], [-6, -14], [-13, -3], [-12, 8], [-18, 6]], '#5f7a45');
      circle(ctx, 22, 12, 5, '#6d8a4f');
      circle(ctx, -22, 20, 4, '#5f7a45');
    },
  },
  bush: {
    label: 'Bush', category: 'Nature', width: 66, height: 60, hit: 'ellipse',
    draw(ctx) {
      for (const [x, y, r] of [[4, 6, 26]] as const) circle(ctx, x, y, r, '#121d16a0');
      for (const [x, y, r] of [[-13, 4, 17], [12, 6, 17], [0, -10, 18], [-2, 10, 15]] as const) {
        circle(ctx, x, y, r + 2, '#22392a');
        circle(ctx, x, y, r, '#35553a');
      }
      for (const [x, y, r] of [[-15, -1, 8], [8, -14, 9], [14, 2, 7], [-3, 6, 8]] as const) circle(ctx, x, y, r, '#4f7448');
      for (const [x, y] of [[-17, -3], [6, -17], [15, 0], [-5, 4]] as const) circle(ctx, x, y, 3.5, '#739657');
    },
  },
  'flowering-bush': {
    label: 'Flowering bush', category: 'Nature', width: 72, height: 66, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 4, 6, 29, '#121d16a0');
      for (const [x, y, r] of [[-15, 3, 18], [14, 7, 18], [2, -12, 19], [-3, 13, 16], [18, -8, 13]] as const) {
        circle(ctx, x, y, r + 2, '#263f2b');
        circle(ctx, x, y, r, '#3d6340');
      }
      for (const [x, y, r] of [[-16, -2, 9], [5, -15, 10], [15, 5, 8], [-4, 10, 8]] as const) circle(ctx, x, y, r, '#57824f');
      for (const [x, y, color] of [[-20, -6, '#e8d7e0'], [-9, 2, '#d98aa8'], [3, -20, '#e8d7e0'], [10, -9, '#d98aa8'],
        [20, 2, '#e8d7e0'], [12, 13, '#d98aa8'], [-6, 17, '#e8d7e0'], [-18, 12, '#d98aa8'], [22, -13, '#d98aa8'],
        [-2, -7, '#e8d7e0']] as const) {
        circle(ctx, x, y, 3.2, color);
        circle(ctx, x, y, 1.2, '#e9c85a');
      }
    },
  },
  thicket: {
    label: 'Thicket', category: 'Nature', width: 156, height: 104,
    hit: ([x, y]) => (x / 78) ** 2 + (y / 52) ** 2 <= 1,
    draw(ctx) {
      const clumps = [[-50, 8, 24], [-22, -16, 26], [10, 10, 28], [40, -14, 24], [56, 14, 20], [-20, 22, 20],
        [-58, -14, 16], [16, -28, 18]] as const;
      for (const [x, y, r] of clumps) circle(ctx, x + 5, y + 7, r, '#121d16a0');
      for (const [x, y, r] of clumps) {
        circle(ctx, x, y, r + 2, '#1f3526');
        circle(ctx, x, y, r, '#2f4c35');
      }
      for (const [x, y, r] of clumps) circle(ctx, x - r * 0.25, y - r * 0.3, r * 0.55, '#446a41');
      for (const [x, y, r] of clumps) circle(ctx, x - r * 0.35, y - r * 0.42, r * 0.22, '#6a8d52');
      // Brambles between the clumps.
      line(ctx, [[-66, 26], [-40, 34], [-8, 40], [24, 36]], '#4a3a28', 1.5);
      line(ctx, [[30, -36], [52, -30], [70, -6]], '#4a3a28', 1.5);
    },
  },
  'fallen-log': {
    label: 'Fallen log', category: 'Nature', width: 166, height: 40,
    draw(ctx) {
      polygon(ctx, [[-72, -6], [78, -9], [82, 18], [-70, 20]], '#121814a0');
      polygon(ctx, [[-76, -14], [70, -16], [74, -2], [72, 12], [-76, 14]], '#4a3828', '#2a2018');
      polygon(ctx, [[-74, -12], [70, -14], [72, -4], [-74, -2]], '#6e553b');
      for (const x of [-56, -30, -8, 20, 44]) line(ctx, [[x, -12], [x + 8, -4], [x + 2, 11]], '#33271c', 1.2);
      // A broken branch and the sawn end, with its rings.
      polygon(ctx, [[-16, -15], [-10, -15], [-2, -30], [-9, -31]], '#4a3828', '#2a2018');
      ctx.beginPath();
      ctx.ellipse(73, -2, 6, 14, 0.05, 0, Math.PI * 2);
      ctx.fillStyle = '#b3945f';
      ctx.fill();
      ctx.strokeStyle = '#2a2018';
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(73, -2, 3, 8, 0.05, 0, Math.PI * 2);
      ctx.strokeStyle = '#86683f';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.lineWidth = 2;
      polygon(ctx, [[-60, -13], [-36, -14], [-40, -6], [-58, -5]], '#5f7a45');
      circle(ctx, 30, -9, 5, '#6d8a4f');
    },
  },
  'fallen-tree': {
    label: 'Fallen tree', category: 'Nature', width: 286, height: 126,
    draw(ctx) {
      polygon(ctx, [[-96, 0], [70, -6], [74, 24], [-94, 28]], '#121814a0');
      // The root plate, torn out of the ground, and the hole it left.
      circle(ctx, -122, 12, 26, '#2e2a22');
      polygon(ctx, [[-108, -44], [-92, -30], [-88, -8], [-90, 20], [-98, 44], [-112, 52], [-118, 26], [-124, 6],
        [-116, -18], [-120, -36]], '#4c3d2d', '#271f18');
      for (const [from, to] of [[[-112, -34], [-134, -50]], [[-118, -10], [-140, -16]], [[-116, 30], [-138, 40]],
        [[-108, 46], [-120, 62]], [[-104, -40], [-106, -60]]] as const) line(ctx, [from, to], '#3d3024', 4);
      // Trunk, thinner towards the crown.
      polygon(ctx, [[-94, -16], [60, -10], [62, 8], [-94, 18]], '#4a3828', '#2a2018');
      polygon(ctx, [[-92, -14], [60, -8], [60, -2], [-92, -3]], '#6e553b');
      for (const x of [-70, -40, -10, 22, 46]) line(ctx, [[x, -12], [x + 7, -2], [x + 2, 13]], '#33271c', 1.2);
      // Branches, and what is left of the leaves.
      for (const [from, to] of [[[20, -9], [58, -44]], [[40, 8], [84, 44]], [[60, 0], [128, -6]], [[58, -4], [108, -36]],
        [[58, 6], [112, 30]], [[-6, 14], [16, 44]]] as const) {
        line(ctx, [from, to], '#2a2018', 7);
        line(ctx, [from, to], '#5a4632', 4);
      }
      for (const [x, y, r] of [[66, -48, 15], [112, -40, 17], [134, -6, 15], [118, 32, 17], [88, 48, 14], [96, -8, 13],
        [20, 48, 11]] as const) {
        circle(ctx, x, y, r + 2, '#22392acc');
        circle(ctx, x, y, r, '#3a5a3bcc');
        circle(ctx, x - 3, y - 4, r * 0.5, '#55784bcc');
      }
    },
  },
  boulder: {
    label: 'Boulder', category: 'Nature', width: 126, height: 103, hit: 'ellipse',
    draw(ctx) {
      polygon(ctx, [[-61, -12], [-43, -40], [4, -50], [55, -26], [61, 11], [33, 47], [-26, 48], [-52, 29]],
        '#575957', '#393e3a');
      polygon(ctx, [[-57, -10], [-40, -36], [3, -45], [38, -28], [5, -12], [-17, 16]], '#99938a');
      polygon(ctx, [[5, -12], [38, -28], [55, -20], [58, 12], [30, 45], [-17, 16]], '#70716b');
      polygon(ctx, [[-50, 23], [-17, 16], [25, 46], [-28, 44]], '#596848');
    },
  },
  'rock-cluster': {
    label: 'Rock cluster', category: 'Nature', width: 145, height: 104,
    draw(ctx) {
      polygon(ctx, [[-69, 5], [-51, -19], [-22, -17], [-6, 12], [-16, 40], [-53, 49], [-68, 28]], '#6b6d64', '#3b3e38');
      polygon(ctx, [[-61, 7], [-51, -15], [-25, -13], [-16, 8], [-35, 16]], '#9e9a87');
      polygon(ctx, [[-32, -26], [-13, -47], [25, -48], [49, -19], [34, 13], [-3, 21], [-26, 6]], '#73796e', '#3b3e38');
      polygon(ctx, [[-26, -25], [-12, -43], [23, -44], [38, -27], [13, -16], [-19, -10]], '#a7a58d');
      polygon(ctx, [[33, 13], [50, 1], [70, 18], [63, 42], [21, 44], [12, 26]], '#80817a', '#3b3e38');
    },
  },
  'stone-slab': {
    label: 'Stone slab', category: 'Nature', width: 154, height: 81,
    draw(ctx) {
      polygon(ctx, [[-75, -16], [-52, -39], [43, -35], [73, -12], [66, 27], [29, 39], [-61, 35]],
        '#4b4d47', '#373c36');
      polygon(ctx, [[-71, -18], [-50, -37], [42, -33], [70, -13], [60, 16], [29, 28], [-58, 26]], '#978d77');
      ctx.strokeStyle = '#5d5b50';
      ctx.beginPath();
      ctx.moveTo(-3, -33);
      ctx.lineTo(-17, -10);
      ctx.lineTo(1, 0);
      ctx.lineTo(-11, 25);
      ctx.moveTo(1, 0);
      ctx.lineTo(32, -9);
      ctx.stroke();
    },
  },
  pine: {
    label: 'Pine', category: 'Nature', width: 102, height: 102, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 6, 8, 41, '#121d16a0');
      polygon(ctx, [[0, -49], [13, -27], [32, -39], [29, -17], [50, -10], [34, 5], [46, 26], [22, 23],
        [13, 49], [0, 30], [-21, 46], [-24, 23], [-48, 20], [-34, 4], [-49, -14], [-27, -17], [-33, -38], [-13, -28]],
      '#284836', '#172f22');
      polygon(ctx, [[0, -35], [8, -15], [25, -24], [18, -6], [33, 3], [18, 12], [16, 29], [0, 17], [-18, 28],
        [-17, 10], [-34, 1], [-17, -7], [-21, -22], [-8, -16]], '#45674a');
      circle(ctx, -2, -4, 9, '#6d8259');
    },
  },
  well: {
    label: 'Well', category: 'Props', width: 94, height: 94, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 5, 6, 42, '#121814a0');
      circle(ctx, 0, 0, 42, '#858574');
      circle(ctx, 0, 0, 31, '#4d564c');
      circle(ctx, 0, 0, 25, '#29424a');
      ctx.strokeStyle = '#779393';
      ctx.beginPath();
      ctx.arc(0, 0, 16, 0.1, 1.7);
      ctx.stroke();
      ctx.fillStyle = '#68513b';
      ctx.fillRect(-42, -5, 84, 8);
      ctx.fillStyle = '#a1845b';
      ctx.fillRect(-41, -5, 82, 3);
    },
  },
  fence: {
    label: 'Fence', category: 'Props', width: 168, height: 33,
    draw(ctx) {
      ctx.fillStyle = '#181a14a0';
      ctx.fillRect(-72, -3, 153, 11);
      ctx.fillStyle = '#7c603e';
      ctx.fillRect(-76, -7, 152, 10);
      ctx.fillStyle = '#a18458';
      ctx.fillRect(-76, -7, 152, 3);
      for (const x of [-76, -40, -4, 32, 68]) {
        ctx.fillStyle = '#4d3827';
        ctx.fillRect(x - 6, -14, 12, 28);
        ctx.fillStyle = '#a1885e';
        ctx.fillRect(x - 4, -12, 8, 18);
      }
    },
  },
  campfire: {
    label: 'Campfire', category: 'Props', width: 80, height: 80, hit: 'ellipse',
    draw(ctx) {
      circle(ctx, 0, 0, 31, '#46392c');
      for (let i = 0; i < 8; i++) {
        const angle = i * Math.PI / 4;
        circle(ctx, 30 * Math.cos(angle), 30 * Math.sin(angle), 7, '#847c69');
      }
      ctx.strokeStyle = '#96714e';
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(-17, -12);
      ctx.lineTo(16, 13);
      ctx.moveTo(13, -16);
      ctx.lineTo(-14, 16);
      ctx.stroke();
      polygon(ctx, [[-14, 4], [-13, -13], [-5, -8], [5, -24], [13, -10], [15, 7], [5, 14], [-6, 14]], '#d57a39');
      polygon(ctx, [[-7, 6], [0, -8], [3, -1], [7, -6], [8, 6], [3, 10], [-3, 10]], '#f1bb65');
    },
  },
  tent: {
    label: 'Tent', category: 'Props', width: 132, height: 122,
    draw(ctx) {
      polygon(ctx, [[-56, -41], [40, -52], [64, 46], [-43, 58]], '#111a14a0');
      polygon(ctx, [[-58, -45], [45, -49], [57, 45], [-56, 49], [-66, 4]], '#b6a075', '#5b503b');
      polygon(ctx, [[-58, -45], [45, -49], [47, -2], [-55, 4], [-66, 4]], '#d6c092');
      polygon(ctx, [[-55, 4], [47, -2], [57, 45], [-56, 49]], '#9e895f');
      ctx.strokeStyle = '#6e5f42';
      ctx.beginPath();
      ctx.moveTo(-65, 4);
      ctx.lineTo(48, -2);
      ctx.stroke();
      polygon(ctx, [[-19, 47], [0, 11], [15, 46]], '#5c513e');
    },
  },
} satisfies Record<string, SceneryModel>;
