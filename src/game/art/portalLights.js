const TORCHES = [-16, 16];

function flames(rect, tick) {
  for (const [i, x] of TORCHES.entries()) {
    const t = tick + i * 19;
    const flicker = [0, 1, 0, 2, 1, 0, 1][Math.floor(t / 4) % 7];
    const glow = [.16, .21, .24][flicker];
    rect(`rgba(249,125,49,${glow})`, x - 5, -21, 11, 7);
    rect(`rgba(255,176,63,${glow})`, x - 3, -23, 7, 11);
    rect('#f59936', x - (flicker === 2 ? 2 : 1), -20, flicker === 1 ? 2 : 3, 4);
    rect('#ffe69a', x, -21 - flicker, 1, 4 + flicker);
    const ember = t % 41;
    if (ember < 19) rect(ember < 9 ? '#f9b359' : '#a95b37',
      x + i * 2 - 1 + Math.floor(ember / 8), -22 - Math.floor(ember / 3), 1, 1);
  }
}

function quartz(rect, tick) {
  for (const [i, x] of TORCHES.entries()) {
    const age = (tick + i * 49 + 3) % 107;
    if (age >= 25) continue;
    const size = age > 5 && age < 18 ? 3 : 1;
    const y = -20 - i;
    rect('rgba(147,204,255,.21)', x - 2, y - 2, 5, 5);
    rect('#a9d1ff', x - size, y, size * 2 + 1, 1);
    rect('#bde6ff', x, y - size - 1, 1, size * 2 + 3);
    rect('#f3fdff', x, y, 1, 1);
    if (size === 3 && age > 8) rect('#c6e7ff', x + (i ? -4 : 4), y + 3, 1, 1);
  }
}



// Use the actual DOM bar so the stream still hits it in an iframe or on a phone.

// Keep the same light animation wherever the shared exit portal is painted.
export function paintPortalLights(rect, tick, exit, world) {
  const scale = exit.compact ? .56 : 1;
  const anchor = (color, dx, dy, w, h) => {
    const top = Math.round(dy * scale);
    const bottom = Math.round((dy + h) * scale);
    rect(color, exit.x + 2 + dx, exit.y + top, w, Math.max(1, bottom - top));
  };
  if (world === 'cave') flames(anchor, tick);
  if (world === 'crystal') quartz(anchor, tick);
}
