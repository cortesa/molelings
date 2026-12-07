import { useCallback, useEffect, useRef, useState } from 'react';
import { assign, createLevel, firstEligible, LEVEL_SECONDS, STEP_MS, step, TICKS_PER_SECOND } from './engine.js';
import { paint } from './paint.js';
import { currentEffort } from './effort.js';
import { finishTap, makeTap } from './pointer.js';

const snapshot = level => ({
  saved: level.saved, lost: level.lost, leftBehind: level.leftBehind, tools: { ...level.tools },
  seconds: Math.max(0, LEVEL_SECONDS - Math.floor(level.tick / TICKS_PER_SECOND)), result: level.result,
  activity: currentEffort(level),
});

export function useGame() {
  const level = useRef(null);
  if (!level.current) level.current = createLevel();
  const canvas = useRef(null);
  const tap = useRef(null);
  const [view, setView] = useState(() => snapshot(level.current));
  const [status, setStatus] = useState('ready');
  const [tool, setTool] = useState('build');
  const [message, setMessage] = useState('');

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    let frame, last, carry = 0;
    function draw(now) {
      const current = level.current;
      if (last !== undefined && status === 'running' && !document.hidden) {
        carry += Math.min(Math.max(0, now - last), 100);
        while (carry >= STEP_MS) {
          const previousBricks = current.stairs?.count;
          const previousSaved = current.saved;
          const previousLost = current.lost;
          step(current);
          carry -= STEP_MS;
          if (current.tick % TICKS_PER_SECOND === 0 || current.result ||
              current.saved !== previousSaved || current.lost !== previousLost || current.stairs?.count !== previousBricks) {
            setView(snapshot(current));
          }
          if (current.result) { setStatus('finished'); break; }
        }
      }
      last = now;
      paint(ctx, current, tool);
      if (status === 'running' && !current.result) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [status, tool]);

  useEffect(() => {
    const onVisibilityChange = () => {
      if (document.hidden) setStatus(s => s === 'running' ? 'paused' : s);
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const reset = useCallback((next = 'ready') => {
    level.current = createLevel();
    tap.current = null;
    setView(snapshot(level.current));
    setTool('build');
    setMessage('');
    setStatus(next);
  }, []);

  const canInteract = status === 'running' || status === 'paused';

  function activate(targetId) {
    if (!canInteract || targetId === undefined) return;
    const current = level.current;
    if (!assign(current, targetId, tool)) return;
    const ctx = canvas.current?.getContext('2d');
    if (ctx) paint(ctx, current, tool);
    setView(snapshot(current));
    setMessage(tool === 'build' ? '¡Constructor asignado! Hará la escalera al llegar al obstáculo.' : 'Bloqueador asignado.');
  }

  return { canvas, status, view, tool, message, reset,
    assignFirst() {
      const first = firstEligible(level.current, tool);
      if (first) activate(first.id);
      else if (canInteract) setMessage('Espera a que salga un lemming disponible.');
    },
    pointer: {
      onPointerDown(event) {
        if (canInteract && event.button === 0 && event.isPrimary !== false) {
          tap.current = makeTap(event, level.current, tool);
        }
      },
      onPointerUp(event) {
        if (!tap.current || tap.current.id !== event.pointerId) return;
        const id = finishTap(tap.current, event);
        tap.current = null;
        activate(id);
      },
      onPointerCancel(event) {
        if (tap.current?.id === event.pointerId) tap.current = null;
      },
    },
    choose(next) { tap.current = null; setTool(next); setMessage(''); },
    toggle() {
      if (status === 'ready' || status === 'finished') reset('running');
      else setStatus(status === 'running' ? 'paused' : 'running');
    },
  };
}
