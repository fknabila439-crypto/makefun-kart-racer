# BALLAST — every crate you grab makes you faster and tippier: drop cargo to boost — 6 tracks x 4 weight classes x 8 rival crews = 192 races

[![make.fun bounty](https://make.fun/badge/best-kart-racer-game-20261222-1600.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![rank](https://make.fun/badge/best-kart-racer-game-20261222-1600/fknabila439-crypto/makefun-kart-racer/rank.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)
[![reward](https://make.fun/badge/best-kart-racer-game-20261222-1600/fknabila439-crypto/makefun-kart-racer/reward.svg)](https://make.fun/bounty/best-kart-racer-game-20261222-1600)

A kart racer built on one decision: **cargo**.

Every crate you grab stacks on your kart. Load raises your top speed and your
downhill pull, but it strangles acceleration and feeds the TIP RISK meter in
every corner — past 100% the tower goes over and half your cargo scatters.
Dropping a crate behind you converts stored weight into an instant boost and
leaves a wooden hazard on the racing line for whoever is chasing you.

## The race

- **6 tracks** — Harbor Haul, Canyon Drop, Neon Depot, Rice Terraces,
  Ashfall Pass, Glacier Freight — each with its own curves, hills, golden
  shortcut aprons (fast, and they never slow a loaded kart), crate rows,
  gyro stabilisers and boost pads.
- **4 weight classes** — Feather, Standard, Heavy Hauler, Ballast King —
  trading crate capacity against acceleration and how violently load tips you.
- **8 rival crews** who think in cargo: they dive for crate rows, shed load
  for boost when threatened, and tip their own towers in hard corners.
- 3 laps, live standings, lap timing, drift-charged mini-turbos, a results
  podium and a cargo ledger of everything you grabbed, dropped and spilled.

## Controls

- `↑ / W` accelerate · `↓ / S` brake · `← → / A D` steer
- `SHIFT` drift (charge a turbo — but drifting feeds tip risk)
- `SPACE` or click — **DROP CRATE = BOOST**
- `M` mute · `P` pause · `R` restart · `ENTER` confirm · menus are clickable

## Run it

Static files, no build step, no network, no libraries — canvas 2D and
synthesized WebAudio only.

```sh
node serve.ts        # then open http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # build dossier.json
```

Deterministic staged moments for screenshots:
`?shot=cover|grid|atlas|results&seed=7`.

## Source map

- `game/js/ballastPhysics.js` — load → top speed / acceleration / slope pull
- `game/js/tipRiskModel.js` — how close the tower is to going over
- `game/js/driftBoost.js` — drift charge, drop boosts, dropped-crate hazards
- `game/js/rivalCrewAI.js` — the eight crews' cargo economy
- `game/js/trackAtlas.js` — 6 tracks, 4 classes, 8 crews, segment builder
- `game/js/roadRenderer.js` — pseudo-3D chase view
- `game/js/kartSprites.js` — vector karts and the leaning cargo tower
- `game/js/hudPanels.js` — position/lap panel and the cargo decision panel
- `game/js/raceDirector.js` — grid to podium: laps, pickups, standings, finish
- `game/js/inputControls.js`, `game/js/soundEngine.js`, `game/js/main.js`

MIT licensed. An original game: own name, art, crews and tracks.
