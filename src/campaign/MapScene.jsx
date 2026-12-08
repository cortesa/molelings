import React, { useEffect, useRef } from 'react';
import { ISLAND_WIDTH, ISLAND_HEIGHT, paintWorldIsland } from './islandArt.js';
import { paintIslandTrails, paintStarfield } from './mapSceneArt.js';

export function MapScene({ worldTiles = false }) {
  const canvas = useRef(null);
  useEffect(() => {
    if (!globalThis.CanvasRenderingContext2D) return;
    const surface = canvas.current;
    const host = surface.parentElement;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const cache = new Map();
    const tiles = () => worldTiles ? [...host.querySelectorAll('[data-map-tile]')] : [];
    let islands = [], animation, previous = -Infinity;

    const draw = time => {
      ctx.clearRect(0, 0, surface.width, surface.height);
      paintStarfield(ctx, surface.width, surface.height, time, media?.matches);
      paintIslandTrails(ctx, islands);
      for (const island of islands) {
        const { id, locked, x, y, w, h } = island;
        const key = `${id}:${locked}`;
        if (!cache.has(key)) {
          const tile = surface.ownerDocument.createElement('canvas');
          tile.width = ISLAND_WIDTH;
          tile.height = ISLAND_HEIGHT;
          const tileCtx = tile.getContext('2d');
          if (!tileCtx) continue;
          paintWorldIsland((color, ...bounds) => { tileCtx.fillStyle = color; tileCtx.fillRect(...bounds); }, id, locked, 21);
          cache.set(key, tile);
        }
        ctx.globalAlpha = locked ? .74 : 1;
        ctx.drawImage(cache.get(key), x, y, w, h);
      }
      ctx.globalAlpha = 1;
    };

    const measure = () => {
      const top = host.getBoundingClientRect();
      let height = host.clientHeight;
      islands = tiles().map(el => {
        const r = el.getBoundingClientRect();
        height = Math.max(height, r.bottom - top.top + host.scrollTop);
        return { id: el.dataset.mapTile, locked: el.dataset.locked === 'true',
          x: Math.round((r.left - top.left + host.scrollLeft) / 2), y: Math.round((r.top - top.top + host.scrollTop) / 2),
          w: Math.round(r.width / 2), h: Math.round(r.height / 2) };
      });
      surface.style.height = `${height}px`;
      surface.width = Math.max(1, Math.ceil(host.clientWidth / 2));
      surface.height = Math.max(1, Math.ceil(height / 2));
      ctx.imageSmoothingEnabled = false;
      draw(performance.now());
    };

    const animate = now => {
      if (now - previous >= 40 && !document.hidden) {
        draw(now);
        previous = now;
      }
      animation = requestAnimationFrame(animate);
    };
    const syncMotion = () => {
      cancelAnimationFrame(animation);
      if (media?.matches) draw(0);
      else animation = requestAnimationFrame(animate);
    };

    measure();
    syncMotion();
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure);
    resize?.observe(host);
    tiles().forEach(tile => resize?.observe(tile));
    window.addEventListener('resize', measure);
    media?.addEventListener?.('change', syncMotion);
    return () => {
      cancelAnimationFrame(animation);
      resize?.disconnect();
      window.removeEventListener('resize', measure);
      media?.removeEventListener?.('change', syncMotion);
    };
  }, [worldTiles]);
  return <canvas ref={canvas} className="map-scene" aria-hidden="true" />;
}
