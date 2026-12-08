import React, { useLayoutEffect, useRef } from 'react';
import './BoardControls.css';

export function BoardControls({ game, goal, total, world, t, children }) {
  const { status, view, sound, confirmingNuke } = game;
  const controls = useRef(null);
  const dialog = useRef(null);
  const cancel = useRef(null);
  useLayoutEffect(() => {
    const modal = dialog.current;
    if (!confirmingNuke) {
      if (modal.open) modal.close();
      return;
    }
    const frame = controls.current;
    const align = () => {
      const { left, top, width, height } = frame.getBoundingClientRect();
      modal.style.setProperty('--frame-x', `${left + width / 2}px`);
      modal.style.setProperty('--frame-y', `${top + height / 2}px`);
      modal.style.setProperty('--frame-width', `${width}px`);
      modal.style.setProperty('--frame-height', `${height}px`);
    };
    align();
    if (!modal.open) {
      modal.showModal();
      cancel.current.focus({ preventScroll: true });
    }
    const observer = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(align);
    observer?.observe(frame);
    window.addEventListener('resize', align);
    window.addEventListener('scroll', align, true);
    return () => {
      observer?.disconnect();
      window.removeEventListener('resize', align);
      window.removeEventListener('scroll', align, true);
    };
  }, [confirmingNuke]);
  const label = game.primaryLabel ?? (view.result === 'win' && game.hasNext ? (game.nextWorld ? t.nextWorld : t.next)
    : view.result === 'nuke' ? t.restart : (status === 'ready' ? t.play : t.retry));
  const note = status === 'paused' ? t.paused
    : view.result === 'win' ? t.win(view.saved, total)
    : view.result === 'nuke' ? t.gameOver
    : view.result === 'lose' ? t.lost(view.saved, total)
    : t.save(goal, total);

  return (
    <div ref={controls} className="board-controls" data-world={world}>
      <button type="button" className="board-pause" aria-label={status === 'paused' ? t.resume : t.pause}
        title={status === 'paused' ? t.resume : t.pause}
        disabled={status !== 'running' && status !== 'paused'} onClick={game.toggle}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          {status === 'paused'
            ? <path fill="currentColor" d="M4 3h2v1h2v1h2v1h2v1h2v2h-2v1h-2v1H8v1H6v1H4z" />
            : <path fill="currentColor" d="M4 3h3v10H4zm5 0h3v10H9z" />}
        </svg>
      </button>
      <div className="board-toolbar">
      <button type="button" className="board-nuke" title={t.abandon}
        aria-label={t.abandon} aria-haspopup="dialog"
        disabled={!view.canNuke || !['running', 'paused'].includes(status)} onClick={game.requestNuke}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="currentColor" d="M7 1h2v4h2V3h2v4h2v2h-4v2h2v2h-2v-2H9v4H7v-4H5v2H3v-2h2V9H1V7h4V5H3V3h2v2h2z" />
        </svg>
      </button>
      {children}
      <button type="button" className="board-sound" aria-label={t.sound} aria-pressed={sound}
        title={sound ? t.mute : t.unmute} onClick={game.toggleSound}>
        <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="currentColor" d="M1 6h3l4-4h1v12H8l-4-4H1z" />
          {sound
            ? <path fill="currentColor" d="M11 3h2v2h2v6h-2v2h-2v-2h2V5h-2zm0 3h1v4h-1z" />
            : <path fill="currentColor" d="M10 5h1v1h1v1h1V6h1V5h1v2h-1v2h1v2h-1v-1h-1V9h-1v1h-1v1h-1V9h1V7h-1z" />}
        </svg>
      </button>
      </div>
      <dialog ref={dialog} className="nuke-dialog" aria-labelledby="nuke-title" aria-describedby="nuke-description"
        onCancel={event => { event.preventDefault(); game.cancelNuke(); }}>
        <h2 id="nuke-title">{t.nukeTitle}</h2>
        <p id="nuke-description">{t.nukeBody}</p>
        <div className="nuke-actions">
          <button type="button" ref={cancel} onClick={game.cancelNuke}>{t.cancel}</button>
          <button type="button" onClick={game.confirmNuke}>{t.nuke}</button>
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
