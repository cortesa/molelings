import { EXIT, GAP, GROUND_Y, PLATFORMS } from './terrain.js';

const ROCK = ['#35120c', '#51200e', '#69220d', '#84310c', '#a23f10', '#c45313', '#df7119', '#ec8b26', '#f5ad3e'];
const cache = new WeakMap();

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

function createCaveRaster(width, height, land, seed) {
  const floor = Array(width).fill(Infinity);
  for (const { start, end, y } of land) for (let x = start; x < end; x++) floor[x] = y;
  const roof = Array.from(floor, (_, x) => {
    const jagged = noise(x, 2, 13, seed) * 11 + noise(x, 3, 5, seed + 5) * 11;
    const overhang = 9 * Math.exp(-((x - 250) ** 2) / 620) + 10 * Math.exp(-((x - 76) ** 2) / 270);
    return 3 + Math.floor(jagged + overhang);
  });

  function pixel(x, y) {
    const floorDepth = y - floor[x];
    const roofDepth = roof[x] - y;
    const side = Math.min(x, width - 1 - x);
    const wall = side < 2 + Math.floor(noise(y, x, 12, seed + 1) * 7);
    if (floorDepth >= 0 || roofDepth >= 0 || wall) {
      const lighting = floorDepth >= 0
        ? 1.05 - Math.min(1.75, floorDepth / 23)
        : Math.min(0.65, roofDepth / 13) - (roofDepth < 3 ? 0.8 : 0);
      if (floorDepth >= 0 && floorDepth <= 1 + Math.floor(hash(x, 4, seed) * 2)) {
        return ['#405018', '#596b1b', '#788626', '#8e9530'][Math.floor(hash(x, y, seed + 2) * 4)];
      }
      const broad = noise(x, y, 16, seed);
      const medium = noise(x, y, 6, seed + 2);
      const fine = noise(x, y, 2, seed + 7);
      const grain = hash(x, y, seed + 9);
      const light = 0.45 + broad * 4 + medium * 2.4 + fine * 1.65 + grain * 1.35 + lighting;
      return ROCK[Math.max(0, Math.min(ROCK.length - 1, Math.floor(light)))];
    }
    if (roofDepth < 0 && roofDepth > -3) return '#2b100b';
    if (side < 14 && noise(y, x, 8, seed + 10) > .67) return '#130b0a';
    return '#080707';
  }

  return { roof, pixel };
}

function drawCave(rect, width, height, land, seed) {
  const { roof, pixel } = createCaveRaster(width, height, land, seed);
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

  for (let x = GAP[0]; x < GAP[1]; x++) {
    rect(hash(x, 149, seed) > .5 ? '#74280f' : '#4b1a0d', x, height - 4, 1, 4);
    if (x % 3 === 0) rect('#a84416', x, height - 4, 1, 1);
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

export function paintPortals(rect, tick) {
  // A small timber-and-bronze hatch leaves the spawn point visible below it.
  const entrance = GROUND_Y - 9;
  rect('#59200d', 14, entrance - 16, 26, 11);
  rect('#c76826', 15, entrance - 16, 24, 2);
  rect('#eab45b', 16, entrance - 15, 22, 1);
  rect('#183238', 19, entrance - 13, 16, 6);
  rect('#3a666f', 20, entrance - 12, 14, 2);
  rect('#070a0a', 21, entrance - 8, 12, 3);
  for (const x of [15, 37]) {
    rect('#8c3d1c', x, entrance - 14, 3, 15);
    rect('#c56528', x, entrance - 13, 1, 13);
    rect('#442017', x + 2, entrance - 11, 1, 11);
  }
  rect('#725036', 19, entrance - 7, 2, 2);
  rect('#725036', 33, entrance - 7, 2, 2);

  const x = EXIT.x + 2, y = EXIT.y;
  // Carved stone arch and a small lit passage.
  rect('#36272b', x - 11, y - 14, 22, 14);
  rect('#4e4642', x - 9, y - 17, 18, 15);
  rect('#887363', x - 6, y - 19, 12, 3);
  rect('#a58c77', x - 4, y - 20, 8, 1);
  rect('#153230', x - 5, y - 13, 10, 13);
  rect('#2b6460', x - 4, y - 13, 8, 3);
  rect('#694e2d', x - 5, y - 3, 10, 3);
  rect('#d48639', x - 3, y - 1, 6, 1);
  for (const side of [-1, 1]) {
    const stone = side < 0 ? x - 11 : x + 6;
    rect('#655146', stone, y - 11, 5, 5);
    rect('#3d322c', stone, y - 6, 5, 1);
    rect('#766152', stone, y - 5, 5, 4);
    const torch = x + side * 13;
    rect('#5c3a21', torch, y - 12, 1, 8);
    rect('#aa4a1b', torch - 1, y - 15, 3, 4);
    rect('#f1a335', torch, y - 17 - (Math.floor(tick / 13 + side + 1) % 2), 1, 5);
    rect('#ffe185', torch, y - 13, 1, 2);
  }
}
