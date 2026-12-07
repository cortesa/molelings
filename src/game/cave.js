import { EXIT, GROUND_Y, PLATFORMS } from './terrain.js';

const ROCK = ['#35120c', '#51200e', '#69220d', '#84310c', '#a23f10', '#c45313', '#df7119', '#ec8b26', '#f5ad3e'];
const cache = new WeakMap();
const ROCK_PIXEL = 2;

function hash(x, y, seed) {
  let n = Math.imul(x + 739, 374761393) ^ Math.imul(y + 911, 668265263) ^ Math.imul(seed, 1274126177);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
}

function noise(x, y, size, seed) {
  const x0 = Math.floor(x / size), y0 = Math.floor(y / size);
  const a = x / size - x0, b = y / size - y0;
  const u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b);
  const upper = hash(x0, y0, seed) * (1 - u) + hash(x0 + 1, y0, seed) * u;
  const lower = hash(x0, y0 + 1, seed) * (1 - u) + hash(x0 + 1, y0 + 1, seed) * u;
  return upper * (1 - v) + lower * v;
}

function gapsIn(land) {
  return land.slice(1).flatMap((right, i) => {
    const left = land[i];
    return left.end < right.start ? [{ left, right }] : [];
  });
}

/** Keep a rocky nose under the rim, then chip away at its face. */
function cliffInset(depth, seed, suspended) {
  if (depth < 4) return 0;
  if (depth < 8) return 1;
  const row = 2 * Math.floor((depth - 8) / 2);
  const relief = noise(row, 0, 10, seed) * 4 + noise(row, 2, 4, seed + 2) * 2;
  const cap = suspended ? 5 : 8;
  return Math.min(cap, 1 + Math.floor((depth - 5) / 3), 1 + Math.floor(relief));
}

function cliffFaces(land, seed) {
  const edges = new Map(), gaps = gapsIn(land);
  function add(edge, direction, salt, base = Infinity) {
    const rim = direction < 0 ? edge - 1 : edge;
    const lip = land.find(p => rim >= p.start && rim < p.end);
    if (!lip) return;
    for (let distance = 0; distance < 8; distance++) {
      const col = rim + direction * distance;
      if (!land.some(p => col >= p.start && col < p.end)) break;
      if ((edges.get(col)?.distance ?? Infinity) > distance) {
        edges.set(col, { y: lip.y, distance, seed: seed + salt + edge, base });
      }
    }
  }
  for (const { left, right } of gaps) {
    add(left.end, -1, 21);
    add(right.start, 1, 45);
  }
  for (let i = 1; i < land.length; i++) {
    const left = land[i - 1], right = land[i];
    if (left.end !== right.start || Math.abs(left.y - right.y) < 8) continue;
    add(left.end, left.y < right.y ? -1 : 1, 34, Math.max(left.y, right.y));
  }
  if (land[0]?.bottom !== undefined) {
    add(land[0].start, 1, 71);
    add(land.at(-1).end, -1, 82);
  }
  return { edges, gaps };
}

