import { surfaceAt } from './terrain.js';

const cache = new WeakMap();

// Full rows settle bottom-up. A partial row forms a thinner layer across
// every eligible column instead of stacking whole pixels over the center.
export function settleWater(floors, volume) {
  const tops = floors.map(() => null);
  const total = Math.max(0, Math.floor(volume));
  let remaining = total;
  for (let y = Math.max(0, ...floors) - 1; y >= 0 && remaining; y--) {
    const row = [];
    for (let x = 0; x < floors.length; x++) if (floors[x] > y) row.push(x);
    const used = Math.min(row.length, remaining);
    if (!used) continue;
    const top = y + 1 - used / row.length;
    for (const x of row) tops[x] = top;
    remaining -= used;
  }
  return { tops, filled: total - remaining, overflow: remaining };
}

export function suppliedWater(zone, tick) {
  const feed = zone.feed;
  const incoming = feed ? Math.min(feed.amount, Math.max(0, Math.floor((tick - (feed.startTick ?? 0)) / feed.ticksPerPixel))) : 0;
  return zone.volume + incoming;
}

export function terrainRevision({ craters, shafts, tunnels }) {
  return [
    craters.length,
    ...shafts.flatMap(s => [s.left, s.right, s.bottom]),
    ...tunnels.flatMap(t => [t.left, t.right, t.lastCut]),
  ].join(':');
}

export function volumePond(level, zone) {
  const volume = suppliedWater(zone, level.tick);
  const { craters, shafts, height, tunnels } = level;
  const { platforms } = level.definition;
  let ponds = cache.get(level);
  if (!ponds) cache.set(level, ponds = new Map());
  const old = ponds.get(zone);
  const revision = terrainRevision(level);
  if (old?.volume === volume && old.revision === revision) return old;
  const floors = old?.revision === revision ? old.floors : Array.from({ length: zone.right - zone.left }, (_, dx) => {
    return surfaceAt(null, zone.left + dx, platforms, craters, shafts, zone.surface, height, tunnels) ?? height;
  });
  const result = { ...settleWater(floors, volume),
    floors, volume, revision };
  ponds.set(zone, result);
  return result;
}
