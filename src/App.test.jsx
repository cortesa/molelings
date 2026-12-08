import { expect, it, vi } from 'vitest';
import React, { act } from 'react';
import { createRoot } from 'react-dom/client';
import { renderToStaticMarkup } from 'react-dom/server';
import App, { embedFromSearch } from './App';
import { localeFromSettings } from './i18n/index.js';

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
    expect(el.querySelector('h1')?.textContent).toBe('Molelings');
    expect(el.querySelector('canvas')?.width).toBe(640);
    expect(el.querySelector('canvas')?.height).toBe(312);
    const panel = el.querySelector('.control-panel');
    expect(panel.querySelector('canvas').getAttribute('aria-hidden')).toBe('true');
    const build = panel.querySelector('button[data-icon="build"]');
    const block = panel.querySelector('button[data-icon="block"]');
    const levelPicker = el.querySelector('select');
    expect(levelPicker.value).toBe('media-vuelta');
    expect(block.getAttribute('aria-pressed')).toBe('true');
    expect(build.disabled).toBe(true);
    expect(panel.querySelector('.apply').disabled).toBe(true);
    const speaker = el.querySelector('.screen .board-sound');
    const pause = el.querySelector('.screen .board-pause');
    expect(pause.disabled).toBe(true);
    const start = el.querySelector('.screen .board-cta');
    expect(start.textContent).toBe('Jugar');
    expect(speaker.getAttribute('aria-label')).toBe('Sonido');
    await act(async () => start.click());
    expect(el.querySelector('.board-cta')).toBeNull();
    expect(block.getAttribute('aria-pressed')).toBe('true');
    const apply = panel.querySelector('.apply');
    expect(apply.disabled).toBe(true);
    await act(async () => {
      for (let time = 0; time <= 1000; time += 50) nextFrame(time);
    });
    expect(apply.disabled).toBe(true);
    expect(el.querySelector('.screen .board-nuke').disabled).toBe(true);
    expect(el.querySelector('.stats').textContent).toContain('13s');
    await act(async () => {
      for (let time = 1050; time <= 1500; time += 50) nextFrame(time);
    });
    expect(apply.disabled).toBe(false);
    await act(async () => pause.click());
    expect(el.querySelector('.paused')?.textContent).toBe('PAUSA');
    expect(pause.getAttribute('aria-label')).toBe('Continuar');
    expect(el.querySelector('.board-cta')).toBeNull();
    await act(async () => pause.click());
    expect(pause.getAttribute('aria-label')).toBe('Pausar');
    expect(el.querySelector('.paused')).toBeNull();
    await act(async () => pause.click());
    expect(apply.textContent).toBe('Aplicar al líder');
    await act(async () => apply.click());
    expect(el.querySelector('.hint').textContent).toBe('Bloqueador asignado.');
    const originalUrl = window.location.href;
    const language = el.querySelector('.language-picker');
    try {
      await act(async () => {
        language.value = 'en';
        language.dispatchEvent(new Event('change', { bubbles: true }));
      });
      expect(document.documentElement.lang).toBe('en');
      expect(new URL(window.location.href).searchParams.get('lang')).toBe('en');
      expect(el.querySelector('h1').textContent).toBe('Molelings');
      expect(el.querySelector('.paused').textContent).toBe('PAUSED');
      expect(el.querySelector('.hint').textContent).toBe('Blocker assigned.');
      expect(levelPicker.value).toBe('media-vuelta');
      expect(block.disabled).toBe(true);
      expect(apply.textContent).toBe('Apply to leader');
      expect(el.querySelector('dialog h2').textContent).toBe('Activate Nuke?');
      await act(async () => {
        language.value = 'es';
        language.dispatchEvent(new Event('change', { bubbles: true }));
      });
      expect(el.querySelector('.hint').textContent).toBe('Bloqueador asignado.');
    } finally {
      window.history.replaceState(window.history.state, '', originalUrl);
    }
    expect(block.disabled).toBe(true);
    expect(apply.disabled).toBe(true);
    const nuke = el.querySelector('.screen .board-nuke');
    expect(nuke.disabled).toBe(false);
    expect(panel.querySelector('[data-icon="nuke"]')).toBeNull();
    const dialog = el.querySelector('dialog');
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
    expect(el.querySelector('.hint').textContent).toBe('Bloqueador asignado.');
    await act(async () => dialog.querySelector('button').click());
    expect(dialog.open).toBe(false);
    expect(el.querySelector('.paused')?.textContent).toBe('PAUSA');
    await act(async () => nuke.click());
    await act(async () => dialog.dispatchEvent(new Event('cancel', { cancelable: true })));
    expect(dialog.open).toBe(false);
    expect(nuke.disabled).toBe(false);
    await act(async () => nuke.click());
    await act(async () => dialog.querySelector('button:last-child').click());
    expect(dialog.open).toBe(false);
    expect(nuke.disabled).toBe(true);
    expect(el.querySelector('.hint').textContent).toContain('cuenta atrás');
    await act(async () => {
      for (let time = 0; time <= 4100; time += 50) nextFrame(time);
    });
    expect(el.querySelector('.board-cta').textContent).toBe('Reiniciar');
    await act(async () => {
      levelPicker.value = 'barranco';
      levelPicker.dispatchEvent(new Event('change', { bubbles: true }));
    });
    expect(build.getAttribute('aria-pressed')).toBe('true');
    expect(build.disabled).toBe(false);
    expect(block.disabled).toBe(true);
    expect(el.querySelector('.board-cta').textContent).toBe('Jugar');
    await act(async () => {
      levelPicker.value = 'grieta';
      levelPicker.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const blast = panel.querySelector('button[data-icon="blast"]');
    expect(blast.getAttribute('aria-pressed')).toBe('true');
    await act(async () => el.querySelector('.board-cta').click());
    await act(async () => {
      for (let time = 0; time <= 1500; time += 50) nextFrame(time);
    });
    await act(async () => apply.click());
    expect(blast.disabled).toBe(true);
    expect(el.querySelector('.hint').textContent).toContain('Mecha encendida');
    expect(nuke.disabled).toBe(false);
    await act(async () => pause.click());
    await act(async () => {
      levelPicker.value = 'bajo-la-roca';
      levelPicker.dispatchEvent(new Event('change', { bubbles: true }));
    });
    const dig = panel.querySelector('button[data-icon="dig"]');
    expect(dig.getAttribute('aria-pressed')).toBe('true');
    await act(async () => el.querySelector('.board-cta').click());
    await act(async () => {
      for (let time = 0; time <= 1500; time += 50) nextFrame(time);
    });
    await act(async () => apply.click());
    expect(dig.disabled).toBe(true);
    expect(el.querySelector('.hint').textContent).toContain('Excavación iniciada');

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
  expect(standalone).not.toContain('data-embed');
  expect(standalone).toContain('PROTOTIPO TÁCTIL');
  for (const label of ['Jugar', 'Nivel', 'Aplicar al líder', 'Sonido', 'Pausar', 'Nuke']) {
    expect(lobby).toContain(label);
  }
});

it('renders a fully English lobby view when launched with lang=en', () => {
  const params = '?embed=1&lang=en';
  const markup = renderToStaticMarkup(<App embed={embedFromSearch(params)} initialLocale={localeFromSettings(params)} />);
  for (const text of ['lang="en"', 'aria-label="Molelings"', 'Turn Around', 'The Chimney', 'Apply to leader', 'Pause', 'Sound', 'Play', 'Walking', 'Activate Nuke?']) {
    expect(markup).toContain(text);
  }
  for (const spanish of ['Jugar', 'Pausar', 'Aplicar al líder', 'La chimenea', 'language-picker']) {
    expect(markup).not.toContain(spanish);
  }
});
