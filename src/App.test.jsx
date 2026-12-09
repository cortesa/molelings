import { expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import App, { embedFromSearch } from './App';
import { localeFromSettings } from './i18n/index.js';
import { SKILL_IDS } from './game/skills/catalog.js';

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
    await act(async () => root.render(<App initialLocale="es" />));
    expect(el.querySelector('main').getAttribute('aria-label')).toBe('Molelings');
    expect(el.querySelector('h1')).toBeNull();
    expect(el.querySelector('canvas')?.width).toBe(640);
    expect(el.querySelector('canvas')?.height).toBe(312);
    const panel = el.querySelector('.control-panel');
    expect(panel.querySelector('canvas').getAttribute('aria-hidden')).toBe('true');
    const build = panel.querySelector('button[data-icon="build"]');
    const block = panel.querySelector('button[data-icon="block"]');
    expect(el.querySelector('select[aria-label=Nivel]')).toBeNull();
    expect(block.getAttribute('aria-pressed')).toBe('true');
    expect([...panel.querySelectorAll('.skill-tile')].map(button => button.dataset.icon)).toEqual(SKILL_IDS);
    expect(build.disabled).toBe(true);
    expect(build.textContent).toBe('0');
    expect(build.getAttribute('aria-pressed')).toBe('false');
    await act(async () => build.click());
    expect(block.getAttribute('aria-pressed')).toBe('true');
    expect(block.getAttribute('aria-label')).toContain(block.title);
    expect(block.textContent).toBe('1');
    expect(panel.querySelector('.apply').disabled).toBe(true);
    for (const dialog of el.querySelectorAll('dialog')) {
      dialog.showModal ??= () => { dialog.open = true; };
      dialog.close ??= () => { dialog.open = false; };
    }
    const settings = el.querySelector('.screen .board-settings');
    const settingsDialog = el.querySelector('.settings-dialog');
    const hud = el.querySelector('.screen .board-hud');
    expect(settings.getAttribute('aria-label')).toBe('Ajustes');
    expect(el.querySelector('.board-pause, .effort')).toBeNull();
    expect(settings.disabled).toBe(false);
    expect(el.querySelector('.board-cta').textContent).toBe('Jugar');

    await act(async () => settings.click());
    expect(settingsDialog.open).toBe(true);
    expect(settingsDialog.querySelector('[aria-label=Sonido]')).not.toBeNull();
    await act(async () => settingsDialog.querySelector('.dialog-actions button').click());
    expect(el.querySelector('.board-cta').textContent).toBe('Jugar');

    await act(async () => el.querySelector('.board-cta').click());
    expect(el.querySelector('.board-cta')).toBeNull();
    expect(block.getAttribute('aria-pressed')).toBe('true');
    const apply = panel.querySelector('.apply');
    expect(apply.disabled).toBe(true);
    await act(async () => {
      for (let time = 0; time <= 1000; time += 50) nextFrame(time);
    });
    expect(apply.disabled).toBe(true);
    expect(el.querySelector('.screen .board-nuke').disabled).toBe(true);
    expect(hud.textContent).toContain('13s');
    await act(async () => {
      for (let time = 1050; time <= 1500; time += 50) nextFrame(time);
    });
    expect(apply.disabled).toBe(false);

    await act(async () => settings.click());
    expect(settingsDialog.open).toBe(true);
    expect(settingsDialog.textContent).toContain('PAUSA');
    const frozenScore = hud.textContent;
    await act(async () => {
      for (let time = 1550; time <= 7550; time += 50) nextFrame(time);
    });
    expect(hud.textContent).toBe(frozenScore);
    expect(apply.disabled).toBe(true);

    const changeLanguage = async value => {
      const language = settingsDialog.querySelector('select');
      await act(async () => {
        language.value = value;
        language.dispatchEvent(new Event('change', { bubbles: true }));
      });
    };
    await changeLanguage('en');
    expect(document.documentElement.lang).toBe('en');
    expect(settingsDialog.textContent).toContain('PAUSED');
    expect(el.querySelector('.round-name').textContent).toContain('Turn Around');
    expect(apply.textContent).toBe('Apply to leader');
    await changeLanguage('es');
    await act(async () => settingsDialog.dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(settingsDialog.open).toBe(false);
    expect(apply.disabled).toBe(false);
    const reservedHints = [...el.querySelectorAll('.hint-size')];
    expect(reservedHints.some(hint => hint.textContent === 'Bloqueador asignado.')).toBe(true);
    expect(reservedHints.every(hint => hint.getAttribute('aria-hidden') === 'true')).toBe(true);
    await act(async () => apply.click());
    expect(el.querySelector('p.hint').textContent).toBe('Bloqueador asignado.');
    expect([...el.querySelectorAll('.hint-size')]).toEqual(reservedHints);
    expect(block.disabled).toBe(true);
    expect(block.textContent).toBe('0');
    expect(block.getAttribute('aria-pressed')).toBe('false');
    expect(apply.disabled).toBe(true);
    const nuke = el.querySelector('.screen .board-nuke');
    expect(nuke.disabled).toBe(false);
    expect(hud.nextElementSibling).toBe(nuke);
    expect(panel.querySelector('[data-icon="nuke"]')).toBeNull();
    const dialog = el.querySelector('.nuke-dialog');
    // jsdom has HTMLDialogElement but doesn't implement the modal methods.
    dialog.showModal ??= () => { dialog.open = true; };
    dialog.close ??= () => { dialog.open = false; };
    const frame = el.querySelector('.board-controls');
    let bounds = { left: 80, top: 100, width: 600, height: 300 };
    frame.getBoundingClientRect = () => bounds;
    await act(async () => nuke.click());
    expect(dialog.open).toBe(true);
    expect(dialog.style.getPropertyValue('--frame-x')).toBe('380px');
    expect(dialog.style.getPropertyValue('--frame-y')).toBe('250px');
    bounds = { left: 12, top: 32, width: 320, height: 240 };
    window.dispatchEvent(new Event('resize'));
    expect(dialog.style.getPropertyValue('--frame-x')).toBe('172px');
    expect(dialog.style.getPropertyValue('--frame-y')).toBe('152px');
    expect(dialog.style.getPropertyValue('--frame-width')).toBe('320px');
    expect(document.activeElement).toBe(dialog.querySelector('button'));
    expect(el.querySelector('p.hint').textContent).toBe('Bloqueador asignado.');
    await act(async () => dialog.querySelector('button').click());
    expect(dialog.open).toBe(false);
    expect(el.querySelector('.board-cta')).toBeNull();
    await act(async () => nuke.click());
    await act(async () => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(dialog.open).toBe(false);
    expect(nuke.disabled).toBe(false);
    await act(async () => nuke.click());
    await act(async () => dialog.querySelector('button:last-child').click());
    expect(dialog.open).toBe(false);
    expect(nuke.disabled).toBe(true);
    expect(el.querySelector('p.hint').textContent).toContain('cuenta atrás');
    await act(async () => {
      for (let time = 0; time <= 4100; time += 50) nextFrame(time);
    });
    expect(el.querySelector('.board-cta').textContent).toBe('Reiniciar');
    await act(async () => root.render(<App key="barranco" initialLocale="es" campaign={{ initialLevel: 'barranco' }} />));
    const buildInRavine = el.querySelector('button[data-icon="build"]');
    expect(buildInRavine.getAttribute('aria-pressed')).toBe('true');
    expect(buildInRavine.disabled).toBe(false);
    const blockInRavine = el.querySelector('button[data-icon="block"]');
    expect(blockInRavine.disabled).toBe(true);
    expect(blockInRavine.textContent).toBe('0');
    expect([...el.querySelectorAll('.skill-tile')].map(button => button.dataset.icon)).toEqual(SKILL_IDS);
    expect(el.querySelector('.board-cta').textContent).toBe('Jugar');

    for (const [id, skill, feedback] of [['grieta', 'blast', 'Mecha encendida'],
      ['bajo-la-roca', 'dig', 'Excavación iniciada']]) {
      await act(async () => root.render(<App key={id} initialLocale="es" campaign={{ initialLevel: id }} />));
      const skillButton = el.querySelector(`button[data-icon="${skill}"]`);
      expect(skillButton.getAttribute('aria-pressed')).toBe('true');
      await act(async () => el.querySelector('.board-cta').click());
      await act(async () => {
        for (let time = 0; time <= 1500; time += 50) nextFrame(time);
      });
      await act(async () => el.querySelector('.apply').click());
      expect(skillButton.disabled).toBe(true);
      expect(el.querySelector('p.hint').textContent).toContain(feedback);
    }

  } finally {
    await act(async () => root.unmount());
    el.remove();
    getContext.mockRestore();
    raf.mockRestore();
    visibility.mockRestore();
    vi.unstubAllGlobals();
  }
});

