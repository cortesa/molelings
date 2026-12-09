import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import App, { embedFromSearch } from '../App.jsx';
import { createGameAudio, readSoundPreference, saveSoundPreference } from '../game/audio.js';
import { LEVELS } from '../game/levels.js';
import { localeFromSettings } from '../i18n/index.js';
import { readCampaign, saveCampaign, worldProgress, clearLevel, resumeAt } from './progress.js';
import { WorldMap, WorldTransition } from './WorldMap.jsx';

export function Campaign({ initialLocale = localeFromSettings(), embed = embedFromSearch(), storage, PreviewTools, audioController } = {}) {
  const audio = useRef(null);
  if (!audio.current) audio.current = audioController ?? createGameAudio();
  const controller = audio.current;
  const [mapSound, setMapSound] = useState(false);
  useEffect(() => {
    const onVisibilityChange = () => controller.setAudible(!document.hidden);
    let active = true;
    controller.setWorld('map');
    const enabled = readSoundPreference();
    controller.setEnabled(enabled);
    controller.setAudible(!document.hidden);
    // Browsers that allow autoplay can start immediately. If they suspend
    // Web Audio, the in-frame sound button is a real gesture that resumes it.
    if (enabled) controller.unlock(() => {
      if (active && readSoundPreference()) setMapSound(true);
    });
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      active = false;
      controller.dispose();
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, [controller]);

  const [locale, setLocale] = useState(initialLocale);
  const [completed, setCompleted] = useState(() => readCampaign(storage));
  const progressRef = useRef(completed);
  const [playing, setPlaying] = useState(null);
  const [unlock, setUnlock] = useState(null);
  const [transition, setTransition] = useState(null);
  const [highlighted, setHighlighted] = useState(null);
  const worlds = worldProgress(completed);

  useEffect(() => { document.documentElement.lang = locale; }, [locale]);
  const changeLanguage = useCallback(next => {
    setLocale(next);
    const url = new URL(window.location.href);
    url.searchParams.set('lang', next);
    window.history.replaceState(window.history.state, '', url);
  }, []);

  const onWin = useCallback(id => {
    const next = clearLevel(progressRef.current, id);
    if (next.completed === progressRef.current) return;
    progressRef.current = next.completed;
    setCompleted(next.completed);
    saveCampaign(next.completed, storage);
    if (next.unlock) setUnlock(next.unlock);
  }, [storage]);

  function resetProgress() {
    // Drop only the campaign save, keeping sound and language preferences.
    const empty = new Set();
    progressRef.current = empty;
    setCompleted(empty);
    setUnlock(null);
    setHighlighted(null);
    saveCampaign(empty, storage);
  }

  function enter(id) {
    const world = worlds.find(entry => entry.id === id);
    if (!world?.unlocked) return;
    setHighlighted(null);
    startMusic(id);
    setPlaying({ world: id, level: resumeAt(world, completed) });
  }

  function startMusic(world, onRunning) {
    controller.setWorld(world);
    controller.setPlaying(false);
    controller.setEnabled(readSoundPreference());
    controller.setAudible(!document.hidden);
    controller.unlock(onRunning);
  }

  function toggleMapSound() {
    const next = !mapSound;
    saveSoundPreference(next);
    if (next) playMap();
    else {
      controller.setEnabled(false);
      setMapSound(false);
    }
  }

  function playMap() {
    setMapSound(false);
    startMusic('map', () => { if (readSoundPreference()) setMapSound(true); });
  }

  function goToMap() {
    playMap();
    if (unlock && !playing?.practice) {
      setTransition({ from: playing.world, to: unlock });
      setHighlighted(unlock);
      setUnlock(null);
    }
    setPlaying(null);
  }

  function previewLevel(id) {
    const level = LEVELS.find(candidate => candidate.id === id);
    if (!level) return;
    startMusic(level.world);
    setTransition(null);
    setPlaying({ world: level.world, level: id, practice: true });
  }

  function previewTransition(from, to) {
    playMap();
    setPlaying(null);
    setTransition({ from, to });
  }

  const endTransition = useCallback(() => setTransition(null), []);
  return <>
    {transition ? <WorldTransition {...transition} locale={locale} onDone={endTransition} />
      : playing ? <App key={`${playing.practice ? 'test' : 'campaign'}:${playing.level}`}
        embed={embed} initialLocale={locale} onLanguage={changeLanguage} audio={controller}
        campaign={{ world: playing.world, initialLevel: playing.level, onWin: playing.practice ? undefined : onWin,
          goToMap, unlock: playing.practice ? null : unlock, practice: playing.practice }} />
      : <WorldMap worlds={worlds} locale={locale} onLanguage={changeLanguage}
        onEnter={enter} highlighted={highlighted} embed={embed} sound={mapSound} onToggleSound={toggleMapSound}
        canReset={completed.size > 0} onReset={resetProgress} />}
    {PreviewTools && <Suspense fallback={null}><PreviewTools locale={locale}
      onLevel={previewLevel} onTransition={previewTransition} /></Suspense>}
  </>;
}
