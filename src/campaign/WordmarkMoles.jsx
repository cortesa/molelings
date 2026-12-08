import React, { useEffect, useState } from 'react';
import { paintLemming } from '../game/sprites.js';

// Decorative only: use game frames, but suspend motion when requested.
function useWordmarkTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frame, last = -1;
    const animate = now => {
      const current = Math.floor(now / (1000 / 60)) % 240;
      if (current !== last) { last = current; setTick(current); }
      frame = requestAnimationFrame(animate);
    };
    const sync = () => {
      cancelAnimationFrame(frame);
      if (media?.matches) setTick(0);
      else frame = requestAnimationFrame(animate);
    };
    sync();
    media?.addEventListener?.('change', sync);
    return () => {
      cancelAnimationFrame(frame);
      media?.removeEventListener?.('change', sync);
    };
  }, []);
  return tick;
}

export const MOLE_SCALE = .75;
export function ledgeWalk(tick) {
  const phase = tick % 80;
  return { offset: phase < 40 ? phase / 10 - 2 : 6 - phase / 10, dir: phase < 40 ? 1 : -1 };
}

function Mole({ perch, role, dir, offset = 0, tick, id }) {
  const pixels = new Map();
  paintLemming((color, x, y) => {
    pixels.set(color, (pixels.get(color) ?? '') + `M${x} ${y}h1v1h-1z`);
  }, { x: 0, y: 0, dir, role, id }, tick, 0);
  return <g data-wordmark-mole={role}
    transform={`translate(${perch.x + offset} ${perch.y}) scale(${MOLE_SCALE})`}>
    {[...pixels].map(([color, d]) => <path key={color} fill={color} d={d} />)}
  </g>;
}

export function WordmarkMoles({ blocker, walker }) {
  const tick = useWordmarkTick();
  const walk = ledgeWalk(tick);
  return <>
    <Mole perch={blocker} role="block" id={0} dir={-1} tick={tick} />
    <Mole perch={walker} role="walk" id={1} {...walk} tick={tick} />
  </>;
}
