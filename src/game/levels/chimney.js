import { profile } from '../terrain.js';
import { suspended } from './formations.js';

const looseShelf = (segments, bottom, salt) =>
  suspended(segments, bottom, salt).map(segment => ({ ...segment, fractured: true }));

export const CHIMNEY = {
  id: 'la-chimenea',
  world: 'cave',
  title: 'La chimenea',
  lesson: 'Escalar + Excavar',
  hint: 'Equipa Escalar a cada topo. Ya arriba, usa Excavar en la repisa agrietada para bajar por el pozo a la galería. El borde derecho queda demasiado alto.',
  boardLabel: 'Un muro lleva a una repisa. Debajo hay una galería intermedia por la que se puede bajar hasta la salida.',
  entrance: { x: 69, y: 112, dir: 1 },
  exit: { x: 277, y: 115 },
  platforms: [
    ...profile(0, 115, 112, [[20, 29, 1], [51, 60, -1], [76, 84, 1], [99, 109, -1]]),
    ...profile(115, 119, 96, []),
    ...profile(119, 124, 76, []),
    ...profile(124, 160, 58, [[132, 141, -1], [150, 155, 1]]),
    ...looseShelf(profile(160, 198, 58, [[169, 178, 1], [189, 195, -1]]), 70, 23),
    ...suspended(profile(198, 235, 58, [[216, 223, 1]]), 70, 23),
    ...profile(160, 207, 87, [[166, 172, 1], [185, 192, -1], [198, 203, 1]]),
    ...profile(207, 320, 115, [[220, 226, 1], [248, 255, -1], [289, 300, 1], [308, 315, -1]]),
  ],
  tools: { climb: 5, dig: 1 },
  initialSkill: 'climb',
  releaseTicks: [1, 155, 309, 463, 617],
  goal: 4,
  seconds: 40,
  seed: 903,
};

export const CHIMNEY_PORTRAIT = {
  ...CHIMNEY,
  width: 216,
  height: 192,
  entrance: { x: 40, y: 139, dir: 1 },
  exit: { x: 183, y: 146 },
  platforms: [
    ...profile(0, 77, 139, [[16, 23, 1], [47, 53, -1], [65, 72, 1]]),
    ...profile(77, 81, 118, []),
    ...profile(81, 86, 93, []),
    ...profile(86, 104, 71, [[94, 100, -1]]),
    ...looseShelf(profile(104, 140, 71, [[112, 119, -1], [129, 137, 1]]), 84, 34),
    ...suspended(profile(140, 166, 71, [[150, 156, -1]]), 84, 34),
    ...profile(104, 146, 100, [[112, 120, 1], [130, 139, -1], [141, 144, 1]]),
    ...profile(146, 172, 123, [[153, 159, -1], [164, 169, 1]]),
    ...profile(172, 216, 146, [[174, 178, 1], [196, 206, -1]]),
  ],
  seed: 910,
};
