import { BUBBLE_TICKS, DROWN_TICKS } from '../drowning.js';
import { paintLemming, SPRITE_HEIGHT } from '../sprites.js';

export function paintDrowning(rect, mark, tick, surface = mark.surface) {
  const age = tick - mark.tick;
  if (age < 0 || age >= DROWN_TICKS) return;
  const waterline = Math.floor(surface);
  if (age < 15) {
    const descent = Math.floor((age / 14) ** 1.4 * 10);
    const y = waterline + SPRITE_HEIGHT - 8 + descent;
    const x = mark.x + (Math.floor(age / 3) % 2 ? mark.dir : 0);
    // Keep the original helmet sprite above the waterline and hide the body.
    const above = (color, px, py, w, h) => {
      if (py < waterline) rect(color, px, py, w, Math.min(h, waterline - py));
    };
    paintLemming(above, { ...mark, role: 'fall', x, y }, tick, 0);
  }
  for (const [i, start] of BUBBLE_TICKS.entries()) {
    const ageOfBubble = age - start;
    if (ageOfBubble < 0 || ageOfBubble >= 12) continue;
    const x = mark.x + (i ? 3 : -2) * mark.dir;
    const y = waterline + 1 - Math.floor(ageOfBubble * .61);
    const rim = i ? '#9cdbd1' : '#c7ffed';
    if (ageOfBubble < 8) {
      rect(rim, x, y, 2, 1);
      rect('#6ec5bc', x - 1, y + 1, 1, 2);
      rect(rim, x + 2, y + 1, 1, 2);
      rect('#6ec5bc', x, y + 3, 2, 1);
    } else {
      rect(rim, x - 1 - (ageOfBubble - 8), y, 1, 1);
      rect(rim, x + 2 + (ageOfBubble - 8), y - 1, 1, 1);
    }
    const distance = Math.min(7, 1 + ageOfBubble);
    rect('#77cabe', x - distance, waterline, 2, 1);
    rect('#77cabe', x + distance, waterline, 2, 1);
  }
}
