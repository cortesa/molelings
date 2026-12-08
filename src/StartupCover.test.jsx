import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { StartupCover, STARTUP_COVER_MS } from './StartupCover.jsx';

it.each([['es', 'Cargando…'], ['en', 'Loading…']])('shows the cover once before mounting the game (%s)', async (locale, label) => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div');
  const root = createRoot(el);
  try {
    const render = text => root.render(<StartupCover locale={locale}><button>{text}</button></StartupCover>);
    await act(async () => render('Play'));
    expect(el.querySelector('[role=status]').textContent).toBe(label);
    expect(el.querySelector('picture source').media).toBe('(orientation: portrait)');
    expect(el.querySelector('button')).toBeNull();
    await act(async () => vi.advanceTimersByTime(STARTUP_COVER_MS - 1));
    expect(el.querySelector('img')).not.toBeNull();
    await act(async () => vi.advanceTimersByTime(1));
    expect(el.querySelector('img')).toBeNull();
    expect(el.querySelector('button')?.textContent).toBe('Play');
    await act(async () => render('Next level'));
    expect(el.querySelector('picture')).toBeNull();
    expect(el.querySelector('button')?.textContent).toBe('Next level');
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
    vi.useRealTimers();
  }
});
