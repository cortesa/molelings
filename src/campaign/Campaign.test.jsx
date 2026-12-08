import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { expect, it, vi } from 'vitest';
import { Campaign } from './Campaign.jsx';
import { WORLD_LEVELS } from '../game/levels.js';
import { SAVE_KEY } from './progress.js';
import { WORLD_TRANSITION_MS } from './WorldMap.jsx';

vi.mock('../App.jsx', () => ({
  embedFromSearch: () => false,
  default: function Game({ campaign }) {
    return <><output>{campaign.initialLevel}</output>
      <button onClick={() => campaign.onWin(campaign.initialLevel)}>Finish</button>
      <button onClick={campaign.goToMap}>Map</button></>;
  },
}));

it('opens and persists a new portal with one skippable transition', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div');
  document.body.append(el);
  const root = createRoot(el);
  const [cave, crystal] = WORLD_LEVELS;
  const data = new Map([[SAVE_KEY, JSON.stringify(cave.levels.slice(1).map(l => l.id))]]);
  const storage = { getItem: k => data.get(k), setItem: (k,v) => data.set(k,v) };
  const button = world => el.querySelector(`.map-island[data-world="${world}"]`);
  const click = async target => { await act(async () => target.click()); };
  try {
    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} />));
    expect(button('crystal').disabled).toBe(true);
    expect(button('cave').querySelector('progress').value).toBe(cave.levels.length - 1);
    await click(button('crystal'));
    expect(el.querySelector('output')).toBeNull();
    await click(button('cave'));
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    await click(el.querySelector('button'));
    await click(el.querySelectorAll('button')[1]);
    expect(el.querySelector('.world-transition h1').textContent).toBe('Cristal');
    await click(el.querySelector('.transition-skip'));
    expect(button('cave').querySelector('progress').value).toBe(cave.levels.length);
    expect(button('crystal').disabled).toBe(false);
    expect(button('flooded').disabled).toBe(true);
    expect(JSON.parse(data.get(SAVE_KEY))).toHaveLength(cave.levels.length);
    await act(async () => vi.advanceTimersByTime(WORLD_TRANSITION_MS));
    await click(button('crystal'));
    expect(el.querySelector('output').textContent).toBe(crystal.levels[0].id);
  } finally {
    await act(async () => root.unmount());
    el.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
