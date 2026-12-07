export const HATCH_LIP_HEIGHT = 24;
export const ENTRY_DROP = 13;

let cachedOpening, cachedLeaf;

function leafPixels(opening) {
  if (cachedOpening === opening) return cachedLeaf;
  const turn = opening * Math.PI / 2;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  const determinant = cos * cos - sin * sin;
  const bevel = .6 + opening * (4 / 3 - .6);
  const length = 13 - opening * 3;
  const pixels = new Map();
  const plot = (color, x, y) => pixels.set(x + ',' + y, { color, x, y });

  if (Math.abs(determinant) < .18) {
    // At halfway, the two local axes line up on screen: only the edge is visible.
    for (let i = 0; i <= 12; i++) {
      const y = Math.round(i * sin);
      const x = Math.round(i * cos);
      plot('#d2985c', x, y);
      plot('#593126', x, y + 1);
      if (i > 0 && x > Math.round((i - 1) * cos)) plot('#b9794b', x - 1, y);
    }
  } else {
    for (let dy = -2; dy <= 21; dy++) for (let dx = -2; dx <= 12; dx++) {
      const along = ((dx + .5) * cos - (dy + .5) * sin) / determinant;
      const depth = ((dy + .5) * cos - (dx + .5) * sin) / determinant;
      const root = along < 3.5 && depth >= -1.35 && depth < 2;
      const offset = Math.max(0, depth - .5) * bevel;
      const lip = along - offset;
      // The bottom takes on the same inward diagonal as the top as the leaf flips.
      const end = length + offset * opening;
      if (along < 0 || along >= end || depth < -1.35 || depth >= 7 || (!root && lip < 0)) continue;
      const slat = Math.floor(depth) % 3;
      const color = depth < 0 ? '#593126' : depth < 1 ? '#d2985c' : along >= end - 1 ? '#452521'
        : lip < 1 ? '#b9794b' : slat === 0 ? '#593126' : '#895034';
      plot(color, dx, dy);
    }
  }

  // Reject isolated raster pixels at very thin angles; only paint the part
  // physically connected to the fixed, two-pixel-wide hinge plate.
  const queue = [];
  for (let y = -2; y <= 3; y++) queue.push([-1, y], [0, y]);
  const connected = [];
  function visit(x, y) {
    const key = x + ',' + y;
    const pixel = pixels.get(key);
    if (!pixel) return;
    pixels.delete(key);
    connected.push(pixel);
    queue.push([x, y]);
  }
  for (let i = 0; i < queue.length; i++) {
    const [x, y] = queue[i];
    visit(x, y);
    visit(x + 1, y);
    visit(x - 1, y);
    visit(x, y + 1);
    visit(x, y - 1);
  }
  cachedOpening = opening;
  cachedLeaf = connected;
  return connected;
}

function paintLeaves(rect, center, top, opening) {
  const pixels = leafPixels(opening);
  for (const inward of [1, -1]) {
    const hinge = center - 13 * inward;
    for (const { color, x, y } of pixels) {
      rect(color, inward > 0 ? hinge + x : hinge - x - 1, top + y, 1, 1);
    }
    rect('#593b32', hinge - 1, top - 2, 2, 6);
    rect('#ebab78', hinge - 1, top - 2, 1, 4);
    rect('#d99a68', hinge + (inward < 0 ? -1 : 0), top, 1, 2);
  }
}

/** An original suspended timber hopper, with a turquoise cave lamp inside. */
export function paintSpawnHatch(rect, spawn, opening) {
  const x = spawn.x, hingeY = spawn.y - HATCH_LIP_HEIGHT - 2;
  const box = (color, dx, dy, w, h = 1) => rect(color, x + dx, hingeY + dy, w, h);
  box('#402421', -15, -3, 30, 5);
  box('#8e4d32', -14, -3, 28, 2);
  if (opening > 0) {
    for (let row = 0; row < 7; row++) {
      const taper = Math.floor(row * .75);
      box(row === 6 ? '#b57c58' : '#18393a', -13 + taper, row, 26 - 2 * taper);
    }
    box('#21666a', -7, 1, 14, 2);
    box('#78bfab', -3, 1, 6);
    box('#142628', -8, 5, 16);
  }
  paintLeaves(rect, x, hingeY, opening);
  box('#d38c57', -13, -3, 11);
  box('#663629', 4, -2, 10);
  box('#d9a274', -14, -2, 2, 4);
  box('#d9a274', 12, -2, 2, 4);
}
