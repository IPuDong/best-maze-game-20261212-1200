// Lanterndeep boot: wire the keeper, the canvas and the clock together.
// The loop is a fixed-step accumulator so movement feels identical on
// 60 Hz and 144 Hz screens, and a slow frame never teleports anyone.

import { LanternGame } from "./game.js";
import { LanternAudio } from "./audio.js";
import { drawScene } from "./render.js";
import { drawTitle, drawPaused, drawHelp, drawLevelClear, drawVictory } from "./screens.js";
import { attachInput } from "./input.js";
import { stageShot } from "./shots.js";

const canvas = document.getElementById("game-canvas");
const ctx = canvas.getContext("2d");
const audio = new LanternAudio();
const game = new LanternGame(audio);

const params = new URLSearchParams(window.location.search);
const seedParam = Number.parseInt(params.get("seed") || "", 10);
const seed = Number.isFinite(seedParam) ? seedParam : 20261212;
if (params.has("shot")) {
  stageShot(game, params.get("shot"), seed);
} else if (params.has("seed")) {
  game.runSeed = seed;
  game.prepareLevel(0, seed);
}

const actions = {
  confirm() {
    if (game.state === "title") game.startRun(seed);
    else if (game.state === "levelclear") game.nextLevel();
    else if (game.state === "victory") game.startRun(seed);
    else if (game.state === "paused" || game.state === "help") game.state = game.returnTo;
  },
  pause() {
    if (game.state === "playing") {
      game.returnTo = "playing";
      game.state = "paused";
    } else if (game.state === "paused") {
      game.state = "playing";
    }
  },
  restart() {
    if (game.state === "playing" || game.state === "paused") game.restartLevel();
  },
  mute() {
    const muted = audio.toggleMute();
    game.say(muted ? "Sound off." : "Sound on.", 1.4);
  },
  help() {
    if (game.state === "help") {
      game.state = game.returnTo;
    } else if (game.state === "playing" || game.state === "title") {
      game.returnTo = game.state;
      game.state = "help";
    }
  },
  button(id) {
    if (id === "start") game.startRun(seed);
    else if (id === "next") game.nextLevel();
    else if (id === "again") game.startRun(seed);
    else if (id === "resume") game.state = game.returnTo === "help" ? "title" : game.returnTo;
    else if (id === "restart") game.restartLevel();
    else if (id === "title") {
      game.state = "title";
      game.prepareLevel(game.levelIndex, game.runSeed + game.levelIndex * 1013);
    } else if (id.startsWith("level-")) {
      const index = Number.parseInt(id.slice(6), 10);
      game.totalScore = 0;
      game.totalTime = 0;
      game.totalSteps = 0;
      game.totalStars = 0;
      game.totalHits = 0;
      game.runSeed = seed;
      game.startLevel(index);
    }
  },
};

attachInput(canvas, game, actions);

let lastStamp = performance.now();
let accumulator = 0;
const STEP = 1 / 120;

function frame(stamp) {
  const elapsed = Math.min(0.25, (stamp - lastStamp) / 1000);
  lastStamp = stamp;
  accumulator += elapsed;
  while (accumulator >= STEP) {
    game.update(STEP);
    accumulator -= STEP;
  }
  drawScene(ctx, game);
  if (game.state === "title") drawTitle(ctx, game);
  else if (game.state === "paused") drawPaused(ctx, game);
  else if (game.state === "help") drawHelp(ctx, game);
  else if (game.state === "levelclear") drawLevelClear(ctx, game);
  else if (game.state === "victory") drawVictory(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// A small handle for the maker's own play-tests: drive the keeper along
// the true route in fast-forward and report where the run ended up.
window.__lanterndeep = {
  game,
  solveLevel() {
    if (game.state !== "playing") return { state: game.state };
    const here = () => ({ x: game.player.cx, y: game.player.cy });
    game.sprinting = true;
    game.autoDest = game.exit;
    game.autoPath = [
      ...game.routeTo(here(), game.keyCell),
      ...game.routeTo(game.keyCell, game.exit),
    ];
    let guard = 0;
    while (game.state === "playing" && guard < 120 * 180) {
      if (game.autoPath.length === 0 && game.player.tx === null) {
        game.autoPath = game.hasKey
          ? game.routeTo(here(), game.exit)
          : [...game.routeTo(here(), game.keyCell), ...game.routeTo(game.keyCell, game.exit)];
        if (game.autoPath.length === 0) break;
      }
      game.update(1 / 120);
      guard++;
    }
    return {
      state: game.state,
      level: game.levelIndex + 1,
      steps: game.steps,
      stars: game.starsGot,
      hasKey: game.hasKey,
      elapsed: Math.round(game.elapsed),
      score: game.levelScore ? game.levelScore.total : null,
    };
  },
};
