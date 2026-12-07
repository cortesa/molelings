import { profile } from '../terrain.js';
import { suspended } from './formations.js';

export const SHAFT = {
  id: 'bajo-la-roca',
  world: 'cave',
  title: 'Bajo la roca',
  lesson: 'Excavar',
  hint: 'Aplica Excavar sobre la repisa, encima de la plataforma inferior. El topo abrirá un pozo para que todos bajen hacia la salida.',
  boardLabel: 'La entrada está arriba. Bajo una repisa suspendida hay un suelo elevado y una salida a la derecha.',
  entrance: { x: 85, y: 70, dir: 1 },
  exit: { x: 186, y: 99, compact: true },
  platforms: [
    ...suspended(profile(43, 67, 66, [[47, 57, 1]]), 83, 16),
    ...suspended(profile(67, 232, 70, [[72, 81, -1], [108, 116, 1], [131, 141, -1],
      [157, 167, 1], [186, 200, -1], [210, 221, 1]]), 82, 16),
    ...profile(0, 52, 136, [[15, 23, -1], [35, 44, 1]]),
    ...profile(52, 195, 99, [[62, 72, 1], [90, 101, -1], [115, 124, 1], [143, 151, -1], [192, 194, 1]]),
    ...profile(195, 320, 136, [[205, 217, 1], [239, 251, -1], [267, 276, 1], [292, 306, -1]]),
  ],
  tools: { build: 0, block: 0, blast: 0, dig: 1 },
  releaseTicks: [1, 44, 87, 130, 173, 216, 259, 302],
  goal: 7,
  seconds: 27,
  seed: 561,
};

const shaftCommon = {
  ...SHAFT,
  initialSkill: 'dig',
  releaseTicks: [1, 66, 131, 196, 261, 326, 391, 456],
};

export const SHAFT_TURN = {
  ...shaftCommon,
  lesson: 'Excavar + Bloquear',
  hint: 'Excava cerca de la entrada. Cuando el líder esté abajo y vaya a la derecha, bloquéalo antes del borde: la salida está a la izquierda.',
  boardLabel: 'Repisa alta sobre un pasillo inferior. La salida está a la izquierda del pasillo, con un precipicio a la derecha.',
  exit: { x: 69, y: 100, compact: true },
  tools: { build: 0, block: 1, blast: 0, dig: 1 },
  seconds: 21,
  seed: 563,
};

const SECOND_GAP = [146, 170];

export const SHAFT_BRIDGE = {
  ...shaftCommon,
  lesson: 'Excavar + Construir',
  hint: 'Excava cerca de la entrada. Cuando el líder esté abajo, construye en el borde del barranco que lo separa de la salida.',
  boardLabel: 'Repisa alta sobre la orilla izquierda de un barranco. La salida está al otro lado, a la derecha.',
  exit: { x: 246, y: 86 },
  platforms: [
    ...suspended(profile(43, 67, 66, [[47, 57, 1]]), 82, 38),
    ...suspended(profile(67, 154, 70, [[72, 81, -1], [108, 116, 1], [131, 139, -1]]), 82, 38),
    ...profile(0, 52, 136, [[15, 23, -1], [35, 44, 1]]),
    ...profile(52, SECOND_GAP[0], 99, [[62, 72, 1], [90, 101, -1], [115, 124, 1], [132, 135, -1]]),
    ...profile(SECOND_GAP[1], 320, 86, [[180, 191, 1], [202, 215, -1],
      [228, 239, 1], [262, 275, -1], [300, 312, 1]]),
  ],
  crossing: { gap: SECOND_GAP, rise: 13, groundY: 99 },
  tools: { build: 1, block: 0, blast: 0, dig: 1 },
  goal: 6,
  seconds: 30,
  seed: 570,
};
