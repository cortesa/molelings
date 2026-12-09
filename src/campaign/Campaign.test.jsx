import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { beforeEach, expect, it, vi } from 'vitest';
import { Campaign } from './Campaign.jsx';
import { WORLD_LEVELS } from '../game/levels.js';
import { SAVE_KEY, readCampaign } from './progress.js';
import { FADE_HALF_MS } from '../SceneFade.jsx';
import { journeyDuration, JOURNEY_LEAD_MS } from './mapJourney.js';

beforeEach(() => vi.stubGlobal('matchMedia', () => ({ matches: true })));

vi.mock('../App.jsx', () => ({
  embedFromSearch: () => false,
  default: function Game({ campaign }) {
    return <><output>{campaign.initialLevel}</output>
      <button onClick={() => campaign.onWin?.(campaign.initialLevel)}>Finish</button>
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
    expect(button('cave').querySelector('.island-title').textContent).toBe('Cueva');
    expect([...button('cave').children].map(el => el.classList[0]))
      .toEqual(['island-title', 'island-art', 'island-progress']);
    expect(button('cave').querySelector('.island-progress').textContent.trim()).toBe(`${cave.levels.length - 1}/${cave.levels.length}`);
    await click(button('crystal'));
    expect(el.querySelector('output')).toBeNull();
    await click(button('cave'));
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    await click(el.querySelector('button'));
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    expect(el.querySelector('.map-journey-caption')).toBeNull();
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    expect(el.querySelector('.map-journey-caption strong').textContent).toBe('Cristal');
    await click(el.querySelector('.transition-skip'));
    expect(el.querySelector('output').textContent).toBe(crystal.levels[0].id);
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    expect(button('cave').querySelector('progress').value).toBe(cave.levels.length);
    expect(button('crystal').disabled).toBe(false);
    expect(button('flooded').disabled).toBe(true);
    expect(JSON.parse(data.get(SAVE_KEY))).toHaveLength(cave.levels.length);
    await act(async () => vi.advanceTimersByTime(1500));
    await click(button('crystal'));
    expect(el.querySelector('output').textContent).toBe(crystal.levels[0].id);
  } finally {
    await act(async () => root.unmount());
    el.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it('starts the chosen music on the portal click, and keeps preview jumps out of the save', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div');
  document.body.append(el);
  const root = createRoot(el);
  const [cave, crystal, flooded] = WORLD_LEVELS;
  const data = new Map([[SAVE_KEY, JSON.stringify(cave.levels.map(l => l.id))]]);
  const storage = { getItem: k => data.get(k), setItem: vi.fn((k,v) => data.set(k,v)) };
  const audio = Object.fromEntries(['setAudible', 'setWorld', 'setPlaying', 'setEnabled', 'unlock', 'dispose']
    .map(name => [name, vi.fn()]));
  const tool = ({ onLevel, onTransition }) => <div data-preview>
    <button onClick={() => onLevel(flooded.levels[3].id)}>Test level</button>
    <button onClick={() => onTransition('crystal','flooded')}>Test transition</button>
  </div>;
  const click = async target => { await act(async () => target.click()); };
  try {
    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} audioController={audio} />));
    expect(el.querySelector('[data-preview]')).toBeNull();
    expect(audio.setWorld).toHaveBeenLastCalledWith('map');
    expect(audio.unlock).toHaveBeenCalledOnce();
    expect(el.querySelector('.map-settings .game-setting-sound').getAttribute('aria-pressed')).toBe('false');
    await click(el.querySelector('[data-world=crystal].map-island'));
    expect(el.querySelector('output').textContent).toBe(crystal.levels[0].id);
    expect(audio.setWorld).toHaveBeenLastCalledWith('crystal');
    expect(audio.setPlaying).toHaveBeenLastCalledWith(false);
    expect(audio.unlock).toHaveBeenCalledTimes(2);
    await click(el.querySelectorAll('button')[1]);
    expect(audio.setWorld).toHaveBeenLastCalledWith('map');

    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} audioController={audio}
      PreviewTools={tool} />));
    await click(el.querySelector('[data-preview] button'));
    expect(el.querySelector('output').textContent).toBe(flooded.levels[3].id);
    expect(audio.setWorld).toHaveBeenLastCalledWith('flooded');
    await click(el.querySelector('button'));
    expect(storage.setItem).not.toHaveBeenCalled();
    await click(el.querySelector('[data-preview] button:nth-child(2)'));
    expect(el.querySelector('.map-journey-caption strong').textContent).toBe('Inundado');
    await click(el.querySelector('.transition-skip'));
    expect(el.querySelector('output').textContent).toBe(flooded.levels[0].id);
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    expect(el.querySelector('[data-world=flooded].map-island').disabled).toBe(true);
  } finally {
    await act(async () => root.unmount());
    el.remove();
    vi.unstubAllGlobals();
  }
});

