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
    await act(async () => el.querySelector('.primary').click());
    expect(el.querySelector('.primary')?.textContent).toBe('Pausar');
    await act(async () => el.querySelector('.primary').click());
    expect(el.querySelector('.paused')?.textContent).toBe('PAUSA');
  } finally {
    await act(async () => root.unmount());
    el.remove();
    getContext.mockRestore();
    vi.unstubAllGlobals();
  }
});
