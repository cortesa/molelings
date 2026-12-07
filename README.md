# React Lemmings

Use Node.js 26 LTS and npm (`nvm use` if you use nvm). Node.js 24 LTS is also supported.

```sh
npm ci
npm start       # http://localhost:3000
npm test        # runs the render smoke test
npm run build   # writes the production site to build/
npm run preview # serves the production build locally
```

The app uses React 19, Vite for development and production builds, and Vitest with jsdom for tests.

## Mobile prototype

The first level, El barranco, uses original procedural pixel art. Choose a skill and tap near a lemming, or use the button to assign it to the first eligible walker. The first brick appears immediately at the selected lemming and the staircase rises in its current direction. The green ledge marker shows where to start for the first level. Rising stair steps let the crew reach the upper exit. Builders place bricks more slowly than walkers move, so a walker reaching an unfinished edge falls. Pause to assign a skill without time pressure. Save at least six of eight. Reaching six does not stop the level: the remaining lemmings keep moving until everyone is accounted for or time runs out.

- `src/game/engine.js` owns the deterministic simulation and skill rules.
- `src/game/terrain.js` shares platform and 45° stair geometry between the simulation and the canvas. One-pixel horizontal plates overlap, with one pixel of rise and run per plate. Support is sampled in a single pixel column directly below the lemming. Walkers climb a one-pixel rise, turn at walls two pixels or higher, and fall vertically on descents greater than one pixel.
- `src/game/cave.js` rasterizes and caches the reusable cave palette, terrain textures and portal artwork.
- `src/game/sprites.js` defines 13×15 pixel animation sheets with a shared center-foot anchor; building frames follow the actual slab placement cycle.
- `src/game/paint.js` draws the scene and sprites on a low-resolution canvas.
- `src/game/effort.js` defines one base speed and configurable task multipliers. Walking is ×1 and building is ×0.8; movement, brick placement and the HUD share that configuration. Falling uses independent vertical physics.
- `src/game/pointer.js` handles tap tolerance and locks the target on touch-down.
- `src/game/useGame.js` coordinates timing, input and React state.

### Optional private Amiga art test

The repository and normal build contain only the original prototype artwork. For a local or owner-only test, supply your own authorized copy of the Amiga sheet, run `python scripts/prepare-amiga-sprites.py /path/to/lemming.png` (requires Pillow), then build with `VITE_ENABLE_AMIGA_SPRITES=1 npm run build`. The text-free atlas has one row per action (walk, build, block, fall), right-facing frames before left-facing frames; blockers share the front-facing row. The converted atlas lives in the ignored `.private-sprites/` directory. Do not copy it to a public build or repository. If the atlas is missing, the prototype artwork is used.
