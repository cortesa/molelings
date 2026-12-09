import { FLOODED_LEVELS } from './levels/flooded.js';
import { SKILL_IDS } from './skills/catalog.js';
import { TURN, RAVINE } from './levels/classic.js';
import { FISSURE, DEEP_PASS } from './levels/blast.js';
import { SHAFT, SHAFT_TURN, SHAFT_BRIDGE } from './levels/shaft.js';
import { SOFT_LANDING, THROUGH_ROCK } from './levels/advanced.js';
import { TWO_PATHS } from './levels/mine.js';
import { AGAINST_FLOW, HANGING_WELL, LAST_GALLERY } from './levels/caveFinal.js';
import { REVERSE_BRIDGE, FUSE_AND_SHAFT, QUARTZ_HEART } from './levels/crystalFinal.js';
import { OPEN_AIR, HOLLOW_NEEDLE, SEALED_VAULT } from './levels/crystalRuns.js';
import { FIRST_VEIN, UNDER_VEIN } from './levels/crystal.js';
import { CHIMNEY } from './levels/chimney.js';

export { TURN, RAVINE, FISSURE, DEEP_PASS, SHAFT, SHAFT_TURN, SHAFT_BRIDGE, SOFT_LANDING, THROUGH_ROCK, CHIMNEY, TWO_PATHS, HANGING_WELL, AGAINST_FLOW, LAST_GALLERY, FIRST_VEIN };

export const WORLD_LEVELS = [
  { id: 'cave', levels: [TURN, RAVINE, FISSURE, DEEP_PASS, SHAFT, SOFT_LANDING, THROUGH_ROCK, CHIMNEY, TWO_PATHS, HANGING_WELL, AGAINST_FLOW, LAST_GALLERY] },
  { id: 'crystal', levels: [FIRST_VEIN, UNDER_VEIN, OPEN_AIR, HOLLOW_NEEDLE, SEALED_VAULT, REVERSE_BRIDGE, FUSE_AND_SHAFT, QUARTZ_HEART] },
  { id: 'flooded', levels: FLOODED_LEVELS },
];
export const LEVELS = WORLD_LEVELS.flatMap(world => world.levels);

export function chooseLayout(level, random = Math.random) {
  if (level.id !== SHAFT.id) return level;
  const variants = [SHAFT_TURN, SHAFT_BRIDGE];
  return variants[Math.floor(random() * variants.length)];
}

export function defaultSkill(level) {
  return level.initialSkill ?? SKILL_IDS.find(skill => level.tools[skill] > 0);
}
