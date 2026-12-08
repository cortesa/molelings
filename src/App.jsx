import React, { useEffect, useState } from 'react';
import { SKILL_IDS } from './game/skills/catalog.js';
import { WORLD_LEVELS } from './game/levels.js';
import { useGame } from './game/useGame.js';
import { DISPLAY_SCALE } from './game/paint.js';
import { ControlPanel } from './ControlPanel.jsx';
import { BoardControls } from './BoardControls.jsx';
import { copy, GAME_NAME, levelCopy, localeFromSettings, messageCopy } from './i18n/index.js';
import { worldMapText } from './campaign/WorldMap.jsx';
import './App.css';
import './Embed.css';

function EffortMeter({ activity, compact, locale }) {
  const { action, factor } = activity;
  const speed = factor.toLocaleString(locale, { maximumFractionDigits: 2 });
  return (
    <div className="effort">
      <label htmlFor="effort">{!compact && copy[locale].ui.pace + ' · '}{copy[locale].effort[action]}</label>
      <meter id="effort" min={0} max={100} value={factor * 100} />
      <span className="effort-value">{Math.round(factor * 100)}%<span className="effort-factor"> · ×{speed}</span></span>
    </div>
  );
}

export function embedFromSearch(search = globalThis.location?.search) {
  return new URLSearchParams(search).get('embed') === '1';
}

export default function App({ embed = embedFromSearch(), initialLocale = localeFromSettings(), campaign, onLocaleChange } = {}) {
  const game = useGame(campaign?.initialLevel);
  const [locale, setLocale] = useState(initialLocale);
  const t = copy[locale].ui;
  const map = worldMapText(locale);
  const reportWin = campaign?.onWin;
  const { status, view, levelNumber } = game;
  const level = view.definition;
  const { title, hint, boardLabel } = levelCopy(level, locale);
  const worlds = campaign ? WORLD_LEVELS.filter(world => world.id === campaign.world) : WORLD_LEVELS;
  const localNumber = campaign ? worlds[0].levels.findIndex(item => item.id === level.id) + 1 : levelNumber;
  const backAfterWin = !!campaign && (campaign.unlock || localNumber === worlds[0].levels.length);
  const boardGame = backAfterWin && status === 'finished' && view.result === 'win'
    ? { ...game, primaryLabel: campaign.unlock ? t.nextWorld : map.map, toggle: campaign.goToMap }
    : game;
  const goal = level.goal, total = level.releaseTicks.length;
  const left = total - view.saved - view.lost;
  const guardRemains = left === 1 && view.guardRemains;
  const skills = SKILL_IDS.filter(id => embed ? level.tools[id] > 0 : id !== 'swim' || level.world === 'flooded')
    .map(id => ({ id, name: copy[locale].skills[id][0] }));

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);

  useEffect(() => {
    if (status === 'finished' && view.result === 'win') reportWin?.(level.id);
  }, [reportWin, status, view.result, level.id]);

  function changeLanguage(event) {
    const next = event.target.value;
    setLocale(next);
    if (onLocaleChange) { onLocaleChange(next); return; }
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState(window.history.state, '', url);
  }

  const board = (
    <div className="screen" style={{ '--board-aspect': view.width / view.height }}>
      <canvas ref={game.canvas} width={view.width * DISPLAY_SCALE} height={view.height * DISPLAY_SCALE}
        aria-label={view.exitClosed ? boardLabel + ' ' + t.exitClosed : boardLabel} />
      <BoardControls game={boardGame} goal={goal} total={total} world={level.world} t={t} />
    </div>
  );
  return (
    <main className="game" lang={locale} data-embed={embed || undefined} aria-label={embed ? GAME_NAME : undefined}
      style={embed ? { '--board-aspect': view.width / view.height } : undefined}
      onClickCapture={game.unlockAudio} onKeyDownCapture={game.unlockAudio}>
      {!embed && <header className="heading">
        <p>{t.strapline}</p>
        <h1>{GAME_NAME}</h1>
      </header>}
      <section className="cabinet" aria-label={`${t.level} ${localNumber}: ${title}`}>
        <div className="stats">
          <label className="level-picker"><span className="level-caption">{t.level.toLocaleUpperCase(locale)}</span>
            <select aria-label={t.level} value={level.id} onChange={event => game.selectLevel(event.target.value)} disabled={status === 'running'}>
              {worlds.map(({ id, levels }) => <optgroup key={id} label={copy[locale].worlds[id]}>
                {levels.map((item, i) => <option key={item.id} value={item.id}>{i + 1}. {levelCopy(item, locale).title}</option>)}
              </optgroup>)}
            </select>
          </label>
          <span className="stat">{t.safe} <strong>{view.saved}/{total}</strong></span>
          <span className="stat">{t.time} <strong>{view.seconds}s</strong></span>
        </div>
        <EffortMeter activity={view.activity} compact={embed} locale={locale} />
        {embed ? <div className="board-space">{board}</div> : board}
        <ControlPanel skills={skills} game={game} t={t} />
        {status !== 'finished' && <p className="hint" aria-live="polite">{messageCopy(game.message, locale) || hint}</p>}
      </section>
      <footer className="foot">
        {campaign && <button className="campaign-back" type="button" disabled={status === 'running' || game.confirmingNuke}
          onClick={campaign.goToMap}>{map.map}</button>}
        {view.saved >= goal && status !== 'finished'
          ? <span role="status">{guardRemains ? t.guardRemains : t.goalMet(left)}</span>
          : <span>{t.goal(goal, view.lost)}{view.leftBehind > 0 && ' · ' + t.leftBehind(view.leftBehind)}</span>}
        {!embed && <select className="language-picker" aria-label={t.language} value={locale} onChange={changeLanguage}>
          <option value="es" lang="es">Español</option>
          <option value="en" lang="en">English</option>
        </select>}
      </footer>
    </main>
  );
}
