import { expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';

it('displays the first level and starts on clicking Jugar', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const getContext = vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({ fillRect() {}, setTransform: vi.fn() });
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
    expect(panel.querySelector('.assist').disabled).toBe(true);
    await act(async () => el.querySelector('.primary').click());
    expect(el.querySelector('.primary')?.textContent).toBe('Pausar');
    await act(async () => el.querySelector('.primary').click());
    expect(el.querySelector('.paused')?.textContent).toBe('PAUSA');
    await act(async () => block.click());
    expect(panel.querySelector('.assist').textContent).toBe('Bloquear con el primero');
  } finally {
    await act(async () => root.unmount());
    el.remove();
    getContext.mockRestore();
    vi.unstubAllGlobals();
  }
});
