import { BLAST_TICKS, CRATER_RX, CRATER_RY, craterSpan } from './nuke.js';
import { SPRITE_HEIGHT, EXPLOSION_FRAMES } from './sprites.js';

const COUNT = {
  1: ['.#.', '##.', '.#.', '.#.', '###'],
  2: ['###', '..#', '###', '#..', '###'],
  3: ['###', '..#', '###', '..#', '###'],
};

export function cutCrater(expose, crater, width, height) {
  const ry = crater.ry ?? CRATER_RY;
  const top = Math.max(0, Math.floor(crater.y - ry));
  const bottom = Math.min(height, Math.ceil(crater.y + ry));
  for (let y = top; y < bottom; y++) {
    const span = craterSpan(crater, y);
    if (!span) continue;
    const left = Math.max(0, span[0]), right = Math.min(width, span[1]);
    if (right > left) expose(left, y, right - left, 1);
  }
}

export function paintFuse(rect, agent, tick) {
  if (agent.blastAt === undefined || agent.role === 'impact') return;
  const value = Math.max(1, Math.min(3, Math.ceil((agent.blastAt - tick) / 60)));
  const x = Math.floor(agent.x) - 1, y = Math.floor(agent.y) - SPRITE_HEIGHT - 9;
  rect('#2b1410', x - 1, y - 1, 5, 7);
  for (const [dy, row] of COUNT[value].entries()) for (let dx = 0; dx < row.length; dx++) {
    if (row[dx] === '#') rect('#ffcf77', x + dx, y + dy, 1, 1);
  }
}

const grainColors = ['#d98d49', '#bb5927', '#86604c', '#ecb46c', '#f7d598'];

export function paintBlast(rect, crater, tick) {
  const age = tick - crater.tick;
  if (age < 0 || age >= BLAST_TICKS) return;
  const frame = EXPLOSION_FRAMES[Math.floor(age / 4)];
  for (const { color, x, y } of frame ?? []) rect(color, crater.x - 6 + x, crater.y - 7 + y, 1, 1);
  const spreadX = (crater.rx ?? CRATER_RX) / CRATER_RX;
  const spreadY = (crater.ry ?? CRATER_RY) / CRATER_RY;
  const grains = Math.round(32 * spreadY);
  for (let i = 0; i < grains; i++) {
    const angle = i * 2.39996323 + crater.id * .61;
    const speed = .36 + ((11 * i + 13 * crater.id) % 17) / 7;
    const life = 18 + ((7 * i) % 20);
    if (age >= life) continue;
    const vx = Math.cos(angle) * speed;
    const vy = Math.sin(angle) * speed - .57;
    const x = crater.x + age * vx * spreadX;
    const y = crater.y + (age * vy + .045 * age * age) * spreadY;
    const size = i % 5 === 0 && age < 13 ? 2 : 1;
    rect(grainColors[(i + crater.id) % grainColors.length], x, y, size, size);
  }
}