it('changes language from the map settings and carries the choice into play', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div'), root = createRoot(el);
  const originalUrl = window.location.href;
  try {
    await act(async () => root.render(<Campaign initialLocale="es" embed />));
    const gear = el.querySelector('.map-toolbar > button');
    const dialog = el.querySelector('.map-settings');
    dialog.showModal ??= () => { dialog.open = true; };
    dialog.close ??= () => { dialog.open = false; };
    expect(el.querySelectorAll('.map-toolbar > button')).toHaveLength(1);
    expect(gear.getAttribute('aria-label')).toBe('Ajustes');
    expect(dialog.open).toBe(false);
    await act(async () => gear.click());
    expect(dialog.open).toBe(true);
    const locale = dialog.querySelector('select');
    expect(locale.getAttribute('aria-label')).toBe('Idioma');
    await act(async () => {
      locale.value = 'en';
      locale.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(locale.getAttribute('aria-label')).toBe('Language');
    expect(el.querySelector('.map-heading h1').textContent).toBe('Molelings');
    expect(el.querySelector('.map-wordmark')).not.toBeNull();
    expect(el.querySelector('.map-heading p')).toBeNull();
    expect(el.querySelector('.map-heading').textContent).toBe('Molelings');
    expect(el.querySelector('[data-world=flooded] .island-title').textContent).toBe('Flooded');
    expect(el.querySelector('.map-island[data-world="cave"]').getAttribute('aria-label')).toMatch(/^Cave:/);
    await act(async () => dialog.querySelector('.dialog-actions button:last-child').click());
    expect(dialog.open).toBe(false);
    await act(async () => el.querySelector('.map-island[data-world="cave"]').click());
    expect(el.querySelector('.map-toolbar')).toBeNull();
    expect(document.documentElement.lang).toBe('en');
  } finally {
    await act(async () => root.unmount());
    window.history.replaceState(window.history.state, '', originalUrl);
    vi.unstubAllGlobals();
  }
});

it('confirms reset only from map settings and persists only the empty campaign save', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div'), root = createRoot(el);
  document.body.append(el);
  const [cave, crystal] = WORLD_LEVELS;
  const cleared = [...cave.levels.map(l => l.id), crystal.levels[0].id];
  const data = new Map([[SAVE_KEY, JSON.stringify(cleared)], ['lemmings-sound', 'off'], ['other', 'keep']]);
  const storage = { getItem: key => data.get(key), setItem: vi.fn((key, value) => data.set(key, value)) };
  const audio = Object.fromEntries(['setAudible', 'setWorld', 'setPlaying', 'setEnabled', 'unlock', 'dispose']
    .map(name => [name, vi.fn()]));
  const click = async target => { await act(async () => target.click()); };
  const island = id => el.querySelector(`.map-island[data-world="${id}"]`);
  try {
    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} audioController={audio} />));
    expect(island('crystal').disabled).toBe(false);
    const dialog = el.querySelector('.map-settings');
    dialog.showModal ??= () => { dialog.open = true; };
    dialog.close ??= () => { dialog.open = false; };
    await click(el.querySelector('.map-toolbar > button'));
    const reset = dialog.querySelector('.reset-progress');
    await click(reset);
    expect(dialog.querySelector('h2').textContent).toBe('¿Reiniciar el progreso?');
    expect(document.activeElement.textContent).toBe('Cancelar');
    await click(dialog.querySelector('.nuke-actions button:first-child'));
    expect(storage.setItem).not.toHaveBeenCalled();
    expect(island('crystal').disabled).toBe(false);
    await click(reset);
    await click(dialog.querySelector('.confirm-reset'));
    expect(dialog.open).toBe(false);
    expect(storage.setItem).toHaveBeenCalledExactlyOnceWith(SAVE_KEY, '[]');
    expect([...readCampaign(storage)]).toEqual([]);
    expect(data.get('lemmings-sound')).toBe('off');
    expect(data.get('other')).toBe('keep');
    expect(island('cave').querySelector('progress').value).toBe(0);
    expect(island('crystal').disabled).toBe(true);
    expect(reset.disabled).toBe(true);
    await click(island('cave'));
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    expect(el.querySelector('.reset-progress')).toBeNull();
  } finally {
    await act(async () => root.unmount());
    el.remove();
    vi.unstubAllGlobals();
  }
});

