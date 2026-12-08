import { AIR, ROCK, WATER, moveLiquid, settleLiquid, liquidFingerprint, levelWaterfallPool } from './liquidMotion.js';
import { solidAt } from './terrain.js';
import { terrainRevision, suppliedWater, volumePond } from './pondVolume.js';
import { floodVolume, wetRuns } from './floodVolume.js';

const worlds = new WeakMap();
const geometry = new WeakMap();

export function scheduledLine({ surface, rise }, tick) {
  if (!rise) return surface;
  const elapsed = Math.max(0, tick - rise.startTick);
  const trickle = rise.trickle ? Math.min(rise.trickle.pixels, Math.floor(tick / rise.trickle.ticksPerPixel)) : 0;
  const risePixels = Math.max(trickle, Math.floor(elapsed / rise.ticksPerPixel));
  return Math.max(rise.to, surface - risePixels);
}

function terrain(level, cells) {
  const { platforms } = level.definition;
  const { width, height, craters, shafts, tunnels } = level;
  const stride = width + 2;
  for (let x = 0; x < width; x++) {
    const layers = platforms.filter(p => p.start <= x && p.end > x);
    for (let y = 0; y < height; y++) {
      const i = (y + 1) * stride + x + 1;
      if (solidAt(null, x, y, layers, craters, shafts, height, tunnels)) {
        // Terrain is only removed at runtime: covered cells do not hold water.
        cells[i] = ROCK;
      } else if (cells[i] === ROCK) cells[i] = AIR;
    }
  }
}

function template(level) {
  let base = geometry.get(level.definition);
  if (base) return base;
  const width = level.width + 2, height = level.height + 2;
  const cells = new Uint8Array(width * height).fill(ROCK);
  const initial = { ...level, craters: [], shafts: [], tunnels: [], tick: 0 };
  terrain(initial, cells);
  const plans = level.definition.water.map(zone => {
    const all = [];
    if (zone.volume !== undefined) {
      const { floors } = volumePond(initial, zone);
      for (let y = level.height - 1; y >= 0; y--) {
        const row = [];
        for (let x = zone.left; x < zone.right; x++) {
          const i = (y + 1) * width + x + 1;
          if (y < floors[x - zone.left] && cells[i] === AIR) row.push(i);
        }
        all.push(...row);
      }
    } else {
      const maximal = floodVolume(initial, zone, zone.rise?.to ?? zone.surface);
      const rows = new Map();
      for (let x = zone.left; x < zone.right; x++) {
        for (const [top, bottom] of wetRuns(maximal, x - zone.left)) {
          for (let y = Math.ceil(top); y < bottom; y++) {
            if (!rows.has(y)) rows.set(y, []);
            rows.get(y).push((y + 1) * width + x + 1);
          }
        }
      }
      for (const y of [...rows.keys()].sort((a, b) => b - a)) all.push(...rows.get(y));
    }
    const target = tick => zone.volume !== undefined ? suppliedWater(zone, tick)
      : floodVolume(initial, zone, scheduledLine(zone, tick)).volume;
    return { zone, all, target };
  });
  base = { cells, width, height, plans };
  geometry.set(level.definition, base);
  return base;
}

// Take complete rows first; a partial row keeps whole cells and spaces them
// across the row. The count used for drawing is the count used for wading.
function layout(plan, amount, width) {
  if (amount >= plan.all.length || !amount) return plan.all.slice(0, amount);
  const row = Math.floor(plan.all[amount - 1] / width);
  let a = amount - 1, b = amount;
  while (a > 0 && Math.floor(plan.all[a - 1] / width) === row) a--;
  while (b < plan.all.length && Math.floor(plan.all[b] / width) === row) b++;
  const n = amount - a;
  return [...plan.all.slice(0, a), ...Array.from({ length: n },
    (_, j) => plan.all[a + Math.floor((j + .5) * (b - a) / n)])];
}

function create(level) {
  const base = template(level);
  const state = { ...base, cells: base.cells.slice(), tick: 0, min: Infinity, max: -1,
    last: -1, revision: '0', active: false, initial: 0, injected: 0, drained: 0, updated: true,
    settling: false, path: [], history: new Set(),
    sources: base.plans.map(plan => ({ ...plan, targetVolume: plan.target(0), pending: 0 })) };
  for (const key of ['before', 'arrived', 'verticalVacancy', 'fed', 'corners', 'sideVacancy', 'diagonalDeparture']) {
    state[key] = new Uint8Array(base.cells.length);
  }
  for (const plan of state.sources) {
    for (const i of layout(plan, plan.targetVolume, state.width)) if (place(state, i)) state.initial++;
  }
  worlds.set(level, state);
  return state;
}
function place(state, i) {
  if (state.cells[i] !== AIR) return false;
  state.cells[i] = WATER;
  state.min = Math.min(state.min, i);
  state.max = Math.max(state.max, i);
  state.updated = true;
  return true;
}
function wake(state) {
  state.active = true;
  state.settling = false;
  state.path = [];
  state.history.clear();
}

