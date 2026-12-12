# Lanterndeep — The Keeper's Maze

![make.fun bounty](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/IPuDong/best-maze-game-20261212-1200/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/IPuDong/best-maze-game-20261212-1200/reward.svg)

An original maze game built for the make.fun bounty
[Make the best maze game](https://make.fun/c/best-maze-game-20261212-1200).

You are the keeper of a lantern that never quite holds enough oil. Five
depths of procedural stone wait below: each hides one brass key, one locked
glowing gate, ember stars worth chasing, cracked stone that costs time,
oil flasks that keep the light wide, and — from the second depth on —
wardens who hunt by scent and steal your time and oil. Moon gates fold
the deeper mazes in two, and a compass, if you find it, remembers where the
key and the gate lie. The map at your side fills in as you explore; every
run is timed, every step counted, and every depth scored.

## Play

Open `game/index.html` through any static file server (for example
`python3 -m http.server --directory game`) in a desktop browser. No network
requests, no build step, no dependencies — sound is synthesised live.

- **Move:** WASD or arrow keys, click ground your lantern has shown, swipe,
  or use the on-screen pad
- **Sprint:** hold Shift (faster feet, thirstier flame)
- **Pause:** P or Esc · **Restart depth:** R · **Mute:** M · **Notes:** H
- Add `?seed=12345` to the address to walk a particular maze again

## The five depths

1. **Mosslight Entry** — learn the lantern
2. **Ember Halls** — the first warden
3. **Frostbound Deep** — moon gates and cracked ice
4. **The Violet Warren** — thin oil, two wardens
5. **Heart of Lanterndeep** — three wardens guard the last gate

## Layout

- `game/` — the playable game (`index.html` plus `src/` modules, one job each:
  maze carving, rules, rendering, screens, input, audio, screenshot staging)
- `main.ts` — hands the game in: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json` via `vendor/makefun-game.ts`
- `screenshots/` — real renders of the game in a browser

MIT licensed; see `LICENSE`.
