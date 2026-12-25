# Salt & Signal

An original open-world island adventure that runs offline in a desktop browser
from static files — no build step, no network requests, no libraries.

[![make.fun competition](https://make.fun/badge/best-open-world-game-20261224-0000.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![rank](https://make.fun/badge/best-open-world-game-20261224-0000/syu497063-oss/salt-and-signal/rank.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)
[![reward](https://make.fun/badge/best-open-world-game-20261224-0000/syu497063-oss/salt-and-signal/reward.svg)](https://make.fun/bounty/best-open-world-game-20261224-0000)

Entry for the make.fun competition
[Make the best open world game](https://make.fun/bounty/best-open-world-game-20261224-0000).

## The game

A storm knocked the island of Brinewick's three signal towers dark. You are
Wren, the signal runner: talk to Mara the Keeper in Brinewick Market, gather
5 signal cells scattered across the island, then ride your scooter the length
of Brinewick — past Gullspire Lighthouse, Whisperpine Forest, Mirror Lake,
Hollow Farm and Saltpan Harbor — to relight the West, North and East towers.

- **Open world**: one continuous island (3400×2500) with roads, a town,
  a harbor, farms, ruins, a lake and a pine forest; cross it on foot or by scooter.
- **Navigation**: gold route guide in the world, compass, live minimap and a
  full island map (M) naming every landmark and tower.
- **Systems**: quest chain, collectible signal cells and 20 golden shells,
  gossiping islanders, day cycle, synthesized sound, score and timer.
- **Atmosphere**: golden-hour light and vignette, drifting cloud shadows,
  gulls, fireflies at dusk, lighthouse beams, lit signal-tower pillars,
  chimney smoke, market string lights and a scooter headlamp cone —
  all drawn in code, no image assets.
- **Controls**: WASD / arrows / hold mouse to move · SHIFT run & boost ·
  E talk, ride, repair · M island map.

## Run it

Open `game/index.html` in desktop Chrome, or serve the folder:

```sh
node serve.ts        # http://localhost:8080
```

Hand-in (copies `game/` and `screenshots/` to the output dir and writes
`dossier.json` with the vendored make.fun library):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/index.html` — page shell; loads the ES modules under `game/src/`
- `game/src/world-data.js` — island geography: landmarks, roads, people, pickups
- `game/src/quests.js` — the tower-relighting quest state machine
- `game/src/render-world.js` — terrain, structures, characters, route guide
- `game/src/render-hud.js` — quest panel, minimap, compass, full map, title
- `game/src/input.js`, `game/src/audio.js` — keyboard/mouse, synthesized sound
- `game/src/main.js` — game loop, movement, riding, interactions, particles
- `main.ts`, `vendor/makefun-game.ts` — make.fun hand-in program and kit library
- `screenshots/` — real renders of the game (cover first)

MIT licensed; see `LICENSE`.
