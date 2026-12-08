# Molelings

Use Node.js 26 LTS and npm (`nvm use` if you use nvm). Node.js 24 LTS is also supported.

```sh
npm ci
npm start       # http://localhost:3000
npm test        # runs the simulation, rendering and control tests
npm run build   # writes the production site to build/
npm run preview # serves the production build locally
```

The app uses React 19, Vite for development and production builds, and Vitest with jsdom for tests.

## Mobile prototype

The cave-styled start button and speaker sit on the game board. During play, Nuke arms the active crew with staggered countdowns, then carves ellipse-shaped holes in the terrain using the same mask for graphics and support checks. Each explosion is four topillo widths by two topillo heights and produces an original pixel burst. Nearby explorers are not directly hurt by someone else's explosion, though they can fall if their footing disappears.

The first underground lesson, Turn Around, teaches blocking: turn the line back toward the exit before the drop. The second, The Ravine, teaches building. Both use original procedural pixel art. Choose a skill and press Apply to leader. The game highlights the eligible walker furthest toward the exit, so the challenge is timing rather than tapping a moving sprite. The first brick appears immediately and the staircase rises in the direction the leader faces. Rising stair steps let the crew reach the upper exit. Builders place bricks more slowly than walkers move, so a walker reaching an unfinished edge falls. Pause to assign a skill without time pressure. Save at least six of eight. Reaching six does not stop the level: the remaining lemmings keep moving until everyone is accounted for or time runs out.

- `src/game/engine.js` schedules each simulation tick. `world.js` owns round and terrain queries; `movement.js` owns walking, falling and landing.
- `src/game/skills/` holds one rule module per ability. The registry checks stock and eligibility once and dispatches role, tick, wall-contact and landing hooks. `catalog.js` defines effort factors and gameplay rules independently of the UI language.
- `src/game/levels/` holds the cave lessons by family; `portrait.js` provides the alternate phone layouts. A level supplies terrain, objectives and charges, not copies of the game rules.
- `src/game/terrain.js` shares platform and 1:2 stair geometry between the simulation and the canvas. One-pixel horizontal plates overlap, with one pixel of rise and two of horizontal run per plate. Support is sampled in a single pixel column directly below the lemming. Walkers climb a one-pixel rise, turn at walls two pixels or higher, and fall vertically on descents greater than one pixel. Landing after a drop greater than 32 logical pixels is fatal.
- `src/game/cave.js` rasterizes and caches the reusable cave palette, terrain textures, illustrative background and portal artwork. The cool background is a separate, immutable raster. Blasts, shafts and tunnels expose only the corresponding background pixels; neither terrain physics nor the painted backdrop is altered by compositing. Rock interiors use larger texels without changing the exact floor contour.
- `src/game/sprites.js` defines 13×15 pixel animation sheets with a shared center-foot anchor; building frames follow the actual slab placement cycle.
- `src/game/paint.js` draws a 320×156 desktop world or a 216×192 portrait layout. Each logical pixel is drawn as 2×2 backing pixels.
- `src/game/effort.js` defines one base speed and configurable task multipliers. Walking is ×1 and building is ×0.8; movement, brick placement and the HUD share that configuration. Falling uses independent vertical physics.
- `src/ControlPanel.jsx` and `src/game/panelArt.js` separate accessible controls from the pixel art rendered on the second canvas.
- `src/game/audio.js` plays an original 16-bit-style cave score (see `src/game/music/`) plus entrance, rescue, fall and loss cues. The lead and harmony stay on one clock while light percussion and bass fade in for gameplay. Web Audio starts on first interaction and can be muted. The hatch moves on Play and releases the first mole one second later. “Let’s go!” starts 150 ms before release. Timed blasts get an “Oh no!” just before the pop, and each rescue gets a synthesized boing. The two original, synthetic Amiga-style speech cues can be rebuilt with `bash scripts/export-mole-voices.sh`.
- `src/game/useGame.js` coordinates input and React state. `frame.js` advances the simulation between renders; `roundView.js` produces the HUD snapshot.

To add a skill, give it a catalog entry and register its rule in `skills/index.js`. Implement `canApply` and `apply`, and opt into hooks only as needed: `prepareAgent` starts queued work, `advance` moves an active role, `beforeCrew` runs once before movement, and the fall hooks can change fall speed or intercept a landing. Set its charges in the levels that offer it. Add a pictogram in `skillArt.js` and any in-game visuals in `skills/appearance.js`. Test the mechanic without React and then test at least one route that uses it.

