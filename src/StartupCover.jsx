import React, { useEffect, useRef, useState } from 'react';
import { DesktopCover } from './DesktopCover.jsx';
import coverTall from './art/cover-tall.webp';
import './StartupCover.css';

export const STARTUP_COVER_MS = 2000;

export function StartupCover({ locale, onStart, children }) {
  const [stage, setStage] = useState('loading');
  const play = useRef(null);
  useEffect(() => {
    const timeout = window.setTimeout(() => setStage('ready'), STARTUP_COVER_MS);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => {
    if (stage === 'ready') play.current?.focus({ preventScroll: true });
  }, [stage]);

  if (stage === 'playing') return children;
  const es = locale === 'es';

  function start() {
    // Unlock Web Audio synchronously with a real in-frame gesture, before
    // React opens the map. The same controller will play across both scenes.
    onStart?.();
    setStage('playing');
  }

  return (
    <main className="startup-cover" aria-label="Molelings" lang={locale}
      style={{ '--startup-duration': `${STARTUP_COVER_MS}ms` }}>
      <div className="startup-art">
        <DesktopCover />
        <img className="startup-portrait" src={coverTall} alt="Molelings" fetchPriority="high" />
      </div>
      <div className="startup-indicator">
        {stage === 'loading' ? <>
          <span role="status">{es ? 'Cargando…' : 'Loading…'}</span>
          <div className="startup-track" aria-hidden="true"><span /></div>
        </> : <button ref={play} className="startup-play" type="button" onClick={start}>
          {es ? 'Jugar' : 'Play'}
        </button>}
      </div>
    </main>
  );
}
