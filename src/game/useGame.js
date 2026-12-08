import { visibleDrownings } from './drowning.js';
import { useCallback, useEffect, useRef, useState } from 'react';
import { assign, createLevel, firstEligible } from './engine.js';
import { defaultSkill, LEVELS } from './levels.js';
import { layoutForScreen, PORTRAIT_MEDIA } from './portrait.js';
import { armNuke } from './nuke.js';
import { paintDisplay } from './paint.js';
import { createGameAudio, readSoundPreference, saveSoundPreference } from './audio.js';
import { availability, snapshot } from './roundView.js';
import { advanceFrame } from './frame.js';
import { STEP_MS } from './world.js';
import { visibleRescues } from './rescue.js';

function selectLayout(level) {
  return layoutForScreen(level, globalThis.matchMedia?.(PORTRAIT_MEDIA)?.matches ?? false);
}

export function useGame(initialId, sharedAudio) {
  const initialLevel = LEVELS.find(candidate => candidate.id === initialId) ?? LEVELS[0];
  const level = useRef(null);
  if (!level.current) level.current = createLevel(selectLayout(initialLevel), { intro: true });
  const canvas = useRef(null);
  const afterFinishMs = useRef(0);
  const [view, setView] = useState(() => snapshot(level.current));
  const [status, setStatus] = useState('ready');
  const [tool, setTool] = useState(() => defaultSkill(initialLevel));
  const definition = view.definition;
  const [message, setMessage] = useState('');
  const [confirmingNuke, setConfirmingNuke] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [sound, setSound] = useState(readSoundPreference);
  const audio = useRef(null);
  if (!audio.current) audio.current = sharedAudio ?? createGameAudio();

  useEffect(() => {
    const controller = audio.current;
    return sharedAudio ? undefined : () => controller.dispose();
  }, [sharedAudio]);
  useEffect(() => {
    audio.current.setWorld(definition.world);
    audio.current.setEnabled(sound);
    audio.current.setPlaying(status === 'running' && !confirmingNuke && !settingsOpen);
  }, [definition.world, sound, status, confirmingNuke, settingsOpen]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    let frame, last, carry = 0;
    let lastAvailable = availability(level.current);
    function draw(now) {
      const current = level.current;
      const running = status === 'running' && !confirmingNuke && !settingsOpen && !document.hidden;
      if (last !== undefined && running) {
        const elapsed = Math.min(Math.max(0, now - last), 100);
        if (current.result) {
          // The score and timer are final; only the last animation advances.
          afterFinishMs.current += elapsed;
        } else {
          const effects = new Map();
          const advanced = advanceFrame(current, carry + elapsed, (event, id, reason) => {
            const cue = event === 'lost' ? ({ impact: 'impact', water: 'drown' }[reason] ?? event) : event;
            if (!effects.has(cue)) effects.set(cue, id);
          });
          carry = advanced.carry;
          for (const [effect, id] of effects) audio.current.cue(effect, id);
          const available = availability(current);
          if (advanced.changed || Object.keys(available).some(skill => available[skill] !== lastAvailable[skill])) {
            setView(snapshot(current));
            lastAvailable = available;
          }
        }
      }
      last = now;
      const visualTick = current.tick + Math.floor(afterFinishMs.current / STEP_MS);
      const waitingForAnimation = current.result && (visibleRescues(current, visualTick).length > 0 ||
        visibleDrownings(current, visualTick).length > 0);
      paintDisplay(ctx, current, tool, visualTick);
      if (status === 'running' && !confirmingNuke && !settingsOpen) {
        if (current.result && !waitingForAnimation) setStatus('finished');
        else frame = requestAnimationFrame(draw);
      }
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [status, tool, definition, confirmingNuke, settingsOpen]);

  useEffect(() => {
    const onVisibilityChange = () => {
      audio.current.setAudible(!document.hidden);
      if (document.hidden) {
        audio.current.setPlaying(false);
        setStatus(s => s === 'running' ? 'paused' : s);
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => document.removeEventListener('visibilitychange', onVisibilityChange);
  }, []);

  const reset = useCallback((next = 'ready', nextLevel = level.current.definition) => {
    level.current = createLevel(nextLevel, { intro: true });
    afterFinishMs.current = 0;
    setView(snapshot(level.current));
    setTool(defaultSkill(nextLevel));
    setMessage('');
    setConfirmingNuke(false);
    setSettingsOpen(false);
    setStatus(next);
  }, []);

  const canInteract = !settingsOpen && (status === 'running' || status === 'paused');

  function applyToLeader() {
    if (!canInteract || confirmingNuke) return;
    const current = level.current;
    const leader = firstEligible(current, tool);
    if (!leader || !assign(current, leader.id, tool)) return;
    const ctx = canvas.current?.getContext('2d');
    if (ctx) paintDisplay(ctx, current, tool);
    setView(snapshot(current));
    setMessage({ key: tool, active: tool === 'tunnel' && leader.role === 'tunnel' });
  }

  const levelNumber = LEVELS.findIndex(candidate => candidate.id === definition.id) + 1;
  const nextLevel = LEVELS[levelNumber];
  const hasNext = Boolean(nextLevel);
  const nextWorld = hasNext && nextLevel.world !== definition.world;
  return { canvas, status, view, tool, message, reset, applyToLeader, sound, levelNumber, hasNext, nextWorld, confirmingNuke, settingsOpen,
    openSettings() { if (!confirmingNuke) setSettingsOpen(true); },
    closeSettings() { setSettingsOpen(false); },
    selectLevel(id) {
      const selected = LEVELS.find(candidate => candidate.id === id);
      if (selected && selected.id !== definition.id) reset('ready', selectLayout(selected));
    },
    requestNuke() { if (canInteract && view.canNuke) setConfirmingNuke(true); },
    cancelNuke() { setConfirmingNuke(false); },
    confirmNuke() {
      if (!confirmingNuke) return;
      setConfirmingNuke(false);
      if (!canInteract || !armNuke(level.current)) return;
      setView(snapshot(level.current));
      setMessage({ key: 'nukeActive' });
      if (status === 'paused') setStatus('running');
    },
    unlockAudio() { if (sound) audio.current.unlock(); },
    toggleSound() {
      const next = !sound;
      audio.current.setEnabled(next);
      if (next) audio.current.unlock();
      saveSoundPreference(next);
      setSound(next);
    },
    choose(next) { if (!settingsOpen) { setTool(next); setMessage(''); } },
    toggle() {
      if (confirmingNuke || settingsOpen) return;
      if (status === 'finished' && view.result === 'win' && hasNext) reset('ready', selectLayout(nextLevel));
      else if (status === 'ready' || status === 'finished') reset('running');
      else setStatus(status === 'running' ? 'paused' : 'running');
    },
  };
}
