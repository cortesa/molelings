import layout from './amigaAtlas.json';

const { cell: CELL, columns, rows, actions: CONFIG } = layout;

export function amigaFrame(agent, tick, work = 0) {
  const config = CONFIG[agent.role];
  if (!config) return null;
  const { row, frames: count, cadence, source } = config;
  const frame = agent.role === 'build'
    ? Math.max(0, Math.min(count - 1, Math.floor(work * count)))
    : Math.floor(tick / cadence + agent.id) % count;
  const offset = agent.dir === -1 && source.length === 2 ? count : 0;
  return { sx: (offset + frame) * CELL, sy: row * CELL,
    dx: Math.floor(agent.x) - CELL / 2, dy: Math.floor(agent.y) - CELL };
}

let atlas;
if (import.meta.env.VITE_ENABLE_AMIGA_SPRITES === '1' && typeof Image !== 'undefined') {
  atlas = new Image();
  atlas.src = `${import.meta.env.BASE_URL}private-sprites/amiga.png`;
}

export function paintAmigaLemming(ctx, agent, tick, work) {
  if (!atlas?.complete || atlas.naturalWidth !== columns * CELL || atlas.naturalHeight !== rows * CELL || typeof ctx.drawImage !== 'function') return false;
  const frame = amigaFrame(agent, tick, work);
  if (!frame) return false;
  const { sx, sy, dx, dy } = frame;
  ctx.drawImage(atlas, sx, sy, CELL, CELL, dx, dy, CELL, CELL);
  return true;
}
