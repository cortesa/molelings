import { useCallback, useEffect, useRef, useState } from 'react';
import { assign, createLevel, HEIGHT, pickAgent, STEP_MS, step, WIDTH } from './engine.js';
import { paint } from './paint.js';

const snapshot = level => ({
  saved: level.saved, lost: level.lost, tools: { ...level.tools },
  seconds: Math.max(0, 45 - Math.floor(level.tick / 60)), result: level.result,
});

export function useGame() {
  const level = useRef(null);
  if (!level.current) level.current = createLevel();
  const canvas = useRef(null);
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
          step(current);
          carry -= STEP_MS;
          if (current.tick % 60 === 0 || current.result) {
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
    setView(snapshot(level.current));
    setTool('build');
    setMessage('');
    setStatus(next);
  }, []);

  function interact(event) {
    if (status !== 'running' && status !== 'paused') return;
    const bounds = event.currentTarget.getBoundingClientRect();
    const x = (event.clientX - bounds.left) * WIDTH / bounds.width;
    const y = (event.clientY - bounds.top) * HEIGHT / bounds.height;
    const current = level.current;
    const target = pickAgent(current, x, y, 23, tool);
    if (!target || !assign(current, target.id, tool)) {
      if (tool === 'build' && !current.bridge) setMessage('Espera a que uno llegue a la flecha.');
      return;
    }
    const ctx = canvas.current?.getContext('2d');
    if (ctx) paint(ctx, current, tool);
    setView(snapshot(current));
    setMessage(tool === 'build' ? '¡Puente en marcha!' : 'Bloqueador asignado.');
  }

  return { canvas, status, view, tool, message, interact, reset,
    choose(next) { setTool(next); setMessage(''); },
    toggle() {
      if (status === 'ready' || status === 'finished') reset('running');
      else setStatus(status === 'running' ? 'paused' : 'running');
    },
  };
}
