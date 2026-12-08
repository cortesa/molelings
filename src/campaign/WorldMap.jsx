import React, { useEffect, useRef } from 'react';
import { copy, GAME_NAME } from '../i18n/index.js';
import { Island } from './Island.jsx';
import { MapScene } from './MapScene.jsx';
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

export function WorldMap({ worlds, locale, onEnter, onLanguage, highlighted, embed, sound, onToggleSound }) {
  const t = labels[locale], names = copy[locale].worlds;
  const title = useRef(null);
  useEffect(() => { title.current.focus({ preventScroll: true }); }, []);
  return <main className="world-map" lang={locale} data-embedded={embed || undefined}>
    <MapScene worldTiles />
    <div className="map-toolbar">
      <select className="map-language-toggle" aria-label={copy[locale].ui.language} value={locale}
        onChange={event => onLanguage(event.target.value)}>
        <option value="es" lang="es">ES</option><option value="en" lang="en">EN</option>
      </select>
    <button className="map-sound" type="button" aria-label={copy[locale].ui.sound} aria-pressed={sound}
      title={sound ? copy[locale].ui.mute : copy[locale].ui.unmute} onClick={onToggleSound}>
      <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
        <path fill="currentColor" d="M1 6h3l4-4h1v12H8l-4-4H1z" />
        <path fill="currentColor" d={sound ? 'M11 3h2v2h2v6h-2v2h-2v-2h2V5h-2z'
          : 'M10 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z'} />
      </svg>
    </button>
    </div>
    <header className="map-heading">
      <p>{t.title}</p>
      <h1 ref={title} tabIndex={-1}>{GAME_NAME}</h1>
      <span>{t.tagline}</span>
    </header>
    <div className="map-islands">
      {worlds.map((world, i) => <button key={world.id} type="button" className="map-island" data-world={world.id}
          data-highlighted={highlighted === world.id || undefined} disabled={!world.unlocked}
          aria-label={`${names[world.id]}: ${world.count}/${world.levels.length} ${t.cleared}. ${world.unlocked ? t.enter : t.requires(names[worlds[i - 1].id])}`}
          onClick={() => onEnter(world.id)}>
        <span className="island-art island-slot" data-map-tile={world.id} data-locked={!world.unlocked} aria-hidden="true" />
        <span className="island-title"><span className="island-index">{String(i + 1).padStart(2, '0')}</span>{names[world.id]}</span>
        <span className="island-material">{t.material[world.id]}</span>
        <progress value={world.count} max={world.levels.length} aria-hidden="true" />
        <span className="island-count">{world.count}/{world.levels.length} {t.cleared}</span>
        <span className="island-state">{!world.unlocked ? t.locked : world.complete ? t.complete : world.count ? t.continue : t.enter}</span>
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