function createCaveRaster(width, height, land, seed) {
  const columns = Array.from({ length: width }, () => []);
  for (const layer of land) for (let x = layer.start; x < layer.end; x++) columns[x].push(layer);
  for (const col of columns) col.sort((a, b) => a.y - b.y);
  const { edges: floorFaces, gaps } = cliffFaces(land.filter(p => p.bottom === undefined), seed);
  const { edges: shelfFaces } = cliffFaces(land.filter(p => p.bottom !== undefined), seed + 18);
  const roof = Array.from({ length: width }, (_, col) => {
    const x = col - col % ROCK_PIXEL;
    const jagged = noise(x, 2, 13, seed) * 11 + noise(x, 3, 5, seed + 5) * 11;
    const overhang = 9 * Math.exp(-((x - 250) ** 2) / 620) + 10 * Math.exp(-((x - 76) ** 2) / 270);
    return 4 + Math.floor((jagged + overhang) / ROCK_PIXEL) * ROCK_PIXEL;
  });

  function pixel(x, y) {
    const edgeFor = layer => (layer.bottom === undefined ? floorFaces : shelfFaces).get(x);
    const ground = columns[x].find(layer => {
      if (y < layer.y || y >= (layer.bottom ?? height)) return false;
      const cliff = edgeFor(layer);
      return !cliff || y >= cliff.base ||
        cliff.distance >= cliffInset(y - cliff.y, cliff.seed, layer.bottom !== undefined);
    });
    const cliff = ground && edgeFor(ground);
    const floorDepth = ground ? y - ground.y : -Infinity;
    const roofDepth = roof[x] - y;
    const side = Math.min(x, width - 1 - x);
    const wall = side < 2 + Math.floor(noise(y, x, 12, seed + 1) * 7);
    if (floorDepth >= 0 || roofDepth >= 0 || wall) {
      // Color is sampled on a coarser grid, but the mask still uses the exact level contour.
      const lx = x - x % ROCK_PIXEL, ly = y - y % ROCK_PIXEL;
      const lighting = floorDepth >= 0
        ? 1.05 - Math.min(1.75, (ly - ground.y) / 23)
        : Math.min(0.65, (roof[x] - ly) / 13) - (roof[x] - ly < 4 ? 0.8 : 0);
      if (ground?.fractured && floorDepth >= 0 && floorDepth < 10 &&
          (floorDepth < 2 || (Math.abs((x % 6) - 2) === Math.floor(floorDepth / 3)))) {
        return floorDepth < 2 ? '#f0b976' : '#572a20';
      }
      // Let grass thin into bare rock before the drop instead of outlining the lip.
      const mossLimit = cliff?.distance < 3 ? cliff.distance - 1 : 2;
      if (floorDepth >= 0 && floorDepth <= Math.min(mossLimit, 1 + Math.floor(hash(x, 4, seed) * 2))) {
        return ['#405018', '#596b1b', '#788626', '#8e9530'][Math.floor(hash(x, y, seed + 2) * 4)];
      }
      const broad = noise(lx, ly, 20, seed);
      const medium = noise(lx, ly, 8, seed + 2);
      const fine = noise(lx, ly, 4, seed + 7);
      const grain = hash(lx / ROCK_PIXEL, ly / ROCK_PIXEL, seed + 9);
      const underside = ground?.bottom !== undefined ? Math.max(0, 3 - (ground.bottom - y)) * .45 : 0;
      const light = 0.45 - underside + broad * 4 + medium * 2.4 + fine * 1.65 + grain * 1.35 + lighting;
      return ROCK[Math.max(0, Math.min(ROCK.length - 1, Math.floor(light)))];
    }
    if (roofDepth < 0 && roofDepth > -3) return '#2b100b';
    if (side < 14 && noise(y, x, 8, seed + 10) > .67) return '#130b0a';
    return '#080707';
  }

  return { roof, pixel, gaps };
}

function drawCave(rect, width, height, land, seed) {
  const { roof, pixel, gaps } = createCaveRaster(width, height, land, seed);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width;) {
      const color = pixel(x, y);
      let end = x + 1;
      while (end < width && pixel(end, y) === color) end++;
      rect(color, x, y, end - x, 1);
      x = end;
    }
  }

  // Hanging tendrils emerge only from the decorative roof, never the walkable paths.
  for (let i = 0; i < 16; i++) {
    const x = 15 + i * 18 + Math.floor(hash(i, 2, seed) * 9);
    const y = roof[x] - 1;
    const length = 2 + Math.floor(hash(i, 8, seed) * 10);
    const shades = i % 4 === 0 ? ['#6b2b13', '#38190c'] : ['#596819', '#303c0d'];
    rect(shades[0], x, y, 1, length);
    rect(shades[1], x + (i % 2 ? 1 : -1), y + 2, 1, Math.max(1, length - 2));
    if (length > 8) rect(shades[0], x + 1, y + length - 2, 1, 3);
  }

  for (const { left, right } of gaps) for (let x = left.end - 1; x <= right.start; x++) {
    const rubble = 1 + Math.floor(hash(x, 149, seed) * 5);
    rect(hash(x, 151, seed) > .5 ? '#74280f' : '#4b1a0d', x, height - rubble, 1, rubble);
  }
}

export function paintCave(ctx, width, height, land = PLATFORMS, seed = 752) {
  const doc = ctx.canvas?.ownerDocument;
  const direct = (target, color, x, y, w, h) => {
    target.fillStyle = color;
    target.fillRect(x, y, w, h);
  };
  if (!doc || typeof ctx.drawImage !== 'function') {
    drawCave((...args) => direct(ctx, ...args), width, height, land, seed);
    return;
  }
  let layer = cache.get(ctx);
  if (!layer || layer.width !== width || layer.height !== height || layer.land !== land || layer.seed !== seed) {
    const canvas = doc.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const background = canvas.getContext('2d');
    if (!background) return;
    drawCave((...args) => direct(background, ...args), width, height, land, seed);
    layer = { canvas, width, height, land, seed };
    cache.set(ctx, layer);
  }
  ctx.drawImage(layer.canvas, 0, 0);
}

