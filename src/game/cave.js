import { EXIT, GROUND_Y, PLATFORMS } from './terrain.js';
import { paintSpawnHatch } from './hatchArt.js';
import { FLOODED_THEME, basaltPixel } from './art/flooded.js';
import { BASALT, isProtected } from './materials.js';
import { CRYSTAL_HATCH_COLORS, paintCrystalExit } from './art/crystalPortal.js';
import { CRYSTAL_THEME, crystalPixel } from './art/crystal.js';
import { createBackdrop } from './art/caveBackdrop.js';
import { hash, noise } from './art/noise.js';
import { exitOpening } from './rescue.js';
import { paintPortalLights } from './art/portalLights.js';
import { WIDTH, HEIGHT } from './world.js';

const ROCK = ['#35120c', '#51200e', '#69220d', '#84310c', '#a23f10', '#c45313', '#df7119', '#ec8b26', '#f5ad3e'];
const CAVE_THEME = { rock: ROCK, moss: ['#405018', '#596b1b', '#788626', '#8e9530'], shade: '#2b100b' };
const cache = new WeakMap();
const ROCK_PIXEL = 2;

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
    if (left.end !== right.start || left.continuous || right.continuous || Math.abs(left.y - right.y) < 8) continue;
    add(left.end, left.y < right.y ? -1 : 1, 34, Math.max(left.y, right.y));
  }
  if (land[0]?.bottom !== undefined) {
    add(land[0].start, 1, 71);
    add(land.at(-1).end, -1, 82);
  }
  return { edges, gaps };
}

function createCaveRaster(width, height, land, seed, theme, includeRoof = true) {
  const columns = Array.from({ length: width }, () => []);
  for (const layer of land) for (let x = layer.start; x < layer.end; x++) columns[x].push(layer);
  for (const col of columns) col.sort((a, b) => a.y - b.y);
  const floors = land.filter(p => p.bottom === undefined);
  if (floors.some(p => p.continuous)) floors.sort((a, b) => a.start - b.start);
  const { edges: floorFaces, gaps } = cliffFaces(floors, seed);
  const { edges: shelfFaces } = cliffFaces(land.filter(p => p.bottom !== undefined), seed + 18);
  // The flooded world can wet any bank after excavation. A decorative
  // cutback there exposes backdrop where the liquid still meets solid rock.
  // Keep the authored terrain mask exact; retain cliff edges for shading/moss.
  const exactCliffs = theme === FLOODED_THEME;
  const roof = includeRoof ? Array.from({ length: width }, (_, col) => {
    const x = col - col % ROCK_PIXEL;
    const jagged = noise(x, 2, 13, seed) * 11 + noise(x, 3, 5, seed + 5) * 11;
    const overhang = 9 * Math.exp(-((x - 250) ** 2) / 620) + 10 * Math.exp(-((x - 76) ** 2) / 270);
    return 4 + Math.floor((jagged + overhang) / ROCK_PIXEL) * ROCK_PIXEL;
  }) : [];

  function pixel(x, y) {
    const vein = columns[x].find(p => isProtected(p) && y >= p.y && y < (p.bottom ?? height));
    if (vein) return vein.material === BASALT ? basaltPixel(x, y, vein, seed) : crystalPixel(x, y, vein, seed);
    const edgeFor = layer => (layer.bottom === undefined ? floorFaces : shelfFaces).get(x);
    const ground = columns[x].find(layer => {
      if (y < layer.y || y >= (layer.bottom ?? height)) return false;
      const cliff = edgeFor(layer);
      return exactCliffs || !cliff || y >= cliff.base ||
        cliff.distance >= cliffInset(y - cliff.y, cliff.seed, layer.bottom !== undefined);
    });
    const cliff = ground && edgeFor(ground);
    const floorDepth = ground ? y - ground.y : -Infinity;
    const roofDepth = includeRoof ? roof[x] - y : -Infinity;
    if (floorDepth >= 0 || roofDepth >= 0) {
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
        return theme.moss[Math.floor(hash(x, y, seed + 2) * 4)];
      }
      const broad = noise(lx, ly, 20, seed);
      const medium = noise(lx, ly, 8, seed + 2);
      const fine = noise(lx, ly, 4, seed + 7);
      const grain = hash(lx / ROCK_PIXEL, ly / ROCK_PIXEL, seed + 9);
      const underside = ground?.bottom !== undefined ? Math.max(0, 3 - (ground.bottom - y)) * .45 : 0;
      const light = 0.45 - underside + broad * 4 + medium * 2.4 + fine * 1.65 + grain * 1.35 + lighting;
      return theme.rock[Math.max(0, Math.min(theme.rock.length - 1, Math.floor(light)))];
    }
    if (roofDepth < 0 && roofDepth > -3) return theme.shade;
    return null;
  }

  return { roof, pixel, gaps };
}

function drawRaster(rect, pixel, left, top, width, height) {
  const right = left + width;
  for (let y = top; y < top + height; y++) {
    for (let x = left; x < right;) {
      const color = pixel(x, y);
      let end = x + 1;
      while (end < right && pixel(end, y) === color) end++;
      if (color) rect(color, x, y, end - x, 1);
      x = end;
    }
  }
}

