// Skill rules and effort are independent of the language shown in the HUD.
export const SKILL_CATALOG = Object.freeze({
  build: { factor: .8,
    effort: { priority: 1, active: (level, a) => a.role === 'build' && a.id === level.stairs?.builderId } },
  block: { factor: 0 },
  blast: {},
  dig: { factor: .24,
    effort: { priority: 2, active: (_, a) => a.role === 'dig' } },
  umbrella: {},
  tunnel: { factor: .5,
    effort: { priority: 3, active: (_, a) => a.role === 'tunnel' } },
  mine: { factor: .4,
    effort: { priority: 3, active: (_, a) => a.role === 'mine' } },
  climb: { factor: .6,
    effort: { priority: 2, active: (_, a) => a.role === 'climb' } },
  swim: { factor: .67, effort: { priority: 2, active: (_, a) => a.role === 'swim' } },
});
export const SKILL_IDS = Object.freeze(Object.keys(SKILL_CATALOG));
