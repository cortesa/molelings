import { hash } from '../game/art/noise.js';

const sky = { width: 464, height: 320 };
const colors = ['#d4e5ff', '#a8bbfb', '#f7d8a8', '#b9f1ee', '#b7a4ec'];
const points = Array.from({ length: 140 }, (_, i) => {
  const x = Math.floor(hash(i, 2, 43) * sky.width);
  const y = Math.floor(hash(i, 9, 43) * sky.height);
  const tone = hash(i, 1, 43), focus = hash(i, 5, 43);
  return { x, y, color: colors[Math.floor(tone * colors.length)],
    opacity: .22 + .48 * focus, size: focus > .91 ? 2 : 1 };
}).filter(({ x, y }) => !(x > 160 && x < 305 && y < 64));
const lanes = Array.from({ length: 5 }, (_, lane) =>
  points.filter((_, i) => i % 5 === lane));

export function activeGlints(time, visible = () => true) {
  return lanes.flatMap((lane, i) => {
    const candidates = lane.filter(visible);
    if (!candidates.length) return [];
    const period = 2450 + i * 270;
    const shifted = Math.max(0, time) + 647 * i;
    const cycle = Math.floor(shifted / period);
    const phase = (shifted % period) / period;
    const envelope = Math.max(0, 1 - Math.abs(phase - .52) / .31);
    if (!envelope) return [];
    // The positions never move, but each cycle picks another visible star.
    const star = candidates[(cycle + i * 11) % candidates.length];
    const strength = envelope * envelope * (3 - 2 * envelope);
    return [{ ...star, strength, reach: (i + cycle) % 4 === 0 ? 4 : 2 }];
  });
}

export function paintStarfield(ctx, width, height, time, reduced) {
  const scale = Math.max(width / sky.width, height / sky.height);
  const left = (width - sky.width * scale) / 2;
  const top = (height - sky.height * scale) / 2;
  const pixel = Math.max(1, Math.round(scale));
  const rect = (x, y, w, h) => ctx.fillRect(Math.round(left + x * scale), Math.round(top + y * scale), w * pixel, h * pixel);
  for (const { x, y, size, color, opacity } of points) {
    ctx.fillStyle = color;
    ctx.globalAlpha = opacity;
    rect(x, y, size, size);
  }
  const visible = ({x, y}) => {
    const px = left + x * scale, py = top + y * scale;
    return px >= 4 && px < width - 4 && py >= 6 && py < height - 6;
  };
  if (!reduced) for (const { x, y, color, strength, reach } of activeGlints(time, visible)) {
    ctx.fillStyle = color;
    ctx.globalAlpha = .76 * strength;
    rect(x - reach, y, reach * 2 + 1, 1);
    rect(x, y - reach - 1, 1, reach * 2 + 3);
    if (reach === 4 && strength > .36) {
      ctx.globalAlpha *= .48;
      rect(x - 2, y - 2, 1, 1);
      rect(x + 2, y + 2, 1, 1);
    }
    ctx.globalAlpha = strength;
    rect(x, y, 1, 1);
  }
  ctx.globalAlpha = 1;
}

export function paintIslandTrails(ctx, islands) {
  for (let i = 1; i < islands.length; i++) {
    const a = islands[i - 1], b = islands[i];
    const x0 = a.x + a.w / 2, x1 = b.x + b.w / 2;
    const y0 = a.y + a.h * .69, y1 = b.y + b.h * .62;
    const length = Math.max(12, Math.hypot(x1 - x0, y1 - y0));
    ctx.fillStyle = '#ac9bc857';
    for (let s = 7; s < length - 5; s += 7) {
      const t = s / length;
      const x = x0 + (x1 - x0) * t;
      const y = y0 + (y1 - y0) * t - Math.sin(Math.PI * t) * (i === 1 ? 18 : 30);
      ctx.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }
}
