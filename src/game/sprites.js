import { SPRITE_WIDTH, SPRITE_HEIGHT } from './geometry.js';
export { SPRITE_WIDTH, SPRITE_HEIGHT } from './geometry.js';
const CENTER = Math.floor(SPRITE_WIDTH / 2);

// Cave explorer palette. Each pose is drawn on the same foot-anchored grid.
const PALETTE = {
  rim: '#714329', amber: '#ec9c37', gold: '#ffd080',
  lamp: '#a4ffea', lens: '#508d8b',
  fur: '#715369', muzzle: '#e5b093', nose: '#f38983', eye: '#241724',
  deep: '#53335d', plum: '#8f569a', lilac: '#c387c1',
  glove: '#eccab3', sole: '#9b6655', cuff: '#d88752',
  rock: '#aeb2b6', edge: '#e0dfe0', flash: '#fff3bb', spark: '#ec822f', soot: '#82513c',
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
  // The wide, asymmetric hard hat and projecting lamp make the silhouette readable.
  put('rim', x, y + 3, 10);
  put('amber', x + 1, y + 1, 8, 2);
  put('amber', x + 3, y, 4);
  put('gold', x + 2, y + 1, 5);
  put('lens', x + 8, y + 1, 2, 2);
  put('lamp', x + 9, y + 1, 2, 2);
  put('fur', x + 2, y + 4, 6, 3);
  put('muzzle', x + 5, y + 5, 4, 2);
  put('eye', x + 7, y + 4);
  put('nose', x + 9, y + 5);
  if (alarm) put('eye', x + 7, y + 6);
}

function body(put, x, y, toolBelt = false) {
  put('deep', x, y + 1, 6, 5);
  put('plum', x + 1, y, 4, 5);
  put('lilac', x + 2, y + 1, 2, 2);
  put('fur', x - 2, y + 4, 3);
  if (toolBelt) put('gold', x + 3, y + 4);
}

function boot(put, x, ankle, y, far = false) {
  if (y > ankle) put(far ? 'deep' : 'plum', x, ankle, 2, y - ankle);
  put(far ? 'sole' : 'cuff', x, y, 3);
}

const walk = [
  { bob: 0, back: [2, 11, 14], front: [8, 11, 13], hand: [8, 8] },
  { bob: -1, back: [4, 11, 14], front: [7, 11, 12], hand: [7, 8] },
  { bob: 0, back: [7, 11, 14], front: [3, 11, 13], hand: [4, 8] },
  { bob: -1, back: [6, 11, 14], front: [5, 11, 12], hand: [6, 8] },
].map(({ bob, back, front, hand }) => cell(put => {
  boot(put, ...back, true);
  boot(put, ...front);
  body(put, 4, 6 + bob);
  head(put, 1, 1 + bob);
  put('lilac', hand[0], hand[1], 2, 2);
  put('glove', hand[0] + 1, hand[1] + 2, 2);
}));

const build = [
  { face: [1, 1], body: [4, 6], hand: [9, 8], plate: [9, 7] },
  { face: [1, 2], body: [4, 7], hand: [10, 9], plate: [9, 10] },
  { face: [2, 3], body: [4, 8], hand: [10, 11], plate: [9, 13] },
  { face: [1, 2], body: [4, 7], hand: [8, 10] },
].map(pose => cell(put => {
  boot(put, 4, 11, 14, true);
  boot(put, 7, 11, 14);
  body(put, ...pose.body, true);
  head(put, ...pose.face);
  put('lilac', pose.hand[0] - 2, pose.hand[1] - 1, 3, 2);
  put('glove', ...pose.hand, 2);
  if (pose.plate) put('rock', ...pose.plate, 4);
}));

const block = ['right', 'center', 'left'].flatMap(look => [0, 1].map(bob => cell(put => {
  boot(put, 2, 11, 14, true);
  boot(put, 8, 11, 14);
  const upper = (color, x, y, w, h) => put(color, x, y + bob, w, h);
  body(upper, 4, 6, true);
  upper('lilac', 1, 8, 11, 2);
  upper('glove', 0, 7, 2, 3);
  upper('glove', 11, 7, 2, 3);
  // Upper body bobs one pixel; the turn only changes the helmet and face.
  if (look === 'right') head(upper, 1, 1);
  else if (look === 'left') {
    head((color, x, y, w = 1, h = 1) => upper(color, SPRITE_WIDTH - x - w, y, w, h), 1, 1);
  } else {
    upper('rim', 2, 4, 9);
    upper('amber', 3, 2, 7, 2);
    upper('gold', 4, 1, 5);
    upper('lens', 5, 2, 3, 2);
    upper('lamp', 6, 2, 1, 2);
    upper('fur', 3, 5, 7, 3);
    upper('eye', 4, 5);
    upper('eye', 8, 5);
    upper('muzzle', 5, 6, 3, 2);
    upper('nose', 6, 6);
  }
})));

const dig = [0, 1, 2].map(beat => cell(put => {
  const lean = beat === 2 ? 2 : 1;
  boot(put, 2, 11, 14, true);
  boot(put, 8, 11, 14);
  body(put, 3, 6 + lean);
  head(put, 0, 1 + lean);
  const tip = [7, 10, 12][beat];
  put('sole', 10, tip - 3, 1, 4);
  put('glove', 8, tip - 2, 3, 2);
  put('rock', 9, tip + 1, 3, 2);
  put('edge', 12, tip + 1, 1, 2);
}));

