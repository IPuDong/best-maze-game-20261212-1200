# Lanterndeep — The Keeper's Maze

![make.fun](https://make.fun/badge/best-maze-game-20261212-1200.svg)
![rank](https://make.fun/badge/best-maze-game-20261212-1200/IPuDong/best-maze-game-20261212-1200/rank.svg)
![reward](https://make.fun/badge/best-maze-game-20261212-1200/IPuDong/best-maze-game-20261212-1200/reward.svg)

Entry for the make.fun bounty: [best-maze-game-20261212-1200](https://make.fun/bounty/best-maze-game-20261212-1200)

You are the keeper of a lantern that is the only light in five depths of fog
and stone. Each depth is a freshly generated maze: find the brass key, then
reach the EXIT gate before your lamp oil runs dry — and do not let the
wardens catch your light.

## How to play

Open `game/index.html` in any desktop or mobile browser. No build, no
network, no assets — everything is drawn and synthesized in code.

- **Move** with WASD / arrow keys, click (or tap) a corridor to pathfind
  there, or drag on touch screens for a virtual joystick.
- **Lamp oil** drains as you walk and your light shrinks with it. Pick up
  oil flasks to refill; an empty lamp leaves only a candle's glow, never
  total darkness.
- **The compass** at the top points to the brass key, then to the EXIT
  gate once you hold it. The minimap remembers every corridor your light
  has touched and tracks how much of the depth you have explored.
- **Wardens** patrol their territory and hunt when they sense you — a red
  "!" and flaring eyes warn you first. They are faster than a stroll but
  slower than a keeper at full pace, so break line of sight and use the
  loops. Being caught costs score and oil and sends you back to the
  entrance, key in hand; it never ends the run. Repeat catches in the
  same depth leave the wardens drowsy — dim eyes, dulled senses, longer
  naps at their nest — so a warden guarding a narrow corridor mouth can
  never lock you in a catch loop.
- **Moon doors** (Depth III and below) come in pairs: step through one and
  you emerge from its twin. Click-to-walk routes plan through them.
- **Ember stars** are worth 100 points each. **Spike traps** cost 50 and
  slow you briefly. Clearing a depth quickly earns a time bonus.

Five depths, mazes growing from 15×11 to 31×19, more wardens, more traps,
deeper dark. Reach dawn with the lantern still burning.

## Tech notes

- Single static page (`game/index.html`), canvas rendering, WebAudio
  synthesized sound (ambient drone, chimes, warden sting), seeded
  procedural mazes (recursive backtracker + braiding), BFS pathfinding
  with teleport edges for the moon doors.
- `main.ts` (Node 22, standard library only) copies `game/` and
  `screenshots/` to the output directory and writes `dossier.json` via
  the kit's `vendor/makefun-game.ts` `buildDossier`.

## License

MIT — see `LICENSE`.
