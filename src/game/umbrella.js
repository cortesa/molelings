export const OPEN_AFTER = 8; // logical pixels of vertical descent
export const UMBRELLA_SPEED_FACTOR = 0.34;

export function shouldOpenUmbrella(agent, normalNext, ground) {
  if (!agent.umbrella) return false;
  const start = agent.entryFloor ?? agent.fallFrom ?? agent.y;
  const next = ground !== null && agent.y <= ground ? Math.min(normalNext, ground) : normalNext;
  return next - start > OPEN_AFTER;
}

const canopy = [
  '.....ooooo.....',
  '...oo+++++oo...',
  '..o+++***+++o..',
  '.o++*******++o.',
  'oo++oo*oo*++ooo',
  '.....o*o.......',
  '.......o.......',
  '.......oo......',
];
const colors = { o: '#47324b', '+': '#74d5bc', '*': '#d7f0bf' };
const muted = { o: '#453943', '+': '#767c74', '*': '#a5ab95' };

export function paintUmbrella(rect, x, top, dim = false) {
  const palette = dim ? muted : colors;
  for (const [dy, row] of canopy.entries()) for (let dx = 0; dx < row.length; dx++) {
    if (palette[row[dx]]) rect(palette[row[dx]], x + dx - 7, top + dy, 1, 1);
  }
}
