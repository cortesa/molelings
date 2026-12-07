import { EXIT, GAP, PLATFORMS, profile } from '../terrain.js';
import { RAVINE } from './classic.js';
import { crackedRock } from './formations.js';

export const FISSURE = {
  id: 'grieta',
  world: 'cave',
  title: 'La grieta',
  lesson: 'Explosión',
  hint: 'Aplica Explosión cuando el líder llegue a la roca agrietada. Ese topo se queda ahí y abre paso al resto.',
  boardLabel: 'Túnel de cueva. Una cresta de roca agrietada corta el paso antes de la salida.',
  entrance: { x: 118, y: 106, dir: 1 },
  exit: { x: 267, y: 115 },
  platforms: [
    ...profile(0, 172, 106, [[16, 23, 1], [70, 80, -1], [92, 102, 1], [132, 143, -1], [149, 156, 1]]),
    ...crackedRock(172, 106),
    ...profile(182, 320, 115, [[206, 214, 1], [221, 229, -1], [243, 252, 1], [287, 301, -1]]),
  ],
  tools: { build: 0, block: 0, blast: 1, dig: 0 },
  releaseTicks: [1, 150, 195, 240, 285, 330, 375, 420],
  goal: 7,
  seconds: 26,
  seed: 306,
};

export const DEEP_PASS = {
  id: 'al-otro-lado',
  world: 'cave',
  title: 'Al otro lado',
  lesson: 'Construir + Explosión',
  hint: 'Primero construye un puente en el borde del barranco. Luego espera a que el líder llegue a la roca agrietada y aplica Explosión.',
  boardLabel: 'Un barranco separa la entrada de una plataforma elevada. Más allá, una roca agrietada bloquea el paso a la salida.',
  entrance: RAVINE.entrance,
  exit: { x: 287, y: 112 },
  crossing: RAVINE.crossing,
  platforms: [
    ...PLATFORMS.filter(segment => segment.end <= GAP[0]),
    ...profile(GAP[1], 220, EXIT.y, [[164, 173, 1], [180, 191, -1], [203, 210, 1]]),
    ...crackedRock(220, EXIT.y),
    ...profile(230, 320, 112, [[240, 247, -1], [261, 267, 1], [300, 311, -1]]),
  ],
  tools: { build: 1, block: 0, blast: 1, dig: 0 },
  releaseTicks: [1, 200, 245, 290, 335, 380, 425, 470],
  goal: 6,
  seconds: 34,
  seed: 417,
};
