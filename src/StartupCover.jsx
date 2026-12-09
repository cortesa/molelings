import React, { useEffect, useRef, useState } from 'react';
import coverWide from './art/cover-wide.webp';
import coverTall from './art/cover-tall.webp';
import './StartupCover.css';
import { SceneFade, useSceneFade } from './SceneFade.jsx';

export const STARTUP_COVER_MS = 2000;

export function StartupCover({ locale, onStart, children }) {
  const [stage, setStage] = useState('loading');
  const play = useRef(null);
  const fade = useSceneFade();
  useEffect(() => {
    const timeout = window.setTimeout(() => setStage('ready'), STARTUP_COVER_MS);
    return () => window.clearTimeout(timeout);
  }, []);
  useEffect(() => {
    if (stage === 'ready') play.current?.focus({ preventScroll: true });
  }, [stage]);

  const es = locale === 'es';

  function start() {
    // Unlock Web Audio synchronously with a real in-frame gesture, before
    // React opens the map. The same controller will play across both scenes.
    fade.run(() => setStage('playing'), { start: onStart });
  }

  return <>
    {stage === 'playing' ? children : <main className="startup-cover" aria-label="Molelings" lang={locale}
      style={{ '--startup-duration': `${STARTUP_COVER_MS}ms` }}>
      <picture className="startup-art">
        <source media="(orientation: portrait)" srcSet={coverTall} />
        <img src={coverWide} alt="Molelings" fetchPriority="high" />
      </picture>
      <div className="startup-indicator">
        {stage === 'loading' ? <>
          <span role="status">{es ? 'Cargando…' : 'Loading…'}</span>
          <div className="startup-track" aria-hidden="true"><span /></div>
        </> : <button ref={play} className="startup-play" type="button" onClick={start} disabled={fade.phase !== null}>
          {es ? 'Jugar' : 'Play'}
        </button>}
      </div>
    </main>}
    <SceneFade phase={fade.phase} />
  </>;
}