function feed(state, plan, tick) {
  const next = plan.target(tick);
  if (next !== plan.targetVolume) {
    plan.pending += Math.max(0, next - plan.targetVolume);
    plan.targetVolume = next;
  }
  if (!plan.pending) return;
  if (plan.zone.waterfall) {
    const { x, top, width } = plan.zone.waterfall;
    for (let dx = -1; dx < width - 1 && plan.pending; dx++) {
      if (!place(state, (top + 1) * state.width + x + dx + 1)) continue;
      plan.pending--;
      state.injected++;
      wake(state);
    }
    return;
  }

  // The authored rising sheet feeds its chamber along its open cross-section.
  // Never replace rock or overwrite a particle. Blocked feed remains pending.
  const targets = layout(plan, next, state.width);
  for (let j = targets.length - 1; j >= 0 && plan.pending; j--) {
    if (!place(state, targets[j])) continue;
    plan.pending--;
    state.injected++;
    if (state.revision !== '0') wake(state);
  }
}

// Exchange happens only at occupied outlet cells and empty inlet cells.
function feedInlets(state, inlets, tick) {
  let added = 0;
  for (const { x, y, width, interval } of inlets ?? []) {
    if (!tick || tick % interval) continue;
    const start = (y + 1) * state.width + x + 1;
    for (let dx = 0; dx < width; dx++) if (place(state, start + dx)) added++;
  }
  if (added) {
    state.injected += added;
    // A continuous feed is already scheduled to move; don't reset the
    // stall detector every time a new particle arrives.
    if (!state.active) wake(state);
    state.settling = false;
    state.path = [];
  }
}

function drainOutlets(state, outlets) {
  let removed = 0;
  for (const { x, y, width } of outlets ?? []) {
    const start = (y + 1) * state.width + x + 1;
    for (let i = start; i < start + width; i++) {
      if (state.cells[i] !== WATER) continue;
      state.cells[i] = AIR;
      removed++;
    }
  }
  if (removed) {
    state.drained += removed;
    state.path = [];
  }
  return removed;
}

export function pixelWater(level) {
  if (!level.definition.pixelWater || !level.definition.water?.length) return null;
  const state = worlds.get(level) ?? create(level);
  const rev = terrainRevision(level);
  if (state.revision !== rev) {
    terrain(level, state.cells);
    state.revision = rev;
    wake(state);
  }
  if (state.last !== level.tick) {
    state.last = level.tick;
    for (const plan of state.sources) feed(state, plan, level.tick);
    // 30 fluid steps/s while the game remains at 60 Hz. Static pools cost
    // nothing per frame; a real opening or an inlet wakes the grid.
    const steps = level.definition.liquidSteps ?? (level.tick % 2 === 0 ? 1 : 0);
    feedInlets(state, level.definition.liquidInlets, level.tick);
    for (let i = 0; state.active && i < steps; i++) {
      let moved = 0;
      if (!state.settling) {
        const key = liquidFingerprint(state);
        if (!state.history.has(key)) {
          state.history.add(key);
          moved = moveLiquid(state);
        }
        if (!moved) state.settling = true;
      }
      if (state.settling) moved = settleLiquid(state);
      for (const { zone } of state.sources) if (zone.waterfall) moved += levelWaterfallPool(state, zone);
      moved += drainOutlets(state, level.definition.liquidOutlets);
      state.active = moved > 0;
      state.updated ||= moved > 0;
    }
  }
  return state;
}

export function waterRuns(state) {
  if (!state.updated) return state.runs;
  const { cells, width, height } = state;
  state.runs = Array.from({ length: width - 2 }, (_, x) => {
    const runs = [];
    for (let y = 0; y < height - 2;) {
      const i = (y + 1) * width + x + 1;
      if (cells[i] !== WATER) { y++; continue; }
      const top = y++;
      while (cells[(y + 1) * width + x + 1] === WATER) y++;
      runs.push([top, y, cells[i - width] === AIR]);
    }
    return runs;
  });
  state.updated = false;
  return state.runs;
}
