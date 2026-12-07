export const SPRITE_WIDTH = 13;
export const SPRITE_HEIGHT = 15;
const CENTER = Math.floor(SPRITE_WIDTH / 2);
const PALETTE = {
  g: '#53ba43', h: '#a3f277', d: '#275c2a',
  p: '#e29b75', s: '#ffcb9c', e: '#1b2130',
  b: '#3764da', l: '#7fa7ec', n: '#273891',
  w: '#e2e9ea', q: '#aeb2b6', o: '#db8e48',
};

function cell(draw) {
  const pixels = Array(SPRITE_WIDTH * SPRITE_HEIGHT).fill(null);
  const put = (c, x, y, w = 1, h = 1) => {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) {
      if (i >= 0 && i < SPRITE_WIDTH && j >= 0 && j < SPRITE_HEIGHT) pixels[j * SPRITE_WIDTH + i] = PALETTE[c];
    }
  };
  draw(put);
  return pixels.flatMap((color, i) => color ? [{ color, x: i % SPRITE_WIDTH, y: Math.floor(i / SPRITE_WIDTH) }] : []);
}

function head(put, x, y, alarm = false) {
  put('d', x + 1, y + 1, 6, 4);
  put('g', x + 1, y, 5, 3);
  put('h', x + 2, y, 4);
  put('g', x, y + 2, 2, 3);
  put('g', x + 6, y + 1, 1, 2);
  put('s', x + 3, y + 3, 4, 3);
  put('p', x + 3, y + 5, 4);
  put('s', x + 7, y + 4);
  put('e', x + 6, y + 3);
  if (alarm) put('e', x + 6, y + 5);
}

function torso(put, x, y, belt = false) {
  put('n', x, y + 1, 5, 5);
  put('b', x + 1, y, 4, 5);
  put('l', x + 2, y, 2);
  if (belt) put('o', x + 1, y + 3, 4);
}

function leg(put, x, knee, sole, far = false) {
  put(far ? 'n' : 'b', x, knee, 2, sole - knee);
  put(far ? 'l' : 'w', x, sole, 3, 1);
}

const walk = [
  { bob: 0, legs: [[3, 11, 14], [8, 11, 13]], arm: [8, 8] },
  { bob: -1, legs: [[5, 10, 14], [7, 11, 12]], arm: [7, 8] },
  { bob: 0, legs: [[8, 11, 14], [3, 11, 13]], arm: [4, 8] },
  { bob: -1, legs: [[7, 10, 14], [5, 11, 12]], arm: [6, 8] },
].map(({ bob, legs, arm }) => cell(put => {
  leg(put, ...legs[0], true);
  leg(put, ...legs[1]);
  torso(put, 4, 6 + bob);
  head(put, 2, 1 + bob);
  put('l', arm[0], arm[1], 2, 2);
  put('s', arm[0] + 1, arm[1] + 2, 2);
}));

const build = [
  { head: [2, 1], body: [4, 6], arm: [8, 7], slab: [9, 6] },
  { head: [3, 2], body: [4, 7], arm: [8, 8], slab: [9, 8] },
  { head: [4, 3], body: [5, 8], arm: [9, 10], slab: [9, 12] },
  { head: [3, 2], body: [4, 7], arm: [8, 9] },
].map(pose => cell(put => {
  leg(put, 4, 11, 14, true);
  leg(put, 7, 11, 14);
  torso(put, ...pose.body, true);
  head(put, ...pose.head);
  put('l', ...pose.arm, 3, 2);
  put('s', pose.arm[0] + 2, pose.arm[1] + 1, 2, 1);
  if (pose.slab) put('q', ...pose.slab, 4, 1);
}));

const block = [0, 1].map(breath => cell(put => {
  leg(put, 3, 11, 14, true);
  leg(put, 8, 11, 14);
  torso(put, 4, 6 + breath, true);
  put('l', 2, 7 + breath, 9, 2);
  put('s', 0, 6 + breath, 3, 2);
  put('s', 10, 6 + breath, 3, 2);
  head(put, 2, 1 + breath);
}));

const fall = [0, 1].map(flail => cell(put => {
  leg(put, 3 + flail, 11, 14, true);
  leg(put, 8 - flail, 10, 13);
  torso(put, 4, 6);
  put('l', 2, 4 + flail, 2, 5);
  put('l', 9, 5 - flail, 2, 4);
  put('s', 1, 3 + flail, 2, 2);
  put('s', 10, 4 - flail, 2, 2);
  head(put, 2, 1, true);
}));

export const SPRITE_SHEETS = { walk, build, block, fall };

export function spriteFrame(role, tick, id, work = 0) {
  const frames = SPRITE_SHEETS[role] ?? walk;
  if (role === 'build') return frames[Math.max(0, Math.min(frames.length - 1, Math.floor(work * frames.length)))];
  const cadence = role === 'block' ? 22 : role === 'fall' ? 5 : 6;
  return frames[Math.floor(tick / cadence + id) % frames.length];
}

export function paintLemming(rect, agent, tick, work) {
  const left = Math.floor(agent.x) - CENTER;
  const top = Math.floor(agent.y) - SPRITE_HEIGHT;
  for (const { color, x, y } of spriteFrame(agent.role, tick, agent.id, work)) {
    const column = agent.dir === 1 ? x : SPRITE_WIDTH - 1 - x;
    rect(color, left + column, top + y, 1, 1);
  }
}
