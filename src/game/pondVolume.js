import { surfaceAt } from './terrain.js';

const cache = new WeakMap();

// Each logical water pixel occupies one free cell. Fill from the deepest row
// upwards. Any incomplete last row spreads outwards from the source.
export function settleWater(floors, volume, origin = (floors.length - 1) / 2) {
  const tops = floors.map(() => null);
  const order = floors.map((_, x) => x).sort((a, b) => Math.abs(a - origin) - Math.abs(b - origin) || a - b);
  let remaining = Math.max(0, Math.floor(volume));
  let filled = 0;
  for (let y = Math.max(0, ...floors) - 1; y >= 0 && remaining; y--) {
    for (const x of order) {
      if (floors[x] <= y) continue;
      tops[x] = y;
      filled++;
      if (--remaining === 0) break;
    }
  }
  return { tops, filled, overflow: remaining };
}

export function suppliedWater(zone, tick) {
  const feed = zone.feed;
  const incoming = feed ? Math.min(feed.amount, Math.max(0, Math.floor((tick - (feed.startTick ?? 0)) / feed.ticksPerPixel))) : 0;
  return zone.volume + incoming;
}

export function volumePond(level, zone) {
  const volume = suppliedWater(zone, level.tick);
  const { craters, shafts, height, tunnels } = level;
  const { platforms } = level.definition;
  let ponds = cache.get(level);
  if (!ponds) cache.set(level, ponds = new Map());
  const old = ponds.get(zone);
  const revision = [
    craters.length,
    ...shafts.flatMap(s => [s.left, s.right, s.bottom]),
    ...tunnels.flatMap(t => [t.left, t.right, t.lastCut]),
  ].join(':');
  if (old?.volume === volume && old.revision === revision) return old;
  const floors = old?.revision === revision ? old.floors : Array.from({ length: zone.right - zone.left }, (_, dx) => {
    return surfaceAt(null, zone.left + dx, platforms, craters, shafts, zone.surface, height, tunnels) ?? height;
  });
  const result = { ...settleWater(floors, volume, (zone.origin ?? (zone.left + zone.right - 1) / 2) - zone.left),
    floors, volume, revision };
  ponds.set(zone, result);
  return result;
}
