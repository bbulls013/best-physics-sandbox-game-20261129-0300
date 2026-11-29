# Tumbleworks — Physics Sandbox

[![Competition](https://make.fun/badge/best-physics-sandbox-game-20261129-0300.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Rank](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bbulls013/best-physics-sandbox-game-20261129-0300/rank.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)
[![Reward](https://make.fun/badge/best-physics-sandbox-game-20261129-0300/bbulls013/best-physics-sandbox-game-20261129-0300/reward.svg)](https://make.fun/c/best-physics-sandbox-game-20261129-0300)

A complete, original 2D physics sandbox game that plays offline in a desktop
browser from static files. Build towers, catapults, rope bridges and motor
vehicles from twelve parts, tie them together with rope, spring and weld
joints, then watch them roll, fly, explode and collapse.

## Play

Serve the game folder with any static server, or run the bundled one:

```
node serve.ts
```

Then open http://localhost:8080 in desktop Chrome. No network request is made;
every script and style is a file under `game/`.

## How to play

- **Build parts** (left toolbar, keys 1–0, G, V): crates, planks, steel beams,
  stone blocks, balls, wheels, motor wheels, boom barrels, balloons, the
  golden orb, glass panes and ramps. Q/E or the mouse wheel rotates the part,
  grid snap keeps placement precise.
- **Tools** (top bar): place, grab-and-throw, rope joint, spring joint, weld
  joint, erase. Joints take two clicks, one on each part.
- **Scenes**: Castle Tower (topple it with the wrecking ball), Spring
  Catapult, Rope Bridge, Vehicle Course (drive with A/D), Orb Delivery
  (carry the golden orb into the goal zone), Empty Yard.
- **Simulation**: pause (Space), slow-motion (Z), force arrows (F), gravity
  levels, clear. The meters track parts in play, moving parts, tower height
  and topple score.

## Structure

- `game/src/physics-bodies.js` — rigid bodies and the integrator
- `game/src/physics-collision.js` — circle/box collision and impulse solving
- `game/src/physics-joints.js` — rope, spring, weld and axle joints
- `game/src/world.js` — the fixed-step world, explosions, challenge meters
- `game/src/presets.js` — the six loadable scenes
- `game/src/tools.js`, `game/src/input.js` — toolbar state and controls
- `game/src/render.js`, `game/src/hud.js` — textured rendering and the HUD
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=cover` etc.)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output and writes `dossier.json` with the vendored make.fun library

Screenshots under `screenshots/` are renders of the game's own scenes
(`?shot=cover|build|challenge|chaos&seed=1`); on this machine, which has no
browser binary, they were produced by `shots-render.py`, a local script that
mirrors the game's canvas composition, palette and HUD.

## License

MIT — see `LICENSE`.
