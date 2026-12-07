# Aurelia Reach — A Stellar Cartography Voyage

Pilot the survey ship **Aurelia** and chart the six uncharted worlds of the
Veyl Reach. Fly with inertia, scan planets up close, gather Aether Crystals,
mind your fuel and hull — and bring the map home.

## How to play

Serve the game (no build step) and open it in a desktop browser:

```
node serve.ts
# open http://localhost:8080
```

| Key | Action |
| --- | ------ |
| WASD / arrows | Thrust the ship |
| E (hold) | Scan a planet when close |
| Click a planet | Set it as your navigation target |
| P | Pause |
| M | Mute |
| R | Restart the survey |

**Goal:** chart all 6 worlds and gather 30 Aether Crystals. Refuel and
repair at Port Aurelia (the station circling Solmarr) or from floating fuel
canisters. Asteroids damage the hull — at 0 hull the survey is lost.

## Screenshots

The four screenshots under `screenshots/` are real renders of this game's
own code, staged deterministically with `?shot=start|play|scan|end`
(see `shots.json` and `game/src/shots.js`).

## Hand-in

`main.ts` (Node 22) copies `game/` and `screenshots/` to the output
directory and writes `dossier.json` with the kit's `buildDossier`:

```
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

Original idea, art, names and synthesised sounds — no assets from any
commercial game. Canvas 2D only, no libraries, no network requests.
