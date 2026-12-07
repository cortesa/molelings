const ICONS = {
  sound: ['...#..#.', '..##...#', '####.#.#', '####..##', '####..##', '####.#.#', '..##...#', '...#..#.'],
  muted: ['...#....', '..##....', '####.#.#', '####..#.', '####..#.', '####.#.#', '..##....', '...#....'],
  build: ['......##', '......##', '....####', '....##..', '..####..', '..##....', '####....', '##......'],
  block: ['..####..', '.######.', '########', '##....##', '##....##', '########', '.######.', '..####..'],
  play:  ['.#......', '.###....', '.#####..', '.######.', '.######.', '.#####..', '.###....', '.#......'],
  pause: ['.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.', '.##..##.'],
  reset: ['..#####.', '.##....#', '##......', '##......', '##..#...', '.##.##..', '..######', '.....##.'],
  apply: ['....#...', '...##...', '..####..', '.######.', '...##...', '...##...', '..####..', '..####..'],
};
const PALETTES = {
  inactive: ['#332829', '#60413a', '#211919', '#9c8476'],
  stone: ['#533c33', '#896450', '#31221f', '#f7d29d'],
  active: ['#325347', '#86ba93', '#1d372e', '#e6ffc7'],
  primary: ['#80532c', '#d99949', '#4d3021', '#fff0bd'],
};

/** Paint from the HTML layout: art and hit areas never drift apart. */
export function paintPanel(ctx, width, height, pads) {
  function box(color, x, y, w, h) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  }
  box('#180f10', 0, 0, width, height);
  box('#674637', 1, 0, width - 2, 1);
  box('#2c1e1e', 1, 1, width - 2, height - 2);
  box('#160e10', 1, height - 2, width - 2, 1);
  for (const { x, y, w, h, iconX, iconY, icon, variant } of pads) {
    if (w < 8 || h < 8) continue;
    const [base, light, shadow, ink] = PALETTES[variant];
    box('#160f10', x + 1, y + 2, w - 2, h - 2);
    box(shadow, x, y + 1, w, h - 3);
    box(base, x + 1, y + 1, w - 2, h - 4);
    box(light, x + 2, y + 1, w - 4, 1);
    box(light, x + 1, y + 2, 1, h - 6);
    box(shadow, x + 2, y + h - 4, w - 3, 1);
    if (variant === 'active') box(light, x + 2, y + h - 5, w - 4, 1);
    ICONS[icon]?.forEach((row, dy) => [...row].forEach((pixel, dx) => {
      if (pixel === '#') box(ink, iconX + dx, iconY + dy, 1, 1);
    }));
  }
}
