export const sceneryCategories = ['Buildings', 'Nature', 'Props'] as const;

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
    label: 'Ruined house', category: 'Buildings', width: 214, height: 152,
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