function drawRock(rect, width, height, land, seed, theme) {
  const { roof, pixel, gaps } = createCaveRaster(width, height, land, seed, theme);
  drawRaster(rect, pixel, 0, 0, width, height);

  // Hanging tendrils emerge only from the decorative roof, never the walkable paths.
  for (let i = 0; i < Math.min(16, Math.floor((width - 10) / 18)); i++) {
    const x = 15 + i * 18 + Math.floor(hash(i, 2, seed) * 9);
    const y = roof[x] - 1;
    const length = 2 + Math.floor(hash(i, 8, seed) * 10);
    const shades = theme === CAVE_THEME
      ? (i % 4 === 0 ? ['#6b2b13', '#38190c'] : ['#596819', '#303c0d'])
      : ['#345775', '#19263e'];
    rect(shades[0], x, y, 1, length);
    rect(shades[1], x + (i % 2 ? 1 : -1), y + 2, 1, Math.max(1, length - 2));
    if (length > 8) rect(shades[0], x + 1, y + length - 2, 1, 3);
  }

  for (const { left, right } of gaps) for (let x = left.end - 1; x <= right.start; x++) {
    const rubble = 1 + Math.floor(hash(x, 149, seed) * 5);
    const shades = theme === CAVE_THEME ? ['#74280f', '#4b1a0d'] : ['#443c71', '#28264a'];
    rect(shades[hash(x, 151, seed) > .5 ? 0 : 1], x, height - rubble, 1, rubble);
  }
}

const painter = ctx => (color, x, y, w, h) => {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
};

function rasterCanvas(doc, width, height, draw) {
  const canvas = doc.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;
  draw(painter(ctx));
  return canvas;
}

/**
 * Draw the unchanged backdrop below the static rock. A cut exposes the same
 * backdrop pixels at the same coordinates; it never mutates either raster.
 * Return the rectangle callback used by the terrain masks.
 */
const themeFor = world => world === 'crystal' ? CRYSTAL_THEME : world === 'flooded' ? FLOODED_THEME : CAVE_THEME;

// Floating fragments need the level's rock, not its sky or decorative roof.
export function sampleLevelTerrain({ width = WIDTH, height = HEIGHT, platforms, seed, world }, depth = height) {
  return createCaveRaster(width, Math.max(height, depth), platforms, seed, themeFor(world), false).pixel;
}

export function paintCave(ctx, width, height, land = PLATFORMS, seed = 752, world = 'cave') {
  const theme = themeFor(world);
  const doc = ctx.canvas?.ownerDocument;
  if (doc && typeof ctx.drawImage === 'function') {
    let layer = cache.get(ctx);
    if (!layer || layer.width !== width || layer.height !== height || layer.land !== land || layer.seed !== seed || layer.theme !== theme) {
      const sample = createBackdrop(width, height, seed, theme.backdrop);
      const backdrop = rasterCanvas(doc, width, height, rect => drawRaster(rect, sample, 0, 0, width, height));
      const rock = rasterCanvas(doc, width, height, rect => drawRock(rect, width, height, land, seed, theme));
      layer = backdrop && rock ? { backdrop, rock, width, height, land, seed, theme } : null;
      if (layer) cache.set(ctx, layer);
    }
    if (layer) {
      ctx.drawImage(layer.backdrop, 0, 0);
      ctx.drawImage(layer.rock, 0, 0);
      return (x, y, w, h) => ctx.drawImage(layer.backdrop, x, y, w, h, x, y, w, h);
    }
  }
  const rect = painter(ctx);
  const sample = createBackdrop(width, height, seed, theme.backdrop);
  drawRaster(rect, sample, 0, 0, width, height);
  drawRock(rect, width, height, land, seed, theme);
  return (x, y, w, h) => drawRaster(rect, sample, x, y, w, h);
}

const FLOODED_PORTAL_COLORS = Object.freeze({
  '#392925': '#20353d', '#62524a': '#416c70', '#8d7561': '#639692',
  '#b19876': '#92c9b8', '#d48639': '#4ec2a3', '#63514a': '#3b6467', '#786054': '#487779',
});

const tintPortal = (rect, colors) =>
  (color, ...bounds) => rect(colors[color] ?? color, ...bounds);

export function paintPortals(rect, tick, spawn = { x: 27, y: GROUND_Y }, exit = EXIT, { exitClosed = false, hatchOpen = 1, world = 'cave' } = {}) {
  const hatch = world === 'crystal' ? tintPortal(rect, CRYSTAL_HATCH_COLORS)
    : world === 'flooded' ? tintPortal(rect, FLOODED_PORTAL_COLORS) : rect;
  paintSpawnHatch(hatch, spawn, hatchOpen);
  paintExitPortal(rect, tick, exit, { exitClosed, world });
}

export function paintExitPortal(rect, tick, exit, { exitClosed = false, world = 'cave' } = {}) {
  if (world === 'crystal') {
    paintCrystalExit(rect, tick, exit, exitClosed);
    paintPortalLights(rect, tick, exit, world);
    return;
  }
  if (world === 'flooded') rect = tintPortal(rect, FLOODED_PORTAL_COLORS);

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
    const opening = exitOpening(exit);
    rect('#1a3935', opening.left, opening.top, opening.right - opening.left, y - opening.top);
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
  paintPortalLights(rect, tick, exit, world);
}
