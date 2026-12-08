import { expect, it } from 'vitest';
import { paintExitPortal, sampleLevelTerrain, paintPortals } from '../game/cave.js';
import { WORLD_LEVELS } from '../game/levels.js';
import { ISLAND_PORTAL, paintWorldIsland } from './islandArt.js';

it.each(WORLD_LEVELS)('uses the exact level ground and exit renderer for $id', ({id, levels: [level]}) => {
  const paint = (draw, ...args) => {
    const ops = [];
    draw((...op) => ops.push(op), ...args);
    return ops;
  };
  const exit = {...level.exit, ...ISLAND_PORTAL};
  for (const closed of [false, true]) {
    const portal = paint(paintExitPortal, 21, exit, {world: id, exitClosed: closed});
    const board = paint(paintPortals, 21, level.entrance, exit, {world: id, exitClosed: closed});
    const island = paint(paintWorldIsland, id, closed, 21);
    expect(island.slice(-portal.length)).toEqual(portal);
    expect(board.slice(-portal.length)).toEqual(portal);
    const ground = island.slice(0, -portal.length);
    const {x,y} = ISLAND_PORTAL;
    const source = sampleLevelTerrain(level);
    expect(ground.find(op => op[1] === x && op[2] === y + 3)?.[0])
      .toBe(source(level.exit.x, level.exit.y + 3));
    expect(ground.some(op => op[2] === 0)).toBe(false);
  }
  expect(paint(paintExitPortal, 21, exit, { world:id, exitClosed:true }))
    .not.toEqual(paint(paintExitPortal, 21, exit, { world:id }));
});
