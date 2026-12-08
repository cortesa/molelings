import React, { useEffect, useState } from 'react';
import coverWide from './art/cover-wide.webp';
import coverTall from './art/cover-tall.webp';
import './StartupCover.css';

export const STARTUP_COVER_MS = 2000;

export function StartupCover({ locale, children }) {
  const [opening, setOpening] = useState(true);
  useEffect(() => {
    const timeout = window.setTimeout(() => setOpening(false), STARTUP_COVER_MS);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!opening) return children;

  return (
    <main className="startup-cover" aria-label="Molelings" lang={locale}
      style={{ '--startup-duration': `${STARTUP_COVER_MS}ms` }}>
      <picture className="startup-art">
        <source media="(orientation: portrait)" srcSet={coverTall} />
        <img src={coverWide} alt="Molelings" fetchPriority="high" />
      </picture>
      <div className="startup-indicator">
        <span role="status">{locale === 'es' ? 'Cargando…' : 'Loading…'}</span>
        <div className="startup-track" aria-hidden="true"><span /></div>
      </div>
    </main>
  );
}
