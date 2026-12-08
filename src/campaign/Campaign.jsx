import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import App, { embedFromSearch } from '../App.jsx';
import { createGameAudio, readSoundPreference } from '../game/audio.js';
import { LEVELS } from '../game/levels.js';
import { localeFromSettings } from '../i18n/index.js';
import { readCampaign, saveCampaign, worldProgress, clearLevel, resumeAt } from './progress.js';
import { WorldMap, WorldTransition } from './WorldMap.jsx';

export function Campaign({ initialLocale = localeFromSettings(), embed = embedFromSearch(), storage, PreviewTools, audioController } = {}) {
  const audio = useRef(null);
  if (!audio.current) audio.current = audioController ?? createGameAudio();
  const controller = audio.current;
  useEffect(() => {
    const onVisibilityChange = () => controller.setAudible(!document.hidden);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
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

  function enter(id) {
    const world = worlds.find(entry => entry.id === id);
    if (!world?.unlocked) return;
    setHighlighted(null);
    startMusic(id);
    setPlaying({ world: id, level: resumeAt(world, completed) });
  }

  function startMusic(world) {
    controller.setWorld(world);
    controller.setPlaying(false);
    controller.setEnabled(readSoundPreference());
    controller.setAudible(!document.hidden);
    controller.unlock();
  }

  function goToMap() {
    controller.setPlaying(false);
    controller.setEnabled(false);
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
    controller.setEnabled(false);
    setPlaying(null);
    setTransition({ from, to });
  }

  const endTransition = useCallback(() => setTransition(null), []);
  return <>
    {transition ? <WorldTransition {...transition} locale={locale} onDone={endTransition} />
      : playing ? <App key={`${playing.practice ? 'test' : 'campaign'}:${playing.level}`}
        embed={embed} initialLocale={locale} onLocaleChange={changeLanguage} audio={controller}
        campaign={{ world: playing.world, initialLevel: playing.level, onWin: playing.practice ? undefined : onWin,
          goToMap, unlock: playing.practice ? null : unlock, practice: playing.practice }} />
      : <WorldMap worlds={worlds} locale={locale} onLanguage={changeLanguage}
        onEnter={enter} highlighted={highlighted} embed={embed} />}
    {PreviewTools && <Suspense fallback={null}><PreviewTools locale={locale}
      onLevel={previewLevel} onTransition={previewTransition} /></Suspense>}
  </>;
}
