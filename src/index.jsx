import React from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { Campaign } from './campaign/Campaign.jsx';
import { StartupCover } from './StartupCover.jsx';
import { localeFromSettings } from './i18n/index.js';

const locale = localeFromSettings();
createRoot(document.getElementById('root')).render(
  <StartupCover locale={locale}>
    <Campaign initialLocale={locale} />
  </StartupCover>
);

// The previous entry point explicitly disabled the optional service worker.
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then(registration => registration.unregister());
}