it('re-enters a visited world at level one without clearing its recorded progress', async () => {
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div'), root = createRoot(el);
  const cave = WORLD_LEVELS[0], saved = cave.levels.slice(0, 4).map(l => l.id);
  const storage = { getItem: key => key === SAVE_KEY ? JSON.stringify(saved) : null, setItem: vi.fn() };
  const click = async target => act(async () => target.click());
  const portal = () => el.querySelector('.map-island[data-world="cave"]');
  try {
    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} />));
    expect(portal().querySelector('progress').value).toBe(4);
    await click(portal());
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    await click(el.querySelectorAll('button')[1]);
    expect(portal().querySelector('progress').value).toBe(4);
    await click(portal());
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    expect(storage.setItem).not.toHaveBeenCalled();
  } finally {
    await act(async () => root.unmount());
    vi.unstubAllGlobals();
  }
});

it('fades out and in before the world-map journey, then fades into the first level of the new world', async () => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div'), root = createRoot(el);
  const [cave, crystal] = WORLD_LEVELS;
  const store = new Map([[SAVE_KEY, JSON.stringify(cave.levels.slice(1).map(l => l.id))]]);
  const storage = { getItem: key => store.get(key), setItem: (key, value) => store.set(key, value) };
  const time = async ms => act(async () => vi.advanceTimersByTime(ms));
  const click = async target => act(async () => target.click());
  const fade = () => el.querySelector('.scene-fade')?.dataset.phase;
  const journey = () => el.querySelector('.world-map').dataset.journey;
  try {
    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} />));
    await click(el.querySelector('[data-world=cave].map-island'));
    expect(fade()).toBe('out');
    expect(journey()).toBeUndefined();
    await time(FADE_HALF_MS);
    expect(fade()).toBe('in');
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    await time(FADE_HALF_MS);
    await click(el.querySelector('button'));
    await time(5000);
    expect(fade()).toBeUndefined();
    expect(el.querySelector('output').textContent).toBe(cave.levels[0].id);
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    expect(fade()).toBe('out');
    await time(FADE_HALF_MS);
    expect(fade()).toBe('in');
    expect(journey()).toBeUndefined();
    await time(FADE_HALF_MS);
    expect(fade()).toBeUndefined();
    expect(journey()).toBe('cave-crystal');
    expect(el.querySelector('[data-world=crystal].map-island').disabled).toBe(true);
    await time(JOURNEY_LEAD_MS + journeyDuration('cave', 'crystal') - 1);
    expect(journey()).toBe('cave-crystal');
    await time(1);
    expect(fade()).toBe('out');
    expect(journey()).toBe('cave-crystal');
    await time(FADE_HALF_MS);
    expect(fade()).toBe('in');
    expect(el.querySelector('output').textContent).toBe(crystal.levels[0].id);
    await time(FADE_HALF_MS);
    expect(fade()).toBeUndefined();
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});

