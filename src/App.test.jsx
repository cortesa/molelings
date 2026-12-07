import { expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

it('selects and applies a skill to the leader without touching the board', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect() {}, setTransform: vi.fn() });
  let nextFrame;
  const raf = vi.spyOn(window, 'requestAnimationFrame').mockImplementation(callback => { nextFrame = callback; return 1; });
  const visibility = vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
  const el = document.createElement('div');
  document.body.append(el);
  const root = createRoot(el);
  try {
    await act(async () => root.render(<App />));
    expect(el.querySelector('h1')?.textContent).toBe('React Lemmings');
    expect(el.querySelector('canvas')?.width).toBe(640);
    expect(el.querySelector('canvas')?.height).toBe(312);
    const panel = el.querySelector('.control-panel');
    expect(panel.querySelector('canvas').getAttribute('aria-hidden')).toBe('true');
    const build = panel.querySelector('button[data-icon="build"]');
    const block = panel.querySelector('button[data-icon="block"]');
    expect(build.getAttribute('aria-pressed')).toBe('true');
    await act(async () => block.click());
    expect(block.getAttribute('aria-pressed')).toBe('true');
    expect(build.getAttribute('aria-pressed')).toBe('false');
    expect(panel.querySelector('.apply').disabled).toBe(true);
    await act(async () => el.querySelector('.primary').click());
    expect(el.querySelector('.primary')?.textContent).toBe('Pausar');
    expect(block.getAttribute('aria-pressed')).toBe('true');
    const apply = panel.querySelector('.apply');
    expect(apply.disabled).toBe(true);
    await act(async () => { nextFrame(0); nextFrame(20); });
    expect(apply.disabled).toBe(false);
    await act(async () => el.querySelector('.primary').click());
    expect(el.querySelector('.paused')?.textContent).toBe('PAUSA');
    expect(apply.textContent).toBe('Aplicar al líder');
    await act(async () => apply.click());
    expect(el.querySelector('.hint').textContent).toBe('Bloqueador asignado.');
    expect(block.disabled).toBe(true);
    expect(apply.disabled).toBe(true);
  } finally {
    await act(async () => root.unmount());
    el.remove();
    getContext.mockRestore();
    raf.mockRestore();
    visibility.mockRestore();
    vi.unstubAllGlobals();
  }
});
