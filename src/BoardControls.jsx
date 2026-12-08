import React, { useId, useRef } from 'react';
import { SoundButton, LanguageSelect } from './GameSettings.jsx';
import { useBoardDialog } from './useBoardDialog.js';
import './BoardControls.css';

export function BoardControls({ game, goal, total, world, locale, onLanguage, t }) {
  const { status, view, sound, confirmingNuke, settingsOpen } = game;
  const controls = useRef(null);
  const nukeDialog = useRef(null), nukeCancel = useRef(null);
  const settingsDialog = useRef(null), settingsClose = useRef(null);
  const id = useId();
  useBoardDialog(confirmingNuke, nukeDialog, controls, nukeCancel);
  useBoardDialog(settingsOpen, settingsDialog, controls, settingsClose);

  const label = game.primaryLabel ?? (status === 'paused' ? t.resume
    : view.result === 'win' && game.hasNext ? (game.nextWorld ? t.nextWorld : t.next)
    : view.result === 'nuke' ? t.restart : (status === 'ready' ? t.play : t.retry));
  const note = status === 'paused' ? t.paused
    : view.result === 'win' ? t.win(view.saved, total)
    : view.result === 'nuke' ? t.gameOver
    : view.result === 'lose' ? t.lost(view.saved, total)
    : t.save(goal, total);
  return (
    <div ref={controls} className="board-controls" data-world={world}>
      <button type="button" className="board-settings" aria-label={t.settings} title={t.settings}
        aria-haspopup="dialog" disabled={confirmingNuke} onClick={game.openSettings}>
        <svg viewBox="0 0 24 24" aria-hidden="true" shapeRendering="crispEdges">
          <path fill="currentColor" fillRule="evenodd"
            d="M10 1h4v4l2 1 3-3 3 3-3 3 1 1h3v4h-3l-1 2 3 3-3 3-3-3-2 1v3h-4v-3l-2-1-3 3-3-3 3-3-1-2H1v-4h3l1-2-3-3 3-3 3 3 2-1zM10 8h4l2 2v4l-2 2h-4l-2-2v-4z" />
        </svg>
      </button>
      <div className="board-toolbar">
        <div className="board-hud" aria-label={t.score}>
          <span>{t.safe} <strong>{view.saved}/{total}</strong></span>
          <span>{t.time} <strong>{view.seconds}s</strong></span>
        </div>
        <button type="button" className="board-nuke" title={t.abandon}
          aria-label={t.abandon} aria-haspopup="dialog"
          disabled={!view.canNuke || settingsOpen || !['running', 'paused'].includes(status)} onClick={game.requestNuke}>
          <svg viewBox="0 0 16 16" aria-hidden="true" shapeRendering="crispEdges">
            <path fill="currentColor" d="M7 1h2v4h2V3h2v4h2v2h-4v2h2v2h-2v-2H9v4H7v-4H5v2H3v-2h2V9H1V7h4V5H3V3h2v2h2z" />
          </svg>
        </button>
      </div>
      <dialog ref={settingsDialog} className="board-dialog settings-dialog" aria-labelledby={id + '-settings'}
        onCancel={event => { event.preventDefault(); game.closeSettings(); }}>
        <h2 id={id + '-settings'}>{t.settings}</h2>
        {(status === 'running' || status === 'paused') && <p className="settings-paused">{t.paused}</p>}
        <div className="settings-options">
          <div className="settings-row"><span>{t.sound}</span>
            <SoundButton enabled={sound} onToggle={game.toggleSound} t={t} />
          </div>
          <div className="settings-row"><span>{t.language}</span>
            <LanguageSelect locale={locale} onLanguage={onLanguage} t={t} />
          </div>
        </div>
        <div className="dialog-actions">
          <button type="button" ref={settingsClose} onClick={game.closeSettings}>
            {status === 'running' ? t.resume : t.close}
          </button>
        </div>
      </dialog>
      <dialog ref={nukeDialog} className="board-dialog nuke-dialog" aria-labelledby={id + '-nuke'} aria-describedby={id + '-nuke-description'}
        onCancel={event => { event.preventDefault(); game.cancelNuke(); }}>
        <h2 id={id + '-nuke'}>{t.nukeTitle}</h2>
        <p id={id + '-nuke-description'}>{t.nukeBody}</p>
        <div className="dialog-actions nuke-actions">
          <button type="button" ref={nukeCancel} onClick={game.cancelNuke}>{t.cancel}</button>
          <button type="button" onClick={game.confirmNuke}>{t.nuke}</button>
        </div>
      </dialog>
      {status !== 'running' && !settingsOpen && (
        <div className="board-start">
          <span className={status === 'paused' ? 'board-note paused' : 'board-note'} role="status">{note}</span>
          <button type="button" className="board-cta" onClick={game.toggle}>{label}</button>
        </div>
      )}
    </div>
  );
}
