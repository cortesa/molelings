import React from 'react';
import { GOAL, HEIGHT, TOTAL, WIDTH } from './game/engine.js';
import { useGame } from './game/useGame.js';
import { DISPLAY_SCALE } from './game/paint.js';
import './App.css';

const TOOLS = [
  { id: 'build', name: 'Construir', symbol: '▰', hint: 'Para cruzar, asigna Construir a un personaje cerca del borde y mirando hacia el barranco.' },
  { id: 'block', name: 'Bloquear', symbol: '▉', hint: 'Toca un lemming para que haga girar al resto. No se moverá de ahí.' },
];
const BUTTON = { ready: 'Jugar', running: 'Pausar', paused: 'Continuar', finished: 'Jugar otra vez' };

function SkillButton({ skill, selected, count, onSelect }) {
  return (
    <button className="skill" type="button" aria-pressed={selected} disabled={!count} onClick={() => onSelect(skill.id)}>
      <span className="skill-icon" aria-hidden="true">{skill.symbol}</span>
      <span>{skill.name}</span>
      <span className="count" aria-label={count + ' disponibles'}>{count}</span>
    </button>
  );
}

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
  const { status, view, tool } = game;
  const active = TOOLS.find(s => s.id === tool);
  return (
    <main className="game">
      <header className="heading">
        <p>PUZLE RETRO · PROTOTIPO TÁCTIL</p>
        <h1>React Lemmings</h1>
      </header>
      <section className="cabinet" aria-label="Nivel 1: El barranco">
        <div className="stats">
          <span>NIVEL 01 <strong>El barranco</strong></span>
          <span>A SALVO <strong>{view.saved}/{TOTAL}</strong></span>
          <span>TIEMPO <strong>{view.seconds}s</strong></span>
        </div>
        <EffortMeter activity={view.activity} />
        <div className="screen">
          <canvas ref={game.canvas} width={WIDTH * DISPLAY_SCALE} height={HEIGHT * DISPLAY_SCALE} {...game.pointer}
            aria-label="Barranco: entrada abajo a la izquierda y salida en la plataforma elevada a la derecha" />
          {(status === 'ready' || status === 'finished') && (
            <div className="screen-note" role="status">
              {view.result === 'win' ? `¡Nivel superado! ${view.saved}/${TOTAL}` : view.result === 'lose' ? `Rescatados: ${view.saved}/${TOTAL}` : 'Salva a ' + GOAL + ' de ' + TOTAL}
            </div>
          )}
          {status === 'paused' && <span className="paused">PAUSA</span>}
        </div>
        <div className="tools" aria-label="Habilidades">
          {TOOLS.map(skill => <SkillButton key={skill.id} skill={skill} selected={skill.id === tool}
            count={view.tools[skill.id]} onSelect={game.choose} />)}
        </div>
        <button type="button" className="assist" disabled={status === 'ready' || status === 'finished' || !view.tools[tool]} onClick={game.assignFirst}>
          {tool === 'build' ? 'Construir con el primero' : 'Bloquear con el primero'}
        </button>
        <p className="hint" aria-live="polite">{game.message || active.hint}</p>
        <div className="actions">
          <button type="button" className="primary" onClick={game.toggle}>{BUTTON[status]}</button>
          <button type="button" className="secondary" disabled={status === 'ready'} onClick={() => game.reset()}>Reiniciar</button>
        </div>
      </section>
      <p className="foot">
        {view.saved >= GOAL && status !== 'finished'
          ? <span role="status">Meta cumplida. Quedan {TOTAL - view.saved - view.lost} por rescatar.</span>
          : <>Objetivo: {GOAL} a salvo · {view.lost} perdidos{view.leftBehind > 0 && ` · ${view.leftBehind} sin rescatar`}</>}
      </p>
    </main>
  );
}
