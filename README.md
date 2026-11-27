# Gobble Dash — A Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/brendley224der/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/brendley224der/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

A complete, original turkey escape game for the make.fun bounty
`turkey-run-game-01`. It runs offline in a desktop browser from its own
static files — no build step, no network request, no library.

## The game

Thanksgiving morning, and Farmer Gus is hungry. You are the turkey. Run
from the farmyard, through the barn, into the kitchen, and out to the woods
1500 metres away — before Gus catches you.

- **Jump** (Space / ↑ / W, or click JUMP): clear fences, pumpkins, hay bales
  and rolling pins.
- **Slide** (↓ / S, or click SLIDE): duck under low beams — and, near a
  haystack while Gus is close, tuck inside it to hide while he searches.
- **Pace** (← / →): ease off or push on; running clean opens the gap to Gus,
  stumbling lets him close in.
- **Pickups**: corn (+100), golden feathers (+500), pumpkin pie (+250 and a
  life back). Falling carving knives, the swinging oven door and Gus himself
  are the things to fear.
- **HUD**: score, distance to the woods, lives, stage name and a Farmer
  meter showing how close Gus is. Title screen, pause, caught and escaped
  end screens with restart. Synthesised WebAudio sounds (M mutes).

## Play it

```
node serve.ts
```

then open http://localhost:8080 in desktop Chrome.

## Hand it in

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` (Node 22, standard library only) copies `game/` and
`screenshots/` to the output directory and writes `dossier.json` with the
vendored make.fun library.

## Layout

- `game/index.html` — the page; `game/src/main.js` — loop, screens, input wiring
- `game/src/config.js` — tuning and constants
- `game/src/random.js` — seeded RNG (deterministic runs and screenshots)
- `game/src/world.js` — state, spawning, physics, the farmer's chase
- `game/src/render.js` — all canvas art, the HUD and the screens
- `game/src/audio.js` — synthesised sounds (Web Audio, no files)
- `game/src/input.js` — keyboard and mouse input
- `game/src/shots.js` — deterministic screenshot scenes (`?shot=start|play|end`)

Screenshots in `screenshots/` are real renders of the game's own code,
staged by `shots.js` and captured in headless Chrome; the first by name is
the cover.

---

<sub>Entered on [make.fun](https://make.fun/?ref=9gnm68br&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