const tunnel = [0, 1, 2].map(beat => cell(put => {
  boot(put, 2, 11, 14, true);
  boot(put, 8, 11, 14);
  body(put, 4, 7);
  head(put, 1, 2 - (beat === 0 ? 1 : 0));
  const arm = [7, 9, 10][beat];
  put('lilac', arm - 2, 8, 4, 2);
  put('glove', arm, 9, 2);
  put('sole', arm + 1, 6, 1, 4);
  put('edge', arm, 6 + beat, 3);
}));

const mine = [0, 1, 2].map(beat => cell(put => {
  boot(put, 2, 11, 14, true);
  boot(put, 8, 11, 14);
  body(put, 4, 7);
  head(put, 1, beat === 2 ? 3 : 1);
  put('glove', 9, 8 + beat, 2, 2);
  for (let n = 0; n < 4; n++) put('sole', 10 + Math.floor(n / 2), 5 + beat * 2 + n);
  put('edge', 11, 4 + beat * 4, 3, 1);
  put('rock', 13, 5 + beat * 4, 1, 1);
}));

const climb = [[6, 11], [8, 10], [10, 8], [7, 9]].map(([hand, foot]) => cell(put => {
  boot(put, 5, 11, 14, true);
  boot(put, 8, 9, foot + 2);
  body(put, 4, 6, true);
  head(put, 1, 0);
  put('lilac', 8, Math.min(7, hand), 3, 3);
  put('glove', 11, hand - 3, 2, 2);
  put('glove', 10, 8, 2);
}));

const fall = [0, 1].map(flail => cell(put => {
  boot(put, 2 + flail, 11, 14, true);
  boot(put, 8 - flail, 11, 13);
  body(put, 4, 6);
  put('lilac', 1, 4 + flail, 2, 6);
  put('lilac', 10, 5 - flail, 2, 5);
  put('glove', 0, 3 + flail, 2, 2);
  put('glove', 11, 4 - flail, 2, 2);
  head(put, 1, 1, true);
}));

// Original, non-graphic impact: flattened overalls, a bouncing helmet and a dust puff.
const impact = [0, 1, 2, 3].map(frame => cell(put => {
  if (frame < 3) {
    put('deep', frame, 13, 11 - frame, 2);
    put('plum', 3, 12 + Math.min(frame, 1), 5, 1);
    put('sole', 0, 14, 2, 1);
  }
  if (frame < 3) {
    const x = 6 + frame * 2, y = [10, 7, 11][frame];
    put('rim', x, y + 2, 4);
    put('amber', x + 1, y, 3, 2);
    put('lamp', x + 3, y + 1);
  }
  const spread = Math.min(6, 2 + frame * 2);
  for (const direction of [-1, 1]) {
    put(frame < 2 ? 'glove' : 'sole', CENTER + direction * spread, 12 - frame);
    put('cuff', CENTER + direction * (spread - 1), 14 - frame);
  }
}));

// Bespoke burst frames in the same grid as the topillo sprite atlas.
export const EXPLOSION_FRAMES = [0, 1, 2, 3].map(frame => cell(put => {
  const radius = 2 + frame;
  const color = ['flash', 'gold', 'spark', 'soot'][frame];
  for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
    const distance = Math.abs(i) + Math.abs(j);
    const mark = frame < 2 ? distance <= radius + Math.abs(i * j % 3) : distance >= radius - 1 && distance <= radius;
    if (mark && (frame < 3 || (i + j) % 3 !== 0)) put(color, CENTER + i, 7 + j);
  }
}));

const swim = [0, 1, 2, 3].map(phase => cell(put => {
  const bob = phase % 2;
  put('deep', 1, 9 + bob, 8, 3);
  put('plum', 2, 8 + bob, 6, 3);
  head(put, 2, 1 + bob);
  put('lilac', 5 + phase, 8 + bob, 4, 1);
  put('glove', 9 + phase, 7 + (phase % 2), 2);
  put('sole', 1, 11 - (phase % 2), 2);
  put('deep', 3 + phase % 2, 12, 2, 2);
  put('sole', 2 + phase % 2, 14, 2);
}));
export const SPRITE_SHEETS = { walk, build, block, dig, tunnel, fall, impact, climb, mine, swim };

export function spriteFrame(role, tick, id, work = 0, age = 0) {
  const frames = SPRITE_SHEETS[role === 'fuse' ? 'fall' : role] ?? walk;
  if (role === 'impact') return frames[Math.max(0, Math.min(frames.length - 1, Math.floor(age / 6)))];
  if (role === 'build' || role === 'dig' || role === 'tunnel' || role === 'mine') return frames[Math.max(0, Math.min(frames.length - 1, Math.floor(work * frames.length)))];
  if (role === 'block') {
    const phase = (tick + id * 7) % 60;
    const look = phase < 24 ? 0 : phase < 30 ? 1 : phase < 54 ? 2 : 1;
    const bob = phase % 30 >= 15 ? 1 : 0;
    return frames[look * 2 + bob];
  }
  const cadence = role === 'climb' || role === 'swim' ? 8 : (role === 'fall' || role === 'fuse') ? 5 : 6;
  return frames[Math.floor(tick / cadence + id) % frames.length];
}

export function paintLemming(rect, agent, tick, work) {
  const anchor = agent.role === 'climb' ? agent.climbFace - agent.dir * 6 : agent.x;
  const left = Math.floor(anchor) - CENTER;
  const top = Math.floor(agent.y) - SPRITE_HEIGHT;
  for (const { color, x, y } of spriteFrame(agent.role, tick, agent.id, work, tick - (agent.impactTick ?? tick))) {
    const column = agent.dir === 1 ? x : SPRITE_WIDTH - 1 - x;
    rect(color, left + column, top + y, 1, 1);
  }
}
