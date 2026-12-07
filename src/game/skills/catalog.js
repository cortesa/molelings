// Display data and movement pace are shared by the HUD, panel and simulator.
export const SKILL_CATALOG = Object.freeze({
  build: { name: 'Construir', message: '¡Construcción iniciada!', factor: .8,
    effort: { action: 'Construcción', priority: 1, active: (level, a) => a.role === 'build' && a.id === level.stairs?.builderId } },
  block: { name: 'Bloquear', message: 'Bloqueador asignado.', factor: 0 },
  blast: { name: 'Explosión', message: 'Mecha encendida. El resto de los topos sigue en marcha.' },
  dig: { name: 'Excavar', message: 'Excavación iniciada. El resto puede bajar por el pozo.', factor: .24,
    effort: { action: 'Excavación', priority: 2, active: (_, a) => a.role === 'dig' } },
  umbrella: { name: 'Paraguas', message: 'Paraguas equipado. Se abrirá en las caídas largas.' },
  tunnel: { name: 'Tunelar', message: a => a.role === 'tunnel' ? 'El topo está abriendo un túnel.'
    : 'Tunelador asignado. Abrirá paso al llegar al muro.', factor: .5,
    effort: { action: 'Túnel', priority: 3, active: (_, a) => a.role === 'tunnel' } },
  climb: { name: 'Escalar', message: 'Escalador equipado. Trepará al llegar a una pared de roca.', factor: .6,
    effort: { action: 'Escalada', priority: 2, active: (_, a) => a.role === 'climb' } },
});

export const SKILL_IDS = Object.freeze(Object.keys(SKILL_CATALOG));
export const SKILL_TILES = Object.freeze(SKILL_IDS.map(id => ({ id, name: SKILL_CATALOG[id].name })));

export function skillMessage(id, agent) {
  const { message } = SKILL_CATALOG[id];
  return typeof message === 'function' ? message(agent) : message;
}
