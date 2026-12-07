import { EXIT, GAP, GROUND_Y, PLATFORMS, profile } from './terrain.js';

const TURN_Y = 106;
const DROP_X = 229;

export const TURN = {
  id: 'media-vuelta',
  world: 'cave',
  title: 'Media vuelta',
  lesson: 'Bloquear',
  hint: 'La salida está detrás. Aplica Bloquear al líder antes del precipicio para que los demás den media vuelta.',
  boardLabel: 'Cueva: la entrada está en el centro y la salida a su izquierda. Hay un precipicio a la derecha.',
  entrance: { x: 118, y: TURN_Y, dir: 1 },
  exit: { x: 46, y: TURN_Y },
  platforms: [
    ...profile(0, DROP_X, TURN_Y, [
      [15, 23, 1], [29, 34, -1], [58, 65, 1], [71, 79, -1], [87, 94, 1],
      [103, 111, -1], [126, 136, 1], [144, 152, -1], [159, 173, 1],
      [180, 190, -1], [199, 205, 1], [212, 218, -1],
    ]),
    ...profile(DROP_X, 320, 147, [[239, 248, 1], [255, 264, -1], [277, 287, 1], [299, 309, -1]]),
  ],
  tools: { build: 0, block: 1, blast: 0, dig: 0 },
  releaseTicks: [1, 31, 61, 91, 121, 151, 181, 211],
  goal: 7,
  seconds: 13,
  seed: 94,
};

export const RAVINE = {
  id: 'barranco',
  world: 'cave',
  title: 'El barranco',
  lesson: 'Construir',
  hint: 'Aplica Construir cuando el líder esté cerca del borde y mirando hacia el barranco.',
  boardLabel: 'Cueva: entrada abajo a la izquierda y salida en la plataforma elevada a la derecha.',
  entrance: { x: 27, y: GROUND_Y, dir: 1 },
  exit: EXIT,
  platforms: PLATFORMS,
  crossing: { gap: GAP, rise: GROUND_Y - EXIT.y },
  tools: { build: 1, block: 0, blast: 0, dig: 0 },
  releaseTicks: [1, 15, 99, 164, 229, 294, 359, 424],
  goal: 6,
  seconds: 45,
  seed: 752,
};


// A narrow shelf of fractured rock plugs a downhill passage. Opening it does
// not require climbing out of both sides of the blast crater.
const crackedRock = (x, y) => [
  { start: x, end: x + 3, y: y - 5 },
  { start: x + 3, end: x + 8, y: y - 6 },
  { start: x + 8, end: x + 10, y: y - 4 },
].map(segment => ({ ...segment, fractured: true }));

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

// Chipped overhangs share their underside data with the excavation engine.
export function suspended(segments, bottom, salt) {
  return segments.flatMap(segment => {
    const runs = [];
    for (let x = segment.start; x < segment.end; x++) {
      const col = x - x % 2;
      const y = bottom + Math.round(1.7 * Math.sin((col + salt) / 7) + 1.2 * Math.sin((col + salt * 2) / 3));
      const prev = runs.at(-1);
      if (prev?.bottom === y) prev.end++;
      else runs.push({ start: x, end: x + 1, y: segment.y, bottom: y });
    }
    return runs;
  });
}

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

export const SOFT_LANDING = {
  id: 'vuelo-de-lona',
  world: 'cave',
  title: 'Vuelo de lona',
  lesson: 'Paraguas',
  hint: 'Equipa un Paraguas a cada topo antes de que aterrice. Se abre solo en las caídas largas y se vuelve a plegar al llegar al suelo.',
  boardLabel: 'Un balcón alto da a una caída muy profunda. La salida está abajo a la derecha.',
  entrance: { x: 65, y: 76, dir: 1 },
  exit: { x: 264, y: 137 },
  platforms: [
    ...profile(0, 153, 76, [[17, 26, 1], [41, 46, -1], [72, 81, -1], [88, 98, 1], [107, 116, -1], [130, 138, 1]]),
    ...profile(153, 320, 137, [[168, 177, -1], [191, 199, 1], [215, 224, -1], [238, 247, 1], [277, 287, -1]]),
  ],
  tools: { build: 0, block: 0, blast: 0, dig: 0, umbrella: 5 },
  releaseTicks: [1, 50, 99, 148, 197],
  goal: 4,
  seconds: 26,
  seed: 777,
};

export const THROUGH_ROCK = {
  id: 'muro-de-piedra',
  world: 'cave',
  title: 'El muro de piedra',
  lesson: 'Tunelar',
  hint: 'Aplica Tunelar cuando el líder esté frente al muro. Puedes atravesarlo por arriba o excavar primero para abrir paso desde la galería inferior.',
  boardLabel: 'Hay una repisa y una galería inferior. Ambas dan a un muro, con la salida al otro lado.',
  entrance: { x: 65, y: 106, dir: 1 },
  exit: { x: 266, y: 136 },
  platforms: [
    ...suspended(profile(39, 140, 106, [[43, 52, 1], [70, 77, -1], [96, 103, 1], [116, 124, -1]]), 120, 47),
    ...profile(0, 140, 135, [[15, 23, 1], [44, 50, -1], [67, 74, 1], [106, 113, -1]]),
    ...profile(140, 175, 72, [[146, 152, -1], [160, 168, 1]]),
    ...profile(175, 208, 108, [[178, 186, 1], [196, 203, -1]]),
    ...profile(208, 320, 136, [[214, 223, -1], [234, 241, 1], [249, 255, -1], [278, 287, 1], [296, 305, -1]]),
  ],
  tools: { build: 0, block: 0, blast: 0, dig: 1, umbrella: 0, tunnel: 1 },
  initialSkill: 'tunnel',
  releaseTicks: [1, 69, 137, 205, 273, 341],
  goal: 5,
  seconds: 32,
  seed: 877,
};

export const LEVELS = [TURN, RAVINE, FISSURE, DEEP_PASS, SHAFT, SOFT_LANDING, THROUGH_ROCK];

export function chooseLayout(level, random = Math.random) {
  if (level.id !== SHAFT.id) return level;
  const variants = [SHAFT_TURN, SHAFT_BRIDGE];
  return variants[Math.floor(random() * variants.length)];
}

export function defaultSkill(level) {
  return level.initialSkill ?? ['build', 'block', 'blast', 'dig', 'umbrella', 'tunnel'].find(skill => level.tools[skill] > 0);
}
