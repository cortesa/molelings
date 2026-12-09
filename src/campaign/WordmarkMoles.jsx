import React, { useEffect, useState } from 'react';
import { paintLemming } from '../game/sprites.js';

// Decorative only: use game frames, but suspend motion when requested.
function useWordmarkTick() {
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    let frame, last = -1;
    const animate = now => {
      const current = Math.floor(now / (1000 / 60));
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
const WALK_TICKS_PER_PIXEL = 8;
export function ledgeWalk(tick, route) {
  const edge = route.length - 1;
  const phase = Math.floor(tick / WALK_TICKS_PER_PIXEL) % (edge * 2);
  return phase < edge
    ? { perch: route[phase], dir: -1 }
    : { perch: route[edge * 2 - phase], dir: 1 };
}

function Mole({ perch, role, dir, tick, id }) {
  const pixels = new Map();
  paintLemming((color, x, y) => {
    pixels.set(color, (pixels.get(color) ?? '') + `M${x} ${y}h1v1h-1z`);
  }, { x: 0, y: 0, dir, role, id }, tick, 0);
  return <g data-wordmark-mole={role}
    transform={`translate(${perch.x} ${perch.y}) scale(${MOLE_SCALE})`}>
    {[...pixels].map(([color, d]) => <path key={color} fill={color} d={d} />)}
  </g>;
}

export function WordmarkMoles({ blocker, walkerRoute }) {
  const tick = useWordmarkTick();
  const walk = ledgeWalk(tick, walkerRoute);
  return <>
    <Mole perch={blocker} role="block" id={0} dir={-1} tick={tick} />
    <Mole role="walk" id={1} {...walk} tick={tick} />
  </>;
}
