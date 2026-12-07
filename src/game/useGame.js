import { useCallback, useEffect, useRef, useState } from 'react';
import { assign, createLevel, firstEligible, isExitClosed, STEP_MS, step, TICKS_PER_SECOND } from './engine.js';
import { defaultSkill, LEVELS } from './levels.js';
import { layoutForScreen, PORTRAIT_MEDIA } from './portrait.js';
import { armNuke } from './nuke.js';
import { paintDisplay } from './paint.js';
import { createGameAudio, readSoundPreference, saveSoundPreference } from './audio.js';
import { currentEffort } from './effort.js';

const SKILL_MESSAGES = {
  build: '¡Construcción iniciada!',
  block: 'Bloqueador asignado.',
  umbrella: 'Paraguas equipado. Se abrirá en las caídas largas.',
  tunnel: 'Tunelador asignado. Abrirá paso al llegar al muro.',
  dig: 'Excavación iniciada. El resto puede bajar por el pozo.',
  blast: 'Mecha encendida. El resto de los topos sigue en marcha.',
};

const availability = level => Object.fromEntries(
  Object.keys(SKILL_MESSAGES).map(skill => [skill, Boolean(firstEligible(level, skill))]),
);

const snapshot = level => ({
  saved: level.saved, lost: level.lost, leftBehind: level.leftBehind, tools: { ...level.tools },
  definition: level.definition, width: level.width, height: level.height,
  seconds: Math.max(0, level.definition.seconds - Math.floor(level.tick / TICKS_PER_SECOND)), result: level.result,
  activity: currentEffort(level), available: availability(level),
  guardRemains: level.crew.some(a => a.role === 'block'),
  nuke: level.nuke, exitClosed: isExitClosed(level), canNuke: !level.nuke && !level.result && level.crew.some(a => a.role !== 'impact'),
});

function selectLayout(level) {
  return layoutForScreen(level, globalThis.matchMedia?.(PORTRAIT_MEDIA)?.matches ?? false);
}

export function useGame() {
  const level = useRef(null);
  if (!level.current) level.current = createLevel(selectLayout(LEVELS[0]), { intro: true });
  const canvas = useRef(null);
  const [view, setView] = useState(() => snapshot(level.current));
  const [status, setStatus] = useState('ready');
  const [tool, setTool] = useState(() => defaultSkill(LEVELS[0]));
  const definition = view.definition;
  const [message, setMessage] = useState('');
  const [confirmingNuke, setConfirmingNuke] = useState(false);
  const [sound, setSound] = useState(readSoundPreference);
  const audio = useRef(null);
  if (!audio.current) audio.current = createGameAudio();

  useEffect(() => {
    const controller = audio.current;
    return () => controller.dispose();
  }, []);
  useEffect(() => {
    audio.current.setEnabled(sound);
    audio.current.setPlaying(status === 'running' && !confirmingNuke);
  }, [sound, status, confirmingNuke]);

  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    let frame, last, carry = 0;
    let lastAvailable = availability(level.current);
    function draw(now) {
      const current = level.current;
      if (last !== undefined && status === 'running' && !confirmingNuke && !document.hidden) {
        carry += Math.min(Math.max(0, now - last), 100);
        let changed = false;
        const effects = new Set();
        const emit = event => effects.add(event);
        while (carry >= STEP_MS) {
          const previousTick = current.tick;
          const previousBricks = current.stairs?.count;
          const previousSaved = current.saved;
          const previousLost = current.lost;
          step(current, emit);
          carry -= STEP_MS;
          if ((current.tick !== previousTick && current.tick % TICKS_PER_SECOND === 0) || current.result ||
              current.saved !== previousSaved || current.lost !== previousLost || current.stairs?.count !== previousBricks) {
            changed = true;
          }
          if (current.result) { setStatus('finished'); break; }
        }
        for (const effect of effects) audio.current.cue(effect);
        const available = availability(current);
        if (changed || Object.keys(available).some(skill => available[skill] !== lastAvailable[skill])) {
          setView(snapshot(current));
          lastAvailable = available;
        }
      }
      last = now;
      paintDisplay(ctx, current, tool);
      if (status === 'running' && !confirmingNuke && !current.result) frame = requestAnimationFrame(draw);
    }
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [status, tool, definition, confirmingNuke]);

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
    setView(snapshot(level.current));
    setTool(defaultSkill(nextLevel));
    setMessage('');
    setConfirmingNuke(false);
    setStatus(next);
  }, []);

  const canInteract = status === 'running' || status === 'paused';

  function applyToLeader() {
    if (!canInteract || confirmingNuke) return;
    const current = level.current;
    const leader = firstEligible(current, tool);
    if (!leader || !assign(current, leader.id, tool)) return;
    const ctx = canvas.current?.getContext('2d');
    if (ctx) paintDisplay(ctx, current, tool);
    setView(snapshot(current));
    setMessage(tool === 'tunnel' && leader.role === 'tunnel' ? 'El topo está abriendo un túnel.' : SKILL_MESSAGES[tool]);
  }

  const levelNumber = LEVELS.findIndex(candidate => candidate.id === definition.id) + 1;
  const hasNext = levelNumber < LEVELS.length;
  return { canvas, status, view, tool, message, reset, applyToLeader, sound, levelNumber, hasNext, confirmingNuke,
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
      setMessage('Nuke activado. Mira la cuenta atrás sobre los topos.');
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
    choose(next) { setTool(next); setMessage(''); },
    toggle() {
      if (confirmingNuke) return;
      if (status === 'finished' && view.result === 'win' && hasNext) reset('ready', selectLayout(LEVELS[levelNumber]));
      else if (status === 'ready' || status === 'finished') reset('running');
      else setStatus(status === 'running' ? 'paused' : 'running');
    },
  };
}
