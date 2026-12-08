import React, { useEffect, useRef } from 'react';
import { copy, GAME_NAME } from '../i18n/index.js';
import { Island } from './Island.jsx';
import './WorldMap.css';

const labels = {
  es: {
    title: 'Mapa de mundos', tagline: 'Elige un portal', cleared: 'niveles superados', complete: 'Completado',
    enter: 'Entrar', continue: 'Continuar', locked: 'Bloqueado', requires: world => `Completa ${world} para abrirlo`,
    unlocked: 'Nuevo mundo desbloqueado', map: 'Mapa de mundos', skip: 'Saltar transición',
    material: { cave: 'Roca y antorchas', crystal: 'Cuarzo y destellos', flooded: 'Basalto y agua' },
    story: { crystal: 'La roca se abre paso entre vetas de cuarzo.', flooded: 'Se oye el agua al otro lado del portal.' },
  },
  en: {
    title: 'World map', tagline: 'Choose a portal', cleared: 'levels cleared', complete: 'Completed',
    enter: 'Enter', continue: 'Continue', locked: 'Locked', requires: world => `Complete ${world} to unlock`,
    unlocked: 'New world unlocked', map: 'World map', skip: 'Skip transition',
    material: { cave: 'Rock and torchlight', crystal: 'Quartz and glimmers', flooded: 'Basalt and water' },
    story: { crystal: 'The rock gives way to veins of quartz.', flooded: 'Water echoes on the far side of the portal.' },
  },
};
export const worldMapText = locale => labels[locale];

export function WorldMap({ worlds, locale, onEnter, onLanguage, highlighted, embed }) {
  const t = labels[locale], names = copy[locale].worlds;
  const title = useRef(null);
  useEffect(() => { title.current.focus({ preventScroll: true }); }, []);
  return <main className="world-map" lang={locale} data-embedded={embed || undefined}>
    <header className="map-heading">
      <p>{t.title}</p>
      <h1 ref={title} tabIndex={-1}>{GAME_NAME}</h1>
      <span>{t.tagline}</span>
    </header>
    <div className="map-islands">
      <svg className="map-trails" viewBox="0 0 600 350" preserveAspectRatio="none" focusable="false" aria-hidden="true">
        <path d="M296 88C270 129 143 119 146 236S383 221 455 236" fill="none" stroke="#af8ed7" strokeWidth="2" strokeDasharray="2 8" />
      </svg>
      {worlds.map((world, i) => <button key={world.id} type="button" className="map-island" data-world={world.id}
          data-highlighted={highlighted === world.id || undefined} disabled={!world.unlocked}
          aria-label={`${names[world.id]}: ${world.count}/${world.levels.length} ${t.cleared}. ${world.unlocked ? t.enter : t.requires(names[worlds[i - 1].id])}`}
          onClick={() => onEnter(world.id)}>
        <Island world={world.id} locked={!world.unlocked} />
        <span className="island-title"><span className="island-index">{String(i + 1).padStart(2, '0')}</span>{names[world.id]}</span>
        <span className="island-material">{t.material[world.id]}</span>
        <progress value={world.count} max={world.levels.length} aria-hidden="true" />
        <span className="island-count">{world.count}/{world.levels.length} {t.cleared}</span>
        <span className="island-state">{!world.unlocked ? t.locked : world.complete ? t.complete : world.count ? t.continue : t.enter}</span>
      </button>)}
    </div>
    {!embed && <label className="map-language">{copy[locale].ui.language}
      <select value={locale} onChange={event => onLanguage(event.target.value)}>
        <option value="es" lang="es">Español</option><option value="en" lang="en">English</option>
      </select>
    </label>}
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
