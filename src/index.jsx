import React, { lazy } from 'react';
import { createRoot } from 'react-dom/client';
import './index.css';
import { Campaign } from './campaign/Campaign.jsx';
import { StartupCover } from './StartupCover.jsx';
import { GameFrame } from './GameFrame.jsx';
import { embedFromSearch } from './App.jsx';
import { createGameAudio, readSoundPreference } from './game/audio.js';
import { localeFromSettings } from './i18n/index.js';

const locale = localeFromSettings();
const embed = embedFromSearch();
const audio = createGameAudio();

function enterGame() {
  audio.setWorld('map');
  audio.setPlaying(false);
  audio.setEnabled(readSoundPreference());
  audio.unlock();
}
const PreviewTools = import.meta.env.VITE_MOLELINGS_TEST_TOOLS === '1'
  ? lazy(() => import('./campaign/PreviewTools.jsx')) : undefined;

createRoot(document.getElementById('root')).render(
  <GameFrame embed={embed}>
    <StartupCover locale={locale} onStart={enterGame}>
      <Campaign initialLocale={locale} embed={embed} PreviewTools={PreviewTools} audioController={audio} />
    </StartupCover>
  </GameFrame>
);

if ('serviceWorker' in navigator) {
  navigator.serviceWorker.ready.then(registration => registration.unregister());
}
