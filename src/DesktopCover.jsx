import React, { useEffect, useRef } from 'react';
import { MapWordmark } from './campaign/MapWordmark.jsx';
import { COVER_HEIGHT, COVER_WIDTH, paintDesktopCover } from './art/desktopCover.js';

export function DesktopCover() {
  const canvas = useRef(null);
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (ctx) paintDesktopCover(ctx);
  }, []);
  return <div className="startup-desktop" role="img" aria-label="Molelings"
    style={{ '--art-ratio': COVER_WIDTH / COVER_HEIGHT }}>
    <canvas ref={canvas} width={COVER_WIDTH} height={COVER_HEIGHT} aria-hidden="true" />
    <MapWordmark className="startup-wordmark" animate={false} />
  </div>;
}
