import React, { useCallback, useEffect, useRef, useState } from 'react';
import './SceneFade.css';

export const FADE_HALF_MS = 300;

export function prefersReducedMotion() {
  return globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches ?? false;
}

export function useSceneFade() {
  const [phase, setPhase] = useState(null);
  const pending = useRef(null);
  useEffect(() => () => clearTimeout(pending.current), []);

  const run = useCallback((swap, { start, finish } = {}) => {
    if (pending.current !== null) return;
    start?.(); // Audio unlock still runs inside the gesture, not a timer.
    if (prefersReducedMotion()) {
      swap();
      finish?.();
      return;
    }
    setPhase('out');
    pending.current = setTimeout(() => {
      swap();
      setPhase('in');
      pending.current = setTimeout(() => {
        pending.current = null;
        setPhase(null);
        finish?.();
      }, FADE_HALF_MS);
    }, FADE_HALF_MS);
  }, []);
  return { phase, run };
}

export function SceneFade({ phase }) {
  return phase && <div className="scene-fade" data-phase={phase} aria-hidden="true"
    style={{ '--fade-half': `${FADE_HALF_MS}ms` }} />;
}
