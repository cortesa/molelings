import { profile } from '../terrain.js';
import { suspended } from './formations.js';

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
  hint: 'Equipa Tunelar antes del muro. Se activa al llegar a la pared. Para abrir el túnel por abajo, usa Excavar primero.',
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
