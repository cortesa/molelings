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

function EffortMeter({ activity, locale }) {
  const { action, factor } = activity;
  return <div className="effort">
    <label htmlFor="effort">{copy[locale].effort[action]}</label>
    <meter id="effort" min={0} max={100} value={factor * 100} />
    <span>{Math.round(factor * 100)}%</span>
  </div>;
}

export function embedFromSearch(search = globalThis.location?.search) {
  return new URLSearchParams(search).get('embed') === '1';
}

export default function App({ embed = embedFromSearch(), initialLocale = localeFromSettings(), campaign,
  onLocaleChange, audio } = {}) {
  const game = useGame(campaign?.initialLevel, audio);
  const [locale, setLocale] = useState(initialLocale);
  const t = copy[locale].ui;
  const map = worldMapText(locale);
  const reportWin = campaign?.onWin;
  const { status, view } = game;
  const level = view.definition;
  const { title, hint, boardLabel } = levelCopy(level, locale);
  const world = WORLD_LEVELS.find(candidate => candidate.id === level.world) ?? WORLD_LEVELS[0];
  const localNumber = world.levels.findIndex(item => item.id === level.id) + 1;
  const backAfterWin = !!campaign && (campaign.practice || campaign.unlock || localNumber === world.levels.length);
  const boardGame = backAfterWin && status === 'finished' && view.result === 'win'
    ? { ...game, primaryLabel: campaign.unlock ? t.nextWorld : map.map, toggle: campaign.goToMap }
    : game;
  const goal = level.goal, total = level.releaseTicks.length;
  const left = total - view.saved - view.lost;
  const skills = SKILL_IDS.filter(id => level.tools[id] > 0)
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

  return <main className="game" lang={locale} data-embed={embed || undefined} aria-label={GAME_NAME}
      onClickCapture={game.unlockAudio} onKeyDownCapture={game.unlockAudio}>
    <section className="cabinet" aria-label={`${t.level} ${localNumber}: ${title}`}>
      <div className="board-space">
        <div className="screen" style={{ '--board-aspect': view.width / view.height }}>
          <canvas ref={game.canvas} width={view.width * DISPLAY_SCALE} height={view.height * DISPLAY_SCALE}
            aria-label={view.exitClosed ? boardLabel + ' ' + t.exitClosed : boardLabel} />
          <BoardControls game={boardGame} goal={goal} total={total} world={level.world} t={t}>
            <select className="board-language language-picker" aria-label={t.language} value={locale} onChange={changeLanguage}>
              <option value="es" lang="es">ES</option><option value="en" lang="en">EN</option>
            </select>
          </BoardControls>
        </div>
      </div>
      <ControlPanel skills={skills} game={game} t={t}>
        <div className="round-readout">
          <div className="stats">
            <span className="round-name">{localNumber}. {title}</span>
            <span>{t.safe} <strong>{view.saved}/{total}</strong></span>
            <span>{t.time} <strong>{view.seconds}s</strong></span>
          </div>
          <EffortMeter activity={view.activity} locale={locale} />
          <p className="hint" aria-live="polite">{messageCopy(game.message, locale) || hint}</p>
          <div className="round-foot">
            <span>{view.saved >= goal && status !== 'finished'
              ? (left === 1 && view.guardRemains ? t.guardRemains : t.goalMet(left))
              : t.goal(goal, view.lost) + (view.leftBehind > 0 ? ' · ' + t.leftBehind(view.leftBehind) : '')}</span>
            {campaign && <button className="campaign-back" type="button" disabled={status === 'running' || game.confirmingNuke}
              onClick={campaign.goToMap}>{map.map}</button>}
          </div>
        </div>
      </ControlPanel>
    </section>
  </main>;
}
