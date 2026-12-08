import React, { useCallback, useEffect, useRef, useState } from 'react';
import App, { embedFromSearch } from '../App.jsx';
import { localeFromSettings } from '../i18n/index.js';
import { readCampaign, saveCampaign, worldProgress, clearLevel, resumeAt } from './progress.js';
import { WorldMap, WorldTransition } from './WorldMap.jsx';

export function Campaign({ initialLocale = localeFromSettings(), embed = embedFromSearch(), storage } = {}) {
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
    setPlaying({ world: id, level: resumeAt(world, completed) });
  }

  function goToMap() {
    if (unlock) {
      setTransition({ from: playing.world, to: unlock });
      setHighlighted(unlock);
      setUnlock(null);
    }
    setPlaying(null);
  }

  const endTransition = useCallback(() => setTransition(null), []);
  if (transition) return <WorldTransition {...transition} locale={locale} onDone={endTransition} />;
  if (!playing) return <WorldMap worlds={worlds} locale={locale} onLanguage={changeLanguage}
    onEnter={enter} highlighted={highlighted} embed={embed} />;

  return <App key={playing.world} embed={embed} initialLocale={locale} onLocaleChange={changeLanguage}
    campaign={{ world: playing.world, initialLevel: playing.level, onWin, goToMap, unlock }} />;
}
