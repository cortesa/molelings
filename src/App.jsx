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

export function embedFromSearch(search = globalThis.location?.search) {
  return new URLSearchParams(search).get('embed') === '1';
}

export default function App({ embed = embedFromSearch(), initialLocale = localeFromSettings(), onLanguage, campaign, audio } = {}) {
  const [localLocale, setLocalLocale] = useState(null);
  const locale = onLanguage ? initialLocale : localLocale ?? initialLocale;
  const game = useGame(campaign?.initialLevel, audio);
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
  const skills = SKILL_IDS.map(id => ({ id, name: copy[locale].skills[id][0] }));
  // Reserve the space required by this level's possible feedback. Otherwise
  // selecting another skill restores the original hint and resizes the board.
  const hintSizes = new Set([hint, t.nukeActive, ...SKILL_IDS.flatMap(id =>
    level.tools[id] > 0 ? copy[locale].skills[id].slice(1) : [])]);

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  useEffect(() => {
    if (status === 'finished' && view.result === 'win') reportWin?.(level.id);
  }, [reportWin, status, view.result, level.id]);

  return <main className="game" lang={locale} data-embed={embed || undefined} aria-label={GAME_NAME}
      onClickCapture={game.unlockAudio} onKeyDownCapture={game.unlockAudio}>
    <section className="cabinet" aria-label={`${t.level} ${localNumber}: ${title}`}>
      <div className="board-space">
        <div className="screen" style={{ '--board-aspect': view.width / view.height }}>
          <canvas ref={game.canvas} width={view.width * DISPLAY_SCALE} height={view.height * DISPLAY_SCALE}
            aria-label={view.exitClosed ? boardLabel + ' ' + t.exitClosed : boardLabel} />
          <BoardControls game={boardGame} goal={goal} total={total} world={level.world}
            locale={locale} onLanguage={onLanguage ?? setLocalLocale} t={t} />
        </div>
      </div>
      <ControlPanel skills={skills} game={game} t={t}>
        <div className="round-readout">
          <span className="round-name">{localNumber}. {title}</span>
          <div className="hint-slot">
            {[...hintSizes].map(text => <span className="hint hint-size" key={text} aria-hidden="true">{text}</span>)}
            <p className="hint" aria-live="polite">{messageCopy(game.message, locale) || hint}</p>
          </div>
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