it.each([0, 1])('rehearses the final win of world %i through the real fade and journey without saving', async index => {
  vi.useFakeTimers();
  vi.stubGlobal('matchMedia', () => ({ matches: false }));
  vi.stubGlobal('IS_REACT_ACT_ENVIRONMENT', true);
  const el = document.createElement('div'), root = createRoot(el);
  const from = WORLD_LEVELS[index], to = WORLD_LEVELS[index + 1];
  const saved = [WORLD_LEVELS[0].levels[0].id];
  const storage = { getItem: key => key === SAVE_KEY ? JSON.stringify(saved) : null, setItem: vi.fn() };
  const time = async ms => act(async () => vi.advanceTimersByTime(ms));
  const click = async target => act(async () => target.click());
  const world = id => el.querySelector(`.map-island[data-world="${id}"]`);
  const journey = () => el.querySelector('.world-map')?.dataset.journey;
  const tool = ({ onLevel }) => <button data-test-final onClick={() => onLevel(from.levels.at(-1).id)}>Practice finale</button>;
  try {
    await act(async () => root.render(<Campaign initialLocale="es" storage={storage} PreviewTools={tool} />));
    const realCount = world(from.id).querySelector('progress').value;
    // Leaving the level without winning is only a return to the map.
    await click(el.querySelector('[data-test-final]'));
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    await time(FADE_HALF_MS);
    await time(FADE_HALF_MS);
    expect(journey()).toBeUndefined();
    expect(world(from.id).querySelector('progress').value).toBe(realCount);

    await click(el.querySelector('[data-test-final]'));
    expect(el.querySelector('output').textContent).toBe(from.levels.at(-1).id);
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Finish'));
    await time(5000);
    expect(el.querySelector('.scene-fade')).toBeNull();
    expect(el.querySelector('output').textContent).toBe(from.levels.at(-1).id);
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    expect(el.querySelector('.scene-fade').dataset.phase).toBe('out');
    await time(FADE_HALF_MS);
    expect(el.querySelector('.scene-fade').dataset.phase).toBe('in');
    expect(journey()).toBeUndefined();
    expect(world(from.id).querySelector('progress').value).toBe(from.levels.length);
    await time(FADE_HALF_MS);
    expect(journey()).toBe(from.id + '-' + to.id);
    expect(world(to.id).querySelector('[data-map-tile]').dataset.locked).toBe('false');
    if (index === 0) await click(el.querySelector('.transition-skip'));
    else await time(JOURNEY_LEAD_MS + journeyDuration(from.id, to.id));
    expect(el.querySelector('.scene-fade').dataset.phase).toBe('out');
    await time(FADE_HALF_MS);
    expect(el.querySelector('.scene-fade').dataset.phase).toBe('in');
    expect(el.querySelector('output').textContent).toBe(to.levels[0].id);
    await time(FADE_HALF_MS);
    // The automatically entered level is still a practice run.
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Finish'));
    expect(storage.setItem).not.toHaveBeenCalled();
    await click([...el.querySelectorAll('button')].find(button => button.textContent === 'Map'));
    await time(FADE_HALF_MS);
    await time(FADE_HALF_MS);
    expect(journey()).toBeUndefined();
    expect(world(to.id).disabled).toBe(true);
    expect(world(from.id).querySelector('progress').value).toBe(realCount);
    expect(storage.setItem).not.toHaveBeenCalled();
    expect([...readCampaign(storage)]).toEqual(saved);
  } finally {
    await act(async () => root.unmount());
    vi.useRealTimers();
    vi.unstubAllGlobals();
  }
});
