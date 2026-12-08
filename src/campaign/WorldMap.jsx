import React, { useEffect, useRef } from 'react';
import { copy, GAME_NAME } from '../i18n/index.js';
import { Island } from './Island.jsx';
import { MapScene } from './MapScene.jsx';
import { LanguageSelect, SoundButton } from '../GameSettings.jsx';
import { MapWordmark } from './MapWordmark.jsx';
import './WorldMap.css';

const labels = {
  es: {
    title: 'Mapa de mundos', tagline: 'Elige un portal', cleared: 'niveles superados',
    enter: 'Entrar', requires: world => `Completa ${world} para abrirlo`,
    unlocked: 'Nuevo mundo desbloqueado', map: 'Mapa de mundos', skip: 'Saltar transición',
    story: { crystal: 'La roca se abre paso entre vetas de cuarzo.', flooded: 'Se oye el agua al otro lado del portal.' },
  },
  en: {
    title: 'World map', tagline: 'Choose a portal', cleared: 'levels cleared',
    enter: 'Enter', requires: world => `Complete ${world} to unlock`,
    unlocked: 'New world unlocked', map: 'World map', skip: 'Skip transition',
    story: { crystal: 'The rock gives way to veins of quartz.', flooded: 'Water echoes on the far side of the portal.' },
  },
};
export const worldMapText = locale => labels[locale];

export function WorldMap({ worlds, locale, onEnter, onLanguage, highlighted, embed, sound, onToggleSound }) {
  const t = labels[locale], names = copy[locale].worlds;
  const title = useRef(null);
  useEffect(() => { title.current.focus({ preventScroll: true }); }, []);
  return <main className="world-map" lang={locale} data-embedded={embed || undefined}>
    <MapScene worldTiles />
    <div className="map-toolbar">
      <LanguageSelect locale={locale} onLanguage={onLanguage} t={copy[locale].ui} />
      <SoundButton className="map-sound" enabled={sound} onToggle={onToggleSound} t={copy[locale].ui} />
    </div>
    <header className="map-heading">
      <h1 ref={title} tabIndex={-1}><span className="map-wordmark-name">{GAME_NAME}</span><MapWordmark /></h1>
      <span>{t.tagline}</span>
    </header>
    <div className="map-islands">
      {worlds.map((world, i) => <button key={world.id} type="button" className="map-island" data-world={world.id}
          data-highlighted={highlighted === world.id || undefined} disabled={!world.unlocked}
          aria-label={`${names[world.id]}: ${world.count}/${world.levels.length} ${t.cleared}. ${world.unlocked ? t.enter : t.requires(names[worlds[i - 1].id])}`}
          onClick={() => onEnter(world.id)}>
        <span className="island-art island-slot" data-map-tile={world.id} data-locked={!world.unlocked} aria-hidden="true" />
        <span className="island-title">{names[world.id]}</span>
        <span className="island-progress" aria-hidden="true">
          <progress value={world.count} max={world.levels.length} />
          <span className="island-count">{world.count}/{world.levels.length}</span>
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