function paintHatchLeaves(hatch, hingeY, opening) {
  const angle = Math.PI / 2 * opening;
  const cos = Math.cos(angle), sin = Math.sin(angle);
  const wood = ['#d2985c', '#895034', '#51261a'];
  // Inverse rotation on the logical pixel grid: the two leaves swing down
  // in opposite directions and stay attached to their outer hinges.
  for (const [hingeX, inward] of [[18, 1], [37, -1]]) {
    for (let dy = -2; dy <= 10; dy++) for (let dx = -2; dx <= 10; dx++) {
      const along = (dx + .5) * cos + (dy + .5) * sin;
      const across = (dy + .5) * cos - (dx + .5) * sin;
      if (along < 0 || along >= 9 || across < -1.5 || across >= 1.5) continue;
      const x = inward > 0 ? hingeX + dx : hingeX - dx - 1;
      const index = Math.floor(across + 1.5);
      hatch(wood[index], x, hingeY + dy, 1, 1);
    }
    hatch('#563224', hingeX - 1, hingeY - 1, 2, 2);
    hatch('#ecc170', hingeX - 1, hingeY - 1, 1, 1);
  }
}

export function paintPortals(rect, tick, spawn = { x: 27, y: GROUND_Y }, exit = EXIT, { exitClosed = false, hatchOpen = 1 } = {}) {
  // Oversized wooden hatch, centered above the same spawn point.
  const entrance = spawn.y - 9;
  const hatch = (color, x, ...bounds) => rect(color, x + spawn.x - 27, ...bounds);
  hatch('#421b15', 11, entrance - 21, 33, 17);
  hatch('#672d1c', 12, entrance - 20, 31, 14);
  hatch('#b96b33', 13, entrance - 21, 29, 3);
  hatch('#eab45b', 14, entrance - 20, 27, 1);
  hatch('#17343a', 18, entrance - 16, 19, 9);
  hatch('#398184', 19, entrance - 15, 17, 2);
  hatch('#58a89e', 20, entrance - 15, 8, 1);
  hatch('#090a0d', 19, entrance - 9, 17, 5);
  for (const column of [13, 38]) {
    hatch('#91441e', column, entrance - 18, 5, 19);
    hatch('#cf7d38', column, entrance - 17, 2, 16);
    hatch('#4e2416', column + 4, entrance - 16, 1, 16);
    hatch('#ecc170', column + 1, entrance - 14, 2, 1);
    hatch('#ecc170', column + 1, entrance - 4, 2, 1);
  }
  hatch('#65503d', 18, entrance - 8, 3, 3);
  hatch('#65503d', 34, entrance - 8, 3, 3);
  paintHatchLeaves(hatch, entrance - 4, hatchOpen);

  const x = exit.x + 2, y = exit.y;
  // Shallow chambers use the same arch with a shorter cap.
  const scale = exit.compact ? .56 : 1;
  const arch = (color, x, top, w, h) => {
    const row = y + Math.round((top - y) * scale);
    const end = y + Math.round((top + h - y) * scale);
    rect(color, x, row, w, Math.max(1, end - row));
  };
  // Taller arch, with wider voussoirs around the same exit coordinate.
  arch('#392925', x - 13, y - 17, 26, 17);
  arch('#62524a', x - 11, y - 21, 22, 19);
  arch('#8d7561', x - 8, y - 24, 16, 4);
  arch('#b19876', x - 5, y - 25, 10, 2);
  arch('#2b2729', x - 8, y - 16, 16, 16);
  if (exitClosed) {
    // The stone frame stays put; the two metal shutters cover the green interior.
    arch('#232024', x - 6, y - 15, 12, 15);
    arch('#836356', x - 5, y - 14, 5, 13);
    arch('#674c48', x + 1, y - 14, 5, 13);
    arch('#b79670', x - 5, y - 14, 10, 1);
    arch('#32262a', x, y - 13, 1, 13);
    for (const offset of [-4, 4]) {
      arch('#a48a78', x + offset, y - 12, 1, 1);
      arch('#a48a78', x + offset, y - 4, 1, 1);
    }
    arch('#3f262a', x - 2, y - 8, 5, 4);
    arch('#e88759', x - 1, y - 7, 3, 2);
  } else {
    arch('#1a3935', x - 6, y - 15, 12, 15);
    arch('#346b5f', x - 5, y - 14, 10, 3);
    arch('#58412b', x - 6, y - 4, 12, 4);
    arch('#d48639', x - 4, y - 1, 8, 1);
  }
  for (const side of [-1, 1]) {
    const stone = side < 0 ? x - 13 : x + 7;
    arch('#63514a', stone, y - 15, 6, 6);
    arch('#92765e', stone + 1, y - 14, 2, 1);
    arch('#3d312d', stone, y - 9, 6, 2);
    arch('#786054', stone, y - 7, 6, 6);
    arch('#9c8067', stone + 1, y - 6, 3, 1);
    const torch = x + side * 16;
    arch('#6e4532', torch - 1, y - 16, 2, 11);
    arch('#9d6f4a', torch, y - 14, 1, 7);
    arch('#b6501a', torch - 2, y - 19, 4, 5);
    arch('#f1a335', torch - 1, y - 21 - (Math.floor(tick / 13 + side + 1) % 2), 2, 6);
    arch('#ffe185', torch, y - 17, 1, 2);
  }
}
