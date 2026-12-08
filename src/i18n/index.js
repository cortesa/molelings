import { levelsEn } from './level-en.js';
import { levelsEs } from './level-es.js';

export const GAME_NAME = 'Molelings';
const es = {
  language: 'Idioma', strapline: 'PUZLE RETRO · PROTOTIPO TÁCTIL',
  level: 'Nivel', safe: 'A SALVO', time: 'TIEMPO', pace: 'Ritmo',
  exitClosed: 'La salida está cerrada.',
  goal: (goal, lost) => `Objetivo: ${goal} a salvo · ${lost} perdidos`,
  leftBehind: count => `${count} sin rescatar`,
  goalMet: left => `Meta cumplida. Quedan ${left} por rescatar.`,
  guardRemains: 'Meta cumplida. El bloqueador sigue en su puesto.',
  play: 'Jugar', retry: 'Jugar otra vez', next: 'Siguiente nivel', nextWorld: 'Siguiente mundo', restart: 'Reiniciar',
  paused: 'PAUSA', pause: 'Pausar', resume: 'Continuar', settings: 'Ajustes', close: 'Cerrar', score: 'Marcador',
  win: (saved, total) => `¡Nivel superado! ${saved}/${total}`,
  lost: (saved, total) => `Rescatados: ${saved}/${total}`,
  save: (goal, total) => `Salva a ${goal} de ${total}`,
  gameOver: 'Fin de la partida',
  sound: 'Sonido', mute: 'Silenciar', unmute: 'Activar sonido',
  abandon: 'Nuke: abandonar la partida', nukeTitle: '¿Activar Nuke?',
  nukeBody: 'Todos los topos que quedan explotarán y se dará por terminada la partida.',
  cancel: 'Cancelar', nuke: 'Activar Nuke', nukeActive: 'Nuke activado. Mira la cuenta atrás sobre los topos.',
  skills: 'Habilidades', available: count => `${count} disponibles`, apply: 'Aplicar al líder',
};
const en = {
  language: 'Language', strapline: 'RETRO PUZZLE · TOUCH PROTOTYPE',
  level: 'Level', safe: 'SAFE', time: 'TIME', pace: 'Pace',
  exitClosed: 'The exit is closed.',
  goal: (goal, lost) => `Goal: ${goal} to safety · ${lost} lost`,
  leftBehind: count => `${count} left behind`,
  goalMet: left => `Goal met. ${left} still to rescue.`,
  guardRemains: 'Goal met. The blocker is still on duty.',
  play: 'Play', retry: 'Play again', next: 'Next level', nextWorld: 'Next world', restart: 'Restart',
  paused: 'PAUSED', pause: 'Pause', resume: 'Resume', settings: 'Settings', close: 'Close', score: 'Score',
  win: (saved, total) => `Level cleared! ${saved}/${total}`,
  lost: (saved, total) => `Rescued: ${saved}/${total}`,
  save: (goal, total) => `Save ${goal} of ${total}`,
  gameOver: 'Game over',
  sound: 'Sound', mute: 'Mute', unmute: 'Unmute',
  abandon: 'Nuke: abandon the run', nukeTitle: 'Activate Nuke?',
  nukeBody: 'All remaining moles will explode and the run will end.',
  cancel: 'Cancel', nuke: 'Activate Nuke', nukeActive: 'Nuke activated. Watch the countdown above the moles.',
  skills: 'Skills', available: count => `${count} available`, apply: 'Apply to leader',
};

const skillsEs = {
  build: ['Construir', '¡Construcción iniciada!'],
  block: ['Bloquear', 'Bloqueador asignado.'],
  blast: ['Explosión', 'Mecha encendida. El resto de los topos sigue en marcha.'],
  dig: ['Excavar', 'Excavación iniciada. El resto puede bajar por el pozo.'],
  umbrella: ['Paraguas', 'Paraguas equipado. Se abrirá en las caídas largas.'],
  tunnel: ['Tunelar', 'Tunelador asignado. Abrirá paso al llegar al muro.', 'El topo está abriendo un túnel.'],
  mine: ['Minar', 'El topo está abriendo un túnel en diagonal.'],
  climb: ['Escalar', 'Escalador equipado. Trepará al llegar a una pared de roca.'],
  swim: ['Nadar', 'Nadador equipado. Empezará a nadar en aguas profundas.'],
};
const skillsEn = {
  build: ['Build', 'Bridge construction started!'],
  block: ['Block', 'Blocker assigned.'],
  blast: ['Blast', 'Fuse lit. The other moles keep moving.'],
  dig: ['Dig', 'Digging started. The others can drop through the shaft.'],
  umbrella: ['Umbrella', 'Umbrella equipped. It will open on long falls.'],
  tunnel: ['Tunnel', 'Tunneller equipped. It will start cutting when it reaches the wall.', 'The mole is cutting a tunnel.'],
  mine: ['Mine', 'The mole is cutting a downhill tunnel.'],
  climb: ['Climb', 'Climber equipped. It will climb when it reaches a rock wall.'],
  swim: ['Swim', 'Swimmer equipped. It will swim in deep water.'],
};

export const copy = {
  es: { ui: es, levels: levelsEs, skills: skillsEs, worlds: { cave: 'Cueva', crystal: 'Cristal', flooded: 'Inundado' },
    effort: { swim: 'Natación', walk: 'Marcha', build: 'Construcción', dig: 'Excavación', tunnel: 'Túnel', climb: 'Escalada', mine: 'Minería' } },
  en: { ui: en, levels: levelsEn, skills: skillsEn, worlds: { cave: 'Cave', crystal: 'Crystal', flooded: 'Flooded' },
    effort: { swim: 'Swimming', walk: 'Walking', build: 'Building', dig: 'Digging', tunnel: 'Tunnelling', climb: 'Climbing', mine: 'Mining' } },
};

function supportedLanguage(tag) {
  const language = tag?.toLowerCase().split('-')[0];
  return language === 'es' || language === 'en' ? language : undefined;
}

export function localeFromSettings(search = globalThis.location?.search, languages = globalThis.navigator?.languages ?? []) {
  const requested = supportedLanguage(new URLSearchParams(search).get('lang'));
  return requested ?? languages.map(supportedLanguage).find(Boolean) ?? 'es';
}

export function levelCopy(level, locale) {
  const levels = copy[locale].levels;
  return { ...levels[level.id], ...levels[level.copyKey] };
}

export function messageCopy(message, locale) {
  if (!message) return '';
  if (message.key === 'nukeActive') return copy[locale].ui.nukeActive;
  return copy[locale].skills[message.key][message.active ? 2 : 1];
}
