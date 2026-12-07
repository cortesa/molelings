const CELL = 16;
const CONFIG = {
  walk: { rows: [0, 1], count: 8, cadence: 4 },
  build: { rows: [2, 3], count: 16 },
  block: { rows: [4, 4], count: 16, cadence: 4 },
  fall: { rows: [5, 6], count: 8, cadence: 4 },
};

export function amigaFrame(agent, tick, work = 0) {
  const config = CONFIG[agent.role];
  if (!config) return null;
  const { rows, count, cadence } = config;
  const frame = agent.role === 'build'
    ? Math.max(0, Math.min(count - 1, Math.floor(work * count)))
    : Math.floor(tick / cadence + agent.id) % count;
  return { sx: frame * CELL, sy: rows[agent.dir === 1 ? 0 : 1] * CELL,
    dx: Math.floor(agent.x) - CELL / 2, dy: Math.floor(agent.y) - CELL };
}

let atlas;
if (import.meta.env.VITE_ENABLE_AMIGA_SPRITES === '1' && typeof Image !== 'undefined') {
  atlas = new Image();
  atlas.src = `${import.meta.env.BASE_URL}private-sprites/amiga.png`;
}

export function paintAmigaLemming(ctx, agent, tick, work) {
  if (!atlas?.complete || atlas.naturalWidth !== 256 || atlas.naturalHeight !== 112 || typeof ctx.drawImage !== 'function') return false;
  const frame = amigaFrame(agent, tick, work);
  if (!frame) return false;
  const { sx, sy, dx, dy } = frame;
  ctx.drawImage(atlas, sx, sy, CELL, CELL, dx, dy, CELL, CELL);
  return true;
}
