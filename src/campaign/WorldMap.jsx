import React, { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { copy, GAME_NAME } from '../i18n/index.js';
import { Island } from './Island.jsx';
import { MapScene } from './MapScene.jsx';
import { GearIcon, SettingsOptions } from '../GameSettings.jsx';
import { MapWordmark } from './MapWordmark.jsx';
import { useBoardDialog } from '../useBoardDialog.js';
import './WorldMap.css';

const labels = {
  es: {
    cleared: 'niveles superados',
    enter: 'Entrar', requires: world => `Completa ${world} para abrirlo`,
    resetProgress: 'Reiniciar progreso', resetQuestion: '¿Reiniciar el progreso?',
    resetDetail: 'Se borrarán los niveles superados y los mundos desbloqueados. Volverás al primer nivel de Cueva.',
    unlocked: 'Nuevo mundo desbloqueado', map: 'Mapa de mundos', skip: 'Saltar transición',
    story: { crystal: 'La roca se abre paso entre vetas de cuarzo.', flooded: 'Se oye el agua al otro lado del portal.' },
  },
  en: {
    cleared: 'levels cleared',
    enter: 'Enter', requires: world => `Complete ${world} to unlock`,
    resetProgress: 'Reset progress', resetQuestion: 'Reset your progress?',
    resetDetail: 'Cleared levels and unlocked worlds will be erased. You’ll go back to the first level of Cave.',
    unlocked: 'New world unlocked', map: 'World map', skip: 'Skip transition',
    story: { crystal: 'The rock gives way to veins of quartz.', flooded: 'Water echoes on the far side of the portal.' },
  },
};
export const worldMapText = locale => labels[locale];

function MapSettings({ frame, locale, onLanguage, sound, onToggleSound, canReset, onReset }) {
  const ui = copy[locale].ui, t = labels[locale];
  const id = useId();
  const modal = useRef(null), close = useRef(null), cancel = useRef(null), reset = useRef(null);
  const [view, setView] = useState(null);
  const confirming = view === 'reset';
  useBoardDialog(view !== null, modal, frame, close);
  useLayoutEffect(() => {
    if (confirming) cancel.current?.focus({ preventScroll: true });
  }, [confirming]);
  const stop = () => setView(null);

  return <div className="map-toolbar">
    <button className="game-setting game-setting-gear" type="button" aria-label={ui.settings}
      title={ui.settings} aria-haspopup="dialog" onClick={() => setView('settings')}>
      <GearIcon />
    </button>
    <dialog ref={modal} className="board-dialog settings-dialog map-settings"
      aria-labelledby={id + '-title'} aria-describedby={confirming ? id + '-warning' : undefined}
      onCancel={event => {
        event.preventDefault();
        if (confirming) {
          setView('settings');
          requestAnimationFrame(() => reset.current?.focus({ preventScroll: true }));
        } else stop();
      }}>
      <h2 id={id + '-title'}>{confirming ? t.resetQuestion : ui.settings}</h2>
      <div hidden={confirming}>
        <SettingsOptions sound={sound} locale={locale} onToggleSound={onToggleSound} onLanguage={onLanguage} t={ui} />
        <div className="dialog-actions">
          <button type="button" ref={reset} className="reset-progress" disabled={!canReset}
            onClick={() => setView('reset')}>{t.resetProgress}</button>
          <button type="button" ref={close} onClick={stop}>{ui.close}</button>
        </div>
      </div>
      {confirming && <>
        <p id={id + '-warning'}>{t.resetDetail}</p>
        <div className="dialog-actions nuke-actions">
          <button type="button" ref={cancel} onClick={() => {
            setView('settings');
            requestAnimationFrame(() => reset.current?.focus({ preventScroll: true }));
          }}>{ui.cancel}</button>
          <button type="button" className="confirm-reset" onClick={() => { onReset(); stop(); }}>
            {t.resetProgress}
          </button>
        </div>
      </>}
    </dialog>
  </div>;
}

export function WorldMap({ worlds, locale, onEnter, onLanguage, highlighted, embed, sound, onToggleSound, canReset, onReset }) {
  const t = labels[locale], names = copy[locale].worlds;
  const title = useRef(null), frame = useRef(null);
  useEffect(() => { title.current.focus({ preventScroll: true }); }, []);
  return <main ref={frame} className="world-map" lang={locale} data-embedded={embed || undefined}>
    <MapScene worldTiles />
    <MapSettings frame={frame} locale={locale} onLanguage={onLanguage} sound={sound}
      onToggleSound={onToggleSound} canReset={canReset} onReset={onReset} />
    <header className="map-heading">
      <h1 ref={title} tabIndex={-1}><span className="map-wordmark-name">{GAME_NAME}</span><MapWordmark /></h1>
    </header>
    <div className="map-islands">
      {worlds.map((world, i) => <button key={world.id} type="button" className="map-island" data-world={world.id}
          data-highlighted={highlighted === world.id || undefined} disabled={!world.unlocked}
          aria-label={`${names[world.id]}: ${world.count}/${world.levels.length} ${t.cleared}. ${world.unlocked ? t.enter : t.requires(names[worlds[i - 1].id])}`}
          onClick={() => onEnter(world.id)}>
        <span className="island-title">{names[world.id]}</span>
        <span className="island-art island-slot" data-map-tile={world.id} data-locked={!world.unlocked} aria-hidden="true" />
        <span className="island-progress" aria-hidden="true">
          <progress value={world.count} max={world.levels.length} />
          <span className="island-count" style={{ '--progress-fill': `${100 * world.count / world.levels.length}%` }}>{world.count}/{world.levels.length}</span>
        </span>
      </button>)}
    </div>
  </main>;
}

export const WORLD_TRANSITION_MS = 2600;

export function WorldTransition({ from, to, locale, onDone }) {
  const t = labels[locale], names = copy[locale].worlds;
  const title = useRef(null);
  useEffect(() => {
    title.current.focus({ preventScroll: true });
    const timer = window.setTimeout(onDone, WORLD_TRANSITION_MS);
    return () => window.clearTimeout(timer);
  }, [onDone]);
  return <main className="world-transition" data-world={to} lang={locale}
      style={{ '--portal-duration': `${WORLD_TRANSITION_MS}ms` }}>
    <MapScene />
    <div className="transition-scene" aria-hidden="true">
      <div className="transition-departure"><Island world={from} /></div>
      <div className="transition-arrival"><Island world={to} /></div>
      <div className="transition-rings" />
    </div>
    <div className="transition-copy">
      <p>{t.unlocked}</p>
      <h1 ref={title} tabIndex={-1}>{names[to]}</h1>
      <span>{t.story[to]}</span>
    </div>
    <button className="transition-skip" type="button" onClick={onDone}>{t.skip}</button>
  </main>;
}
