import React, { useEffect, useRef } from 'react';
import { ISLAND_WIDTH, ISLAND_HEIGHT, paintWorldIsland } from './islandArt.js';

export function Island({ world, locked = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    // jsdom provides the element but no canvas backend.
    if (!globalThis.CanvasRenderingContext2D) return;
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    const rect = (color, x, y, w, h) => {
      ctx.fillStyle = color;
      ctx.fillRect(x, y, w, h);
    };
    const draw = tick => {
      ctx.clearRect(0, 0, ISLAND_WIDTH, ISLAND_HEIGHT);
      paintWorldIsland(rect, world, locked, tick);
    };
    draw(21);
  }, [world, locked]);
  return <canvas ref={canvas} className="island-art" width={ISLAND_WIDTH} height={ISLAND_HEIGHT}
    aria-hidden="true" />;
}
