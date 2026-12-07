import { paintPanel } from './panelArt.js';
import { SKILL_ART_HEIGHT, SKILL_ART_WIDTH } from './skillArt.js';

export function drawControlPanel(container, canvas) {
  const area = container.getBoundingClientRect();
  if (!area.width || !area.height) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const width = Math.ceil(area.width / 2);
  const height = Math.ceil(area.height / 2);
  if (canvas.width !== width * 2) canvas.width = width * 2;
  if (canvas.height !== height * 2) canvas.height = height * 2;
  const px = v => Math.round(v * width / area.width);
  const py = v => Math.round(v * height / area.height);
  const pads = [...container.querySelectorAll('button[data-icon]')].map(button => {
    const rect = button.getBoundingClientRect();
    const element = button.firstElementChild;
    const icon = element.getBoundingClientRect();
    const illustrated = element.hasAttribute('data-skill-art');
    const x = px(rect.left - area.left), y = py(rect.top - area.top);
    return {
      x, y, w: px(rect.right - area.left) - x, h: py(rect.bottom - area.top) - y,
      iconX: px(icon.left + icon.width / 2 - area.left) - (illustrated ? SKILL_ART_WIDTH / 2 : 4),
      iconY: py(icon.top + icon.height / 2 - area.top) - (illustrated ? SKILL_ART_HEIGHT / 2 : 4),
      icon: icon.width ? button.dataset.icon : null,
      variant: button.disabled ? 'inactive' : (button.getAttribute('aria-pressed') === 'true' || button.classList.contains('apply'))
        ? 'active' : button.classList.contains('primary') ? 'primary' : 'stone',
    };
  });
  ctx.setTransform(2, 0, 0, 2, 0, 0);
  paintPanel(ctx, width, height, pads);
  container.dataset.painted = 'true';
}
