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
  const backAfterWin = !!campaign && status === 'finished' && view.result === 'win'
    && (campaign.practice || campaign.unlock || localNumber === world.levels.length);
  const boardGame = backAfterWin
    ? { ...game, primaryLabel: map.map, toggle: campaign.goToMap }
    : game;
  const goal = level.goal, total = level.releaseTicks.length;
  const left = total - view.saved - view.lost;
  const skills = SKILL_IDS.map(id => ({ id, name: copy[locale].skills[id][0] }));
  // Every board uses the same available space at a given viewport, even
  // if the selected level has longer copy or the final CTA moves to the board.
  const text = copy[locale];
  const hints = new Set([t.nukeActive, ...Object.values(text.levels).map(item => item.hint),
    ...Object.values(text.skills).flatMap(skill => skill.slice(1))].filter(Boolean));
  const names = new Set(Object.values(text.levels).map(item => item.title).filter(Boolean));
  const goals = [t.guardRemains, t.goalMet(99), t.goal(99, 99) + ' · ' + t.leftBehind(99)];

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
          <div className="round-name stable-text">
            {[...names].map(name => <span className="layout-sample" key={name} aria-hidden="true">99. {name}</span>)}
            <span>{localNumber}. {title}</span>
          </div>
          <div className="stable-text hint-slot">
            {[...hints].map(text => <span className="hint hint-size layout-sample" key={text} aria-hidden="true">{text}</span>)}
            <p className="hint" aria-live="polite">{messageCopy(game.message, locale) || hint}</p>
          </div>
          <div className="round-foot">
            <div className="stable-text">
              {goals.map(label => <span className="layout-sample" key={label} aria-hidden="true">{label}</span>)}
              <span>{view.saved >= goal && status !== 'finished'
              ? (left === 1 && view.guardRemains ? t.guardRemains : t.goalMet(left))
              : t.goal(goal, view.lost) + (view.leftBehind > 0 ? ' · ' + t.leftBehind(view.leftBehind) : '')}</span>
            </div>
            {campaign && (backAfterWin
              ? <span className="campaign-back layout-sample" aria-hidden="true">{map.map}</span>
              : <button className="campaign-back" type="button" disabled={status === 'running' || game.confirmingNuke}
                  onClick={campaign.goToMap}>{map.map}</button>)}
          </div>
        </div>
      </ControlPanel>
    </section>
  </main>;
}
