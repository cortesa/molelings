import React from 'react';
import './BoardControls.css';

const LABELS = { ready: 'Jugar', paused: 'Continuar', finished: 'Jugar otra vez' };

export function BoardControls({ game, goal, total, world }) {
  const { status, view, sound } = game;
  const label = view.result === 'win' && game.hasNext ? 'Siguiente nivel'
    : view.result === 'nuke' ? 'Reiniciar' : LABELS[status];
  const note = status === 'paused' ? 'PAUSA'
    : view.result === 'win' ? `¡Nivel superado! ${view.saved}/${total}`
    : view.result === 'nuke' ? 'Fin de la partida'
    : view.result === 'lose' ? `Rescatados: ${view.saved}/${total}`
    : `Salva a ${goal} de ${total}`;

  return (
    <div className="board-controls" data-world={world}>
      <button type="button" className="board-sound" aria-label="Sonido" aria-pressed={sound}
        title={sound ? 'Silenciar' : 'Activar sonido'} onClick={game.toggleSound}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="currentColor" d="M1 6h3l4-4h1v12H8l-4-4H1z" />
          {sound
            ? <path fill="currentColor" d="M11 3h2v2h2v6h-2v2h-2v-2h2V5h-2zm0 3h1v4h-1z" />
            : <path fill="currentColor" d="M10 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z" />}
        </svg>
      </button>
      {status !== 'running' && (
        <div className="board-start">
          <span className={status === 'paused' ? 'board-note paused' : 'board-note'} role="status">{note}</span>
          <button type="button" className="board-cta" onClick={game.toggle}>{label}</button>
        </div>
      )}
    </div>
  );
}
