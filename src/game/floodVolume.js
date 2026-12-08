import { solidAt } from './terrain.js';
import { terrainRevision } from './pondVolume.js';

const authored = new WeakMap();
const changed = new WeakMap();

function buildGeometry(level, zone, cuts) {
  const { platforms } = level.definition;
  const { height } = level;
  const width = zone.right - zone.left;
  const rows = new Uint16Array(height);
  const columns = Array.from({ length: width }, (_, i) => {
    const x = zone.left + i;
    const layers = platforms.filter(p => p.start <= x && p.end > x);
    const runs = [];
    let air = null;
    for (let y = zone.rise?.to ?? zone.surface; y <= height; y++) {
      const open = y < height && !solidAt(null, x, y, layers,
        cuts ? level.craters : [], cuts ? level.shafts : [], height, cuts ? level.tunnels : []);
      if (open) {
        rows[y]++;
        air ??= y;
      } else if (air !== null) {
        runs.push([air, y]);
        air = null;
      }
    }
    return runs;
  });
  const capacity = new Uint32Array(height + 1);
  for (let y = height - 1; y >= 0; y--) capacity[y] = capacity[y + 1] + rows[y];
  return { columns, capacity };
}

function original(level, zone) {
  let map = authored.get(level.definition);
  if (!map) authored.set(level.definition, map = new Map());
  if (!map.has(zone)) map.set(zone, buildGeometry(level, zone, false));
  return map.get(zone);
}

// Rising reservoirs are fed with enough water for each new horizontal row of
// the authored chamber. Cuts only change the available space, not the supply.
export function floodVolume(level, zone, scheduledSurface) {
  const base = original(level, zone);
  const cutting = level.craters.length || level.shafts.length || level.tunnels.length;
  let live = base;
  if (cutting) {
    const revision = terrainRevision(level);
    let zones = changed.get(level);
    if (!zones) changed.set(level, zones = new Map());
    let cached = zones.get(zone);
    if (cached?.revision !== revision) {
      cached = { revision, geometry: buildGeometry(level, zone, true) };
      zones.set(zone, cached);
    }
    live = cached.geometry;
  }
  const volume = base.capacity[scheduledSurface] ?? 0;
  let top = level.height;
  while (top > 0 && live.capacity[top - 1] <= volume) top--;
  const available = top > 0 ? live.capacity[top - 1] - live.capacity[top] : 0;
  const weight = available ? (volume - live.capacity[top]) / available : 0;
  const surface = top - weight;
  return { columns: live.columns, surface, volume, overflow: Math.max(0, volume - live.capacity[0]) };
}

export function* wetRuns(flood, i) {
  for (const [from, to] of flood.columns[i] ?? []) {
    const top = Math.max(from, flood.surface);
    if (top < to) yield [top, to, top === flood.surface];
  }
}
