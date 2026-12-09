import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { it, expect, vi } from 'vitest';
import { FADE_HALF_MS } from './SceneFade.jsx';
import { StartupCover, STARTUP_COVER_MS } from './StartupCover.jsx';

it.each([['es', 'Cargando…', 'Jugar'], ['en', 'Loading…', 'Play']])(
  'waits for a click after loading before starting audio or mounting the map (%s)', async (locale, label, play) => {
    vi.useFakeTimers();
    vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
    const el = document.createElement('div'), root = createRoot(el);
    const onStart = vi.fn(() => expect(el.querySelector('.startup-cover')).not.toBeNull());
    try {
      const render = text => root.render(<StartupCover locale={locale} onStart={onStart}><button>{text}</button></StartupCover>);
      await act(async () => render('Portal'));
      expect(el.querySelector('[role=status]').textContent).toBe(label);
      expect(el.querySelector('picture source').media).toBe('(orientation: portrait)');
      await act(async () => vi.advanceTimersByTime(STARTUP_COVER_MS - 1));
      expect(el.querySelector('button')).toBeNull();
      await act(async () => vi.advanceTimersByTime(1));
      expect(el.querySelector('img')).not.toBeNull();
      expect(el.querySelector('button').textContent).toBe(play);
      expect(onStart).not.toHaveBeenCalled();
      await act(async () => el.querySelector('button').click());
      expect(onStart).toHaveBeenCalledOnce();
      expect(el.querySelector('.scene-fade').dataset.phase).toBe('out');
      expect(el.querySelector('img')).not.toBeNull();
      await act(async () => vi.advanceTimersByTime(FADE_HALF_MS));
      expect(el.querySelector('.scene-fade').dataset.phase).toBe('in');
      expect(el.querySelector('img')).toBeNull();
      await act(async () => vi.advanceTimersByTime(FADE_HALF_MS));
      expect(el.querySelector('.scene-fade')).toBeNull();
      expect(el.querySelector('button')?.textContent).toBe('Portal');
      await act(async () => render('Next level'));
      expect(el.querySelector('picture')).toBeNull();
      expect(onStart).toHaveBeenCalledOnce();
    } finally {
      await act(async () => root.unmount());
      vi.unstubAllGlobals();
      vi.useRealTimers();
    }
  });