The cave explorers use bespoke pixel art with amber hard hats, turquoise headlamps and plum overalls. Their walking, building, blocking, digging, tunnelling and falling use original frames; no extracted reference art is bundled.

The exported [cave explorer sheet](public/sprites/cave-explorers.png) has one row per action, in order: walking, building, blocking, digging, tunnelling, falling, impact, climbing. Each row has right-facing frames followed by left-facing frames. Regenerate it with `python3 scripts/export-cave-explorers.py`.

## Language

Molelings uses the same title in both languages. The standalone game has an Español / English selector that changes the text without restarting the current level. A URL with `?lang=en` or `?lang=es` selects the language explicitly. Otherwise Molelings uses the first supported browser language and falls back to Spanish.

Keep level and skill IDs stable and add visible text in both languages in `src/i18n/`. A level layout can override its hint or accessible board description with a `copyKey`.

## Embed in a lobby

Use the game’s deployed URL with `?embed=1`. Pass `&lang=en` or `&lang=es` to match the lobby. It removes the prototype header and outer frame, fits the board to the iframe viewport, and retains the level selector, game controls, hints and scores. The ordinary URL is unchanged. Mobile portrait uses the narrower maps; landscape and desktop use the wider maps.

```html
<iframe
  src="https://games.example/react-lemmings/?embed=1&amp;lang=en"
  title="Molelings"
  style="display:block; width:100%; height:min(80dvh, 40rem); border:0"
></iframe>
```

The example URL is a placeholder for your deployment. Give the iframe a real height; about 520–640 CSS pixels works well in portrait and around 380 or more in landscape. Very short frames can scroll so controls are never clipped. Audio starts after the player interacts with the game. The iframe can be hosted on the lobby's origin, or the game host must allow the lobby's origin in its `Content-Security-Policy: frame-ancestors` setting and must not send a conflicting `X-Frame-Options` header. The app does not change hosting headers, expose messaging to the parent, or require access to the parent document.

After the cover loads, the Play button opens the world map and starts its music
from a real click inside the game. The map and levels share one audio context,
and the saved mute preference still applies. The lobby's iframe does not need
audible autoplay for this flow.

### Player frame and preview tools

The cover, world map and level share one centered frame. The player's build
contains no level selector. For an internal QA preview only, build with
`VITE_MOLELINGS_TEST_TOOLS=1 npm run build` to enable the collapsible side panel.
Its level jumps and world transitions never update campaign progress.

### Optional private sound pack

For a private build, keep the cleared sample at `.private-sfx/hatch-door.wav` (ignored by Git). Build with `VITE_MOLELINGS_DOOR_EFFECT=1 npm run build` and copy the sample to `build/audio/hatch-door.wav` for that deployment only. It starts as the hatch moves; the greeting follows shortly before the first mole drops. A normal build contains no private audio: its hatch, rescue, stair and impact effects are synthesized from scratch in `src/game/gameEffects.js`.

To enable all four private effects, build with `VITE_MOLELINGS_PRIVATE_SFX=1 npm run build` and copy the approved files to the otherwise empty `build/audio/`: `hatch-door.wav`, `yippee.wav` (rescue), `ting.wav` (the last three slabs), and `splat.wav` (a fatal landing). Keep these samples out of version control and public builds. Missing files leave the normal sounds in place.

### Flooded / Inundadas

The third world has eight original layouts for desktop and portrait play.
Moles can wade to half their height, walking normally at depths of three
logical pixels or less and slowing progressively in deeper water. Swim is a
persistent skill that activates in deep water and ends when the mole reaches
a low bank. Dark basalt is climbable but cannot be broken. Rising water is
tied to simulation time, so it stops while paused. The finale has a dry
bridge route and a timed lower route.

The world map uses [Pixelify Sans](https://github.com/google/fonts/tree/main/ofl/pixelifysans).
Its SIL Open Font License is included at `public/licenses/PixelifySans-OFL.txt`.

The world map supplements Pixelify Sans with **Molelings Open Glyphs**, an SIL OFL derivative limited to C, E and e with wider openings. The original license is in `public/licenses/PixelifySans-OFL.txt`.
