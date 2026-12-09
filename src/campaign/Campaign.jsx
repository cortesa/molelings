import React, { Suspense, useCallback, useEffect, useRef, useState } from 'react';
import App, { embedFromSearch } from '../App.jsx';
import { createGameAudio, readSoundPreference, saveSoundPreference } from '../game/audio.js';
import { LEVELS, WORLD_LEVELS } from '../game/levels.js';
import { localeFromSettings } from '../i18n/index.js';
import { readCampaign, saveCampaign, worldProgress, clearLevel } from './progress.js';
import { WorldMap } from './WorldMap.jsx';
import { SceneFade, useSceneFade } from '../SceneFade.jsx';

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
  const [rehearsalWorld, setRehearsalWorld] = useState(null);
  const { phase, run: fade } = useSceneFade();
  const worlds = worldProgress(completed);
  const mapWorlds = rehearsalWorld
    ? worldProgress(new Set([...completed, ...WORLD_LEVELS
      .slice(0, WORLD_LEVELS.findIndex(world => world.id === rehearsalWorld) + 1)
      .flatMap(world => world.levels.map(level => level.id))]))
    : worlds;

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
    saveCampaign(empty, storage);
  }

  const startMusic = useCallback((world, onRunning) => {
    controller.setWorld(world);
    controller.setPlaying(false);
    controller.setEnabled(readSoundPreference());
    controller.setAudible(!document.hidden);
    controller.unlock(onRunning);
  }, [controller]);

  const enterWorld = useCallback((id, practice = false) => {
    const world = WORLD_LEVELS.find(entry => entry.id === id);
    if (!world) return;
    fade(() => {
      setTransition(null);
      setRehearsalWorld(null);
      setPlaying({ world: id, level: world.levels[0].id, practice });
    }, { start: () => startMusic(id) });
  }, [fade, startMusic]);

  function enter(id) {
    if (worlds.some(world => world.id === id && world.unlocked)) enterWorld(id);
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

  const playMap = useCallback(() => {
    setMapSound(false);
    startMusic('map', () => { if (readSoundPreference()) setMapSound(true); });
  }, [startMusic]);

  const onPracticeWin = useCallback(id => {
    const index = WORLD_LEVELS.findIndex(world => world.levels.at(-1)?.id === id);
    if (index >= 0 && WORLD_LEVELS[index + 1]) setUnlock(WORLD_LEVELS[index + 1].id);
  }, []);

  const goToMap = useCallback(() => {
    const journey = unlock && playing
      ? { from: playing.world, to: unlock, practice: Boolean(playing.practice) }
      : null;
    fade(() => {
      setPlaying(null);
      setUnlock(null);
      if (journey?.practice) setRehearsalWorld(journey.from);
    }, { start: playMap, finish: () => { if (journey) setTransition(journey); } });
  }, [fade, playMap, playing, unlock]);

  useEffect(() => {
    // Both paths use the real journey; only live wins change the save.
    if (unlock && playing) goToMap();
  }, [goToMap, playing, unlock]);

  function previewLevel(id) {
    const level = LEVELS.find(candidate => candidate.id === id);
    if (!level) return;
    startMusic(level.world);
    setUnlock(null);
    setRehearsalWorld(null);
    setTransition(null);
    setPlaying({ world: level.world, level: id, practice: true });
  }

  function previewTransition(from, to) {
    fade(() => { setPlaying(null); setUnlock(null); setRehearsalWorld(null); setTransition(null); }, {
      start: playMap, finish: () => setTransition({ from, to, practice: true }),
    });
  }

  const journeyCue = useCallback(event => controller.cue?.(event, 0), [controller]);
  const endTransition = useCallback(journey => {
    enterWorld(journey.to, Boolean(journey.practice));
  }, [enterWorld]);
  return <>
    {playing ? <App key={`${playing.practice ? 'test' : 'campaign'}:${playing.level}`}
        embed={embed} initialLocale={locale} onLanguage={changeLanguage} audio={controller}
        campaign={{ world: playing.world, initialLevel: playing.level, onWin: playing.practice ? onPracticeWin : onWin,
          goToMap, unlock, practice: playing.practice }} />
      : <WorldMap worlds={mapWorlds} locale={locale} onLanguage={changeLanguage}
        onEnter={enter} embed={embed} sound={mapSound} onToggleSound={toggleMapSound}
        canReset={completed.size > 0} onReset={resetProgress} journey={transition} onJourneyDone={endTransition} onJourneyCue={journeyCue} />}
    {PreviewTools && <Suspense fallback={null}><PreviewTools locale={locale}
      onLevel={previewLevel} onTransition={previewTransition} /></Suspense>}
    <SceneFade phase={phase} />
  </>;
}
