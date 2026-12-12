// Screenshot staging: ?shot=cover|ember|victory|title&seed=N places the
// keeper mid-run in a real, seeded maze — explored map, counts and all —
// so the maker can photograph the game exactly as it plays.

import { findPath, distanceField, cellIndex } from "./maze.js";

// Walk the keeper along the true route, revealing the map and gathering
// whatever lies on it, until `fraction` of the journey is done.
function walkTheRoute(game, fraction) {
  const toKey = findPath(game.maze, game.start, game.keyCell);
  const toExit = findPath(game.maze, game.keyCell, game.exit);
  const route = [...toKey, ...toExit];
  const stopAt = Math.max(1, Math.floor(route.length * fraction));
  for (let i = 0; i < stopAt; i++) {
    const cell = route[i];
    game.player.cx = cell.x;
    game.player.cy = cell.y;
    game.player.px = cell.x;
    game.player.py = cell.y;
    game.trail.add(cellIndex(game.maze, cell.x, cell.y));
    game.revealAround();
    game.enterCell(cell.x, cell.y);
    if (game.state !== "playing") break;
  }
  const here = route[stopAt - 1];
  const before = stopAt > 1 ? route[stopAt - 2] : game.start;
  game.player.face = here.x > before.x ? "east"
    : here.x < before.x ? "west"
    : here.y > before.y ? "south" : "north";
  game.steps = stopAt + Math.floor(stopAt * 0.35);
  return route;
}

// Reveal a generous share of the maze, the way a thorough keeper's map
// looks late in a depth, without touching walls or items.
function revealShare(game, share) {
  const dist = distanceField(game.maze, game.player.cx, game.player.cy);
  const cells = [];
  for (let y = 0; y < game.maze.rows; y++) {
    for (let x = 0; x < game.maze.cols; x++) {
      cells.push({ x, y, d: dist[cellIndex(game.maze, x, y)] });
    }
  }
  cells.sort((a, b) => a.d - b.d);
  const count = Math.floor(cells.length * share);
  for (let i = 0; i < count; i++) {
    game.explored[cellIndex(game.maze, cells[i].x, cells[i].y)] = 1;
  }
}

function settle(game, starsCollected) {
  // The staged walk leaves pickup floaters in the air; let them land
  // before the photograph, and credit the stars a thorough keeper
  // would have gathered on the way.
  game.floaters = [];
  game.particles = [];
  let need = starsCollected - game.starsGot;
  for (const star of game.stars) {
    if (need <= 0) break;
    if (!star.taken && game.isExplored(star.x, star.y)) {
      star.taken = true;
      game.starsGot += 1;
      need -= 1;
    }
  }
}

export function stageShot(game, shot, seed) {
  game.runSeed = seed;
  if (shot === "title") {
    game.levelIndex = 2;
    game.prepareLevel(2, seed + 2 * 1013);
    game.state = "title";
    walkTheRoute(game, 0.4);
    revealShare(game, 0.55);
    game.state = "title";
    return;
  }
  if (shot === "ember") {
    game.totalScore = 1840;
    game.startLevel(1);
    walkTheRoute(game, 0.62);
    revealShare(game, 0.62);
    game.elapsed = 74;
    game.oil = 58;
    game.hasCompass = true;
    if (game.compassCell) game.compassCell.taken = true;
    settle(game, 2);
    game.say("The warden has your scent. Keep moving.", 99);
    return;
  }
  if (shot === "victory") {
    game.totalScore = 6120;
    game.totalTime = 512;
    game.totalSteps = 486;
    game.totalStars = 31;
    game.totalHits = 1;
    game.startLevel(4);
    walkTheRoute(game, 1);
    revealShare(game, 0.8);
    if (game.state === "playing") {
      // The route walk may stop a cell short of the gate; step in.
      game.player.cx = game.exit.x;
      game.player.cy = game.exit.y;
      game.player.px = game.exit.x;
      game.player.py = game.exit.y;
      game.hasKey = true;
      settle(game, 8);
      game.finishLevel();
    }
    game.floaters = [];
    game.particles = [];
    game.state = "victory";
    return;
  }
  // Default cover: depth three, key in hand, gate marked, map well filled.
  game.totalScore = 3710;
  game.startLevel(2);
  walkTheRoute(game, 0.78);
  revealShare(game, 0.72);
  game.elapsed = 96;
  game.oil = 71;
  game.hasCompass = true;
  if (game.compassCell) game.compassCell.taken = true;
  settle(game, 4);
  game.say("Key in hand. The gate will open now — follow the glow.", 99);
}
