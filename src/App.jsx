import React from 'react';
import { HEIGHT, WIDTH } from './game/engine.js';
import { LEVELS } from './game/levels.js';
import { useGame } from './game/useGame.js';
import { DISPLAY_SCALE } from './game/paint.js';
import { ControlPanel } from './ControlPanel.jsx';
import './App.css';

const TOOLS = [
  { id: 'build', name: 'Construir' },
  { id: 'block', name: 'Bloquear' },
];
function EffortMeter({ activity }) {
  const { action, factor } = activity;
  const speed = factor.toLocaleString('es-ES', { maximumFractionDigits: 2 });
  return (
    <div className="effort">
      <label htmlFor="effort">Ritmo · {action}</label>
      <meter id="effort" min={0} max={100} value={factor * 100} />
      <span>{Math.round(factor * 100)}% · ×{speed}</span>
    </div>
  );
}

export default function App() {
  const game = useGame();
  const { status, view, levelNumber } = game;
  const level = view.definition;
  const goal = level.goal, total = level.releaseTicks.length;
  const left = total - view.saved - view.lost;
  const guardRemains = level.id === LEVELS[0].id && left === 1 && !view.tools.block;
  return (
    <main className="game" onClickCapture={game.unlockAudio} onKeyDownCapture={game.unlockAudio}>
      <header className="heading">
        <p>PUZLE RETRO · PROTOTIPO TÁCTIL</p>
        <h1>React Lemmings</h1>
      </header>
      <section className="cabinet" aria-label={`Nivel ${levelNumber}: ${level.title}`}>
        <div className="stats">
          <label className="level-picker">NIVEL
            <select aria-label="Nivel" value={level.id} onChange={event => game.selectLevel(event.target.value)} disabled={status === 'running'}>
              {LEVELS.map((item, i) => <option key={item.id} value={item.id}>{i + 1}. {item.title}</option>)}
            </select>
          </label>
          <span>A SALVO <strong>{view.saved}/{total}</strong></span>
          <span>TIEMPO <strong>{view.seconds}s</strong></span>
        </div>
        <EffortMeter activity={view.activity} />
        <div className="screen">
          <canvas ref={game.canvas} width={WIDTH * DISPLAY_SCALE} height={HEIGHT * DISPLAY_SCALE}
            aria-label={level.boardLabel} />
          {(status === 'ready' || status === 'finished') && (
            <div className="screen-note" role="status">
              {view.result === 'win' ? `¡Nivel superado! ${view.saved}/${total}` : view.result === 'lose' ? `Rescatados: ${view.saved}/${total}` : 'Salva a ' + goal + ' de ' + total}
            </div>
          )}
          {status === 'paused' && <span className="paused">PAUSA</span>}
        </div>
        <ControlPanel skills={TOOLS} game={game} />
        <p className="hint" aria-live="polite">{game.message || level.hint}</p>
      </section>
      <p className="foot">
        {view.saved >= goal && status !== 'finished'
          ? <span role="status">{guardRemains ? 'Meta cumplida. El bloqueador sigue en su puesto.' : `Meta cumplida. Quedan ${left} por rescatar.`}</span>
          : <>Objetivo: {goal} a salvo · {view.lost} perdidos{view.leftBehind > 0 && ` · ${view.leftBehind} sin rescatar`}</>}
      </p>
    </main>
  );
}
