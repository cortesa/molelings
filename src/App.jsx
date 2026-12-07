import React from 'react';
import { LEVELS } from './game/levels.js';
import { useGame } from './game/useGame.js';
import { DISPLAY_SCALE } from './game/paint.js';
import { ControlPanel } from './ControlPanel.jsx';
import { BoardControls } from './BoardControls.jsx';
import './App.css';
import './Embed.css';

const TOOLS = [
  { id: 'build', name: 'Construir' },
  { id: 'block', name: 'Bloquear' },
  { id: 'blast', name: 'Explosión' },
  { id: 'dig', name: 'Excavar' },
  { id: 'umbrella', name: 'Paraguas' },
  { id: 'tunnel', name: 'Tunelar' },
];
function EffortMeter({ activity, compact }) {
  const { action, factor } = activity;
  const speed = factor.toLocaleString('es-ES', { maximumFractionDigits: 2 });
  return (
    <div className="effort">
      <label htmlFor="effort">{!compact && 'Ritmo · '}{action}</label>
      <meter id="effort" min={0} max={100} value={factor * 100} />
      <span className="effort-value">{Math.round(factor * 100)}%<span className="effort-factor"> · ×{speed}</span></span>
    </div>
  );
}

export function embedFromSearch(search = globalThis.location?.search) {
  return new URLSearchParams(search).get('embed') === '1';
}

export default function App({ embed = embedFromSearch() } = {}) {
  const game = useGame();
  const { status, view, levelNumber } = game;
  const level = view.definition;
  const goal = level.goal, total = level.releaseTicks.length;
  const left = total - view.saved - view.lost;
  const guardRemains = left === 1 && view.guardRemains;
  const board = (
    <div className="screen" style={{ '--board-aspect': view.width / view.height }}>
      <canvas ref={game.canvas} width={view.width * DISPLAY_SCALE} height={view.height * DISPLAY_SCALE}
        aria-label={view.exitClosed ? level.boardLabel + ' La salida está cerrada.' : level.boardLabel} />
      <BoardControls game={game} goal={goal} total={total} world={level.world} />
    </div>
  );
  return (
    <main className="game" data-embed={embed || undefined} aria-label={embed ? 'React Lemmings' : undefined}
      style={embed ? { '--board-aspect': view.width / view.height } : undefined}
      onClickCapture={game.unlockAudio} onKeyDownCapture={game.unlockAudio}>
      {!embed && <header className="heading">
        <p>PUZLE RETRO · PROTOTIPO TÁCTIL</p>
        <h1>React Lemmings</h1>
      </header>}
      <section className="cabinet" aria-label={`Nivel ${levelNumber}: ${level.title}`}>
        <div className="stats">
          <label className="level-picker"><span className="level-caption">NIVEL</span>
            <select aria-label="Nivel" value={level.id} onChange={event => game.selectLevel(event.target.value)} disabled={status === 'running'}>
              {LEVELS.map((item, i) => <option key={item.id} value={item.id}>{i + 1}. {item.title}</option>)}
            </select>
          </label>
          <span className="stat">A SALVO <strong>{view.saved}/{total}</strong></span>
          <span className="stat">TIEMPO <strong>{view.seconds}s</strong></span>
        </div>
        <EffortMeter activity={view.activity} compact={embed} />
        {embed ? <div className="board-space">{board}</div> : board}
        <ControlPanel skills={embed ? TOOLS.filter(({ id }) => level.tools[id] > 0) : TOOLS} game={game} />
        {status !== 'finished' && <p className="hint" aria-live="polite">{game.message || level.hint}</p>}
      </section>
      <p className="foot">
        {view.saved >= goal && status !== 'finished'
          ? <span role="status">{guardRemains ? 'Meta cumplida. El bloqueador sigue en su puesto.' : `Meta cumplida. Quedan ${left} por rescatar.`}</span>
          : <>Objetivo: {goal} a salvo · {view.lost} perdidos{view.leftBehind > 0 && ` · ${view.leftBehind} sin rescatar`}</>}
      </p>
    </main>
  );
}
