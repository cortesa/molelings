export const HATCH_LIP_HEIGHT = 24;
export const ENTRY_DROP = 13;

function paintLeaves(rect, center, top, opening) {
  const turn = opening * Math.PI / 2;
  const cos = Math.cos(turn), sin = Math.sin(turn);
  // Two broad bevelled shutters rotate independently about the copper rail.
  for (const inward of [1, -1]) {
    const hinge = center - 13 * inward;
    for (let dy = -1; dy <= 15; dy++) for (let dx = -8; dx <= 13; dx++) {
      const along = (dx + .5) * cos + (dy + .5) * sin;
      const depth = (dy + .5) * cos - (dx + .5) * sin;
      // Keep a full-width root around the hinge before the timber bevel starts.
      const root = along < 3.5 && depth >= -1.35 && depth < 2;
      if (along < 0 || along >= 13 || depth < -1.35 || depth >= 7 ||
          (!root && along < Math.max(0, depth) * .6)) continue;
      const x = inward > 0 ? hinge + dx : hinge - dx - 1;
      const slat = Math.floor(depth) % 3;
      const color = depth < 0 ? '#593126' : depth < 1 ? '#d2985c' : along >= 12 ? '#452521'
        : along - depth * .6 < 1 ? '#b9794b' : slat === 0 ? '#593126' : '#895034';
      rect(color, x, top + dy, 1, 1);
    }
    // The plate overlaps both the frame and the rotating neck in every pose.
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
