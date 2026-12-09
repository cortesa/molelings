import React, { useLayoutEffect, useRef } from 'react';
import { ISLAND_WIDTH, ISLAND_HEIGHT, paintWorldIslandTerrain, paintWorldIslandFeatures } from './islandArt.js';
import { MAP_ISLAND_TAIL, paintMapIslandAmbience, waterfallLanding } from './mapIslandAmbience.js';
import { caveDropOffset, createJourneyRoute, floodedStairOffset, JOURNEY_LEAD_MS, journeySoundtrack, paintJourney, playJourneyCues } from './mapJourney.js';
import { paintIslandTrails, paintStarfield } from './mapSceneArt.js';

export function MapScene({ journey, onJourneyCue }) {
  const canvas = useRef(null);
  useLayoutEffect(() => {
    if (!globalThis.CanvasRenderingContext2D) return;
    const surface = canvas.current;
    const host = surface.parentElement;
    const ctx = surface.getContext('2d');
    if (!ctx) return;
    const media = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const cache = new Map();
    const frame = surface.ownerDocument.createElement('canvas');
    frame.width = ISLAND_WIDTH;
    frame.height = ISLAND_HEIGHT + MAP_ISLAND_TAIL;
    const frameCtx = frame.getContext('2d');
    if (!frameCtx) return;
    const paintRect = target => (color, ...bounds) => {
      target.fillStyle = color;
      target.fillRect(...bounds);
    };
    const effectRect = paintRect(frameCtx);
    const tiles = () => [...host.querySelectorAll('[data-map-tile]')];
    let islands = [], route, soundtrack = [], animation, previous = -Infinity, lastCue = -1;
    const journeyStart = performance.now();

    const draw = time => {
      ctx.clearRect(0, 0, surface.width, surface.height);
      paintStarfield(ctx, surface.width, surface.height, time, media?.matches);
      paintIslandTrails(ctx, islands);
      const tick = media?.matches ? 0 : Math.floor(time * .06);
      for (const island of islands) {
        const { id, locked, x, y, w, h, landing } = island;
        const overflow = id === 'flooded';
        const key = id;
        if (!cache.has(key)) {
          const tile = surface.ownerDocument.createElement('canvas');
          tile.width = ISLAND_WIDTH;
          tile.height = ISLAND_HEIGHT;
          const tileCtx = tile.getContext('2d');
          if (!tileCtx) continue;
          paintWorldIslandTerrain(paintRect(tileCtx), id, overflow);
          cache.set(key, tile);
        }
        ctx.globalAlpha = locked ? .74 : 1;
        frameCtx.clearRect(0, 0, frame.width, frame.height);
        frameCtx.drawImage(cache.get(key), 0, 0);
        paintWorldIslandFeatures(effectRect, id, locked, tick, overflow);
        paintMapIslandAmbience(effectRect, id, tick, landing);
        ctx.drawImage(frame, x, y, w, h * frame.height / ISLAND_HEIGHT);
      }
      ctx.globalAlpha = 1;
      if (route && !media?.matches && time - journeyStart >= JOURNEY_LEAD_MS) {
        const elapsed = time - journeyStart - JOURNEY_LEAD_MS;
        const phase = paintJourney(paintRect(ctx), route, elapsed);
        if (surface.dataset.journeyPhase !== phase) surface.dataset.journeyPhase = phase;
        if (!document.hidden) playJourneyCues(soundtrack, lastCue, elapsed, onJourneyCue);
        lastCue = elapsed;
      }
    };

    const measure = () => {
      const cave = host.querySelector('[data-map-tile=cave]');
      const crystal = host.querySelector('[data-map-tile=crystal]');
      const flooded = host.querySelector('[data-map-tile=flooded]');
      const rect = element => {
        const { left: x, top: y, width: w, height: h } = element.getBoundingClientRect();
        return { x, y, w, h, id: element.dataset.mapTile };
      };
      const shiftTile = (el, property, axis, offset) => {
        const old = parseFloat(window.getComputedStyle(el.parentElement)[axis]) || 0;
        const shift = Math.round(old + offset);
        if (Math.abs(shift - old) >= .5) host.style.setProperty(property, `${shift}px`);
      };
      if (crystal) {
        const source = rect(crystal);
        if (source.w && cave?.getBoundingClientRect().width) {
          shiftTile(cave, '--cave-shift', 'left', caveDropOffset(rect(cave), source));
        }
        if (source.w && flooded?.getBoundingClientRect().width) {
          shiftTile(flooded, '--flooded-shift', 'top', floodedStairOffset(source, rect(flooded)));
        }
      }
      const top = host.getBoundingClientRect();
      let height = host.clientHeight;
      islands = tiles().map(el => {
        const r = el.getBoundingClientRect();
        height = Math.max(height, r.bottom - top.top + host.scrollTop);
        const bar = el.dataset.mapTile === 'flooded'
          ? el.parentElement.querySelector('.island-progress')?.getBoundingClientRect() : null;
        const landing = bar && r.width && r.height ? waterfallLanding(r, bar) : undefined;
        return { id: el.dataset.mapTile, landing, locked: el.dataset.locked === 'true',
          x: Math.round((r.left - top.left + host.scrollLeft) / 2), y: Math.round((r.top - top.top + host.scrollTop) / 2),
          w: Math.round(r.width / 2), h: Math.round(r.height / 2) };
      });
      route = journey && createJourneyRoute(islands, journey.from, journey.to);
      soundtrack = route ? journeySoundtrack(route) : [];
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
    tiles().forEach(tile => {
      resize?.observe(tile);
      const bar = tile.parentElement.querySelector('.island-progress');
      if (bar) resize?.observe(bar);
    });
    window.addEventListener('resize', measure);
    media?.addEventListener?.('change', syncMotion);
    return () => {
      cancelAnimationFrame(animation);
      delete surface.dataset.journeyPhase;
      resize?.disconnect();
      window.removeEventListener('resize', measure);
      media?.removeEventListener?.('change', syncMotion);
    };
  }, [journey, onJourneyCue]);
  return <canvas ref={canvas} className="map-scene" aria-hidden="true" />;
}