it('opts into a chrome-free lobby view without removing game controls', () => {
  expect(embedFromSearch('?embed=1&foo=anything')).toBe(true);
  for (const search of ['', '?embed=0', '?embed=true', '?mode=iframe']) expect(embedFromSearch(search)).toBe(false);
  const lobby = renderToStaticMarkup(<App embed initialLocale="es" />);
  const standalone = renderToStaticMarkup(<App embed={false} initialLocale="es" />);
  expect(lobby).toContain('data-embed="true"');
  expect(lobby).not.toContain('PROTOTIPO TÁCTIL');
  expect(lobby).not.toContain('level-picker');
  expect(lobby).not.toContain('board-language');
  expect(standalone).not.toContain('data-embed');
  expect(standalone).not.toContain('PROTOTIPO TÁCTIL');
  for (const label of ['Jugar', 'Nivel', 'Aplicar al líder', 'Sonido', 'Ajustes', 'Marcador', 'Nuke']) {
    expect(lobby).toContain(label);
  }
});

it('renders a fully English lobby view when launched with lang=en', () => {
  const params = '?embed=1&lang=en';
  const markup = renderToStaticMarkup(<App embed={embedFromSearch(params)} initialLocale={localeFromSettings(params)} />);
  for (const text of ['lang="en"', 'aria-label="Molelings"', 'Turn Around', 'Apply to leader', 'Settings', 'Sound', 'Play', 'Score', 'Activate Nuke?']) {
    expect(markup).toContain(text);
  }
  for (const spanish of ['Jugar', 'Pausar', 'Aplicar al líder', 'La chimenea']) {
    expect(markup).not.toContain(spanish);
  }
  const dom = new DOMParser().parseFromString(markup, 'text/html');
  expect(dom.querySelector('.round-name span:not([aria-hidden])').textContent).toBe('1. Turn Around');
});
