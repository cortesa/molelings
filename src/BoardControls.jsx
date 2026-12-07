import React, { useEffect, useRef } from 'react';
import './BoardControls.css';

const LABELS = { ready: 'Jugar', finished: 'Jugar otra vez' };

export function BoardControls({ game, goal, total, world }) {
  const { status, view, sound, confirmingNuke } = game;
  const dialog = useRef(null);
  const cancel = useRef(null);
  useEffect(() => {
    const modal = dialog.current;
    if (confirmingNuke && !modal.open) {
      modal.showModal();
      cancel.current.focus();
    } else if (!confirmingNuke && modal.open) {
      modal.close();
    }
  }, [confirmingNuke]);
  const label = view.result === 'win' && game.hasNext ? 'Siguiente nivel'
    : view.result === 'nuke' ? 'Reiniciar' : LABELS[status];
  const note = status === 'paused' ? 'PAUSA'
    : view.result === 'win' ? `¡Nivel superado! ${view.saved}/${total}`
    : view.result === 'nuke' ? 'Fin de la partida'
    : view.result === 'lose' ? `Rescatados: ${view.saved}/${total}`
    : `Salva a ${goal} de ${total}`;

  return (
    <div className="board-controls" data-world={world}>
      <button type="button" className="board-pause" aria-label={status === 'paused' ? 'Continuar' : 'Pausar'}
        title={status === 'paused' ? 'Continuar' : 'Pausar'}
        disabled={status !== 'running' && status !== 'paused'} onClick={game.toggle}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          {status === 'paused'
            ? <path fill="currentColor" d="M4 3h2v1h2v1h2v1h2v1h2v2h-2v1h-2v1H8v1H6v1H4z" />
            : <path fill="currentColor" d="M4 3h3v10H4zm5 0h3v10H9z" />}
        </svg>
      </button>
      <button type="button" className="board-sound" aria-label="Sonido" aria-pressed={sound}
        title={sound ? 'Silenciar' : 'Activar sonido'} onClick={game.toggleSound}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="currentColor" d="M1 6h3l4-4h1v12H8l-4-4H1z" />
          {sound
            ? <path fill="currentColor" d="M11 3h2v2h2v6h-2v2h-2v-2h2V5h-2zm0 3h1v4h-1z" />
            : <path fill="currentColor" d="M10 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z" />}
        </svg>
      </button>
      <button type="button" className="board-nuke" title="Nuke: abandonar la partida"
        aria-label="Nuke: abandonar la partida" aria-haspopup="dialog"
        disabled={!view.canNuke || !['running', 'paused'].includes(status)} onClick={game.requestNuke}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="currentColor" d="M7 1h2v4h2V3h2v4h2v2h-4v2h2v2h-2v-2H9v4H7v-4H5v2H3v-2h2V9H1V7h4V5H3V3h2v2h2z" />
        </svg>
      </button>
      <dialog ref={dialog} className="nuke-dialog" aria-labelledby="nuke-title" aria-describedby="nuke-description"
        onCancel={event => { event.preventDefault(); game.cancelNuke(); }}>
        <h2 id="nuke-title">¿Activar Nuke?</h2>
        <p id="nuke-description">Todos los topos que quedan explotarán y se dará por terminada la partida.</p>
        <div className="nuke-actions">
          <button type="button" ref={cancel} onClick={game.cancelNuke}>Cancelar</button>
          <button type="button" onClick={game.confirmNuke}>Activar Nuke</button>
        </div>
      </dialog>
      {status !== 'running' && (
        <div className="board-start">
          <span className={status === 'paused' ? 'board-note paused' : 'board-note'} role="status">{note}</span>
          {status !== 'paused' && <button type="button" className="board-cta" onClick={game.toggle}>{label}</button>}
        </div>
      )}
    </div>
  );
}
