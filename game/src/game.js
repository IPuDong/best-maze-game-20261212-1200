// Lanterndeep rules: one keeper, one lantern, five depths. This file owns
// the state of a run — movement, oil, wardens, traps, scoring — while
// render.js only draws what it finds here.

import { LEVELS, TUNING } from "./levels.js";
import {
  DIRS, generateMaze, canWalk, openNeighbours,
  distanceField, scatterCells, farthestCell, cellIndex,
} from "./maze.js";
import { makeRng } from "./rng.js";

export const VIEW = { width: 1280, height: 720 };

export function formatTime(seconds) {
  const whole = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(whole / 60);
  const secs = whole % 60;
  return mins + ":" + String(secs).padStart(2, "0");
}

export class LanternGame {
  constructor(audio) {
    this.audio = audio;
    this.state = "title";
    this.returnTo = "title";
    this.runSeed = 20261212;
    this.levelIndex = 0;
    this.totalScore = 0;
    this.totalTime = 0;
    this.totalSteps = 0;
    this.totalStars = 0;
    this.totalHits = 0;
    this.buttons = [];
    this.heldDir = null;
    this.sprinting = false;
    this.now = 0;
    this.prepareLevel(0, this.runSeed);
  }

  startRun(seed) {
    this.runSeed = seed || Math.floor(Math.random() * 1e9);
    this.totalScore = 0;
    this.totalTime = 0;
    this.totalSteps = 0;
    this.totalStars = 0;
    this.totalHits = 0;
    this.startLevel(0);
  }

  startLevel(index) {
    this.levelIndex = index;
    this.prepareLevel(index, this.runSeed + index * 1013);
    this.state = "playing";
    this.say(this.level.subtitle, 3.4);
  }

  prepareLevel(index, seed) {
    const level = LEVELS[index];
    const rng = makeRng(seed);
    const maze = generateMaze(level.cols, level.rows, level.braid, rng);
    const start = { x: 0, y: level.rows - 1 };
    const exit = farthestCell(maze, start, rng, [start]);
    const key = this.placeKey(maze, start, exit, rng);
    const taken = [start, exit, key];
    const stars = scatterCells(maze, level.stars, rng, {
      avoid: taken, fromStart: start, minFromStart: 4, minGap: 3, preferDeadEnds: true,
    });
    taken.push(...stars);
    const oils = scatterCells(maze, level.oilFlasks, rng, {
      avoid: taken, fromStart: start, minFromStart: 6, minGap: 6,
    });
    taken.push(...oils);
    const compassCell = scatterCells(maze, 1, rng, {
      avoid: taken, fromStart: start, minFromStart: 7, minGap: 4,
    })[0];
    if (compassCell) taken.push(compassCell);
    const traps = scatterCells(maze, level.traps, rng, {
      avoid: taken, fromStart: start, minFromStart: 5, minGap: 3,
    });
    taken.push(...traps);
    let portals = [];
    if (level.portals) {
      portals = scatterCells(maze, 2, rng, {
        avoid: taken, fromStart: start, minFromStart: 8, minGap: 12,
      });
      taken.push(...portals);
    }
    // Wardens haunt the middle ground: never camped on the gate or the
    // key, where a head-on corridor would make them a wall, not a threat.
    const fromExit = distanceField(maze, exit.x, exit.y);
    const fromKey = distanceField(maze, key.x, key.y);
    const guarded = [];
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        const idx = cellIndex(maze, x, y);
        if (fromExit[idx] < 7 || fromKey[idx] < 5) guarded.push({ x, y });
      }
    }
    const wardenSpawns = scatterCells(maze, level.wardens, rng, {
      avoid: [...taken, ...guarded], fromStart: start, minFromStart: 10, minGap: 7,
    });

    this.level = level;
    this.maze = maze;
    this.start = start;
    this.exit = exit;
    this.keyCell = key;
    this.stars = stars.map((c) => ({ ...c, taken: false }));
    this.oils = oils.map((c) => ({ ...c, taken: false }));
    this.compassCell = compassCell ? { ...compassCell, taken: false } : null;
    this.traps = traps.map((c) => ({ ...c, sprung: false }));
    this.portals = portals;
    this.explored = new Uint8Array(level.cols * level.rows);
    this.trail = new Set();
    this.player = {
      cx: start.x, cy: start.y, px: start.x, py: start.y,
      tx: null, ty: null, face: "east", invuln: 0, bob: 0,
    };
    this.wardens = wardenSpawns.map((c, i) => ({
      cx: c.x, cy: c.y, px: c.x, py: c.y, tx: null, ty: null,
      home: { x: c.x, y: c.y },
      face: "west", pause: i * 0.7, seed: rng.next() * 100, chasing: false,
    }));
    this.elapsed = 0;
    this.steps = 0;
    this.starsGot = 0;
    this.oil = 100;
    this.hasKey = false;
    this.hasCompass = false;
    this.hits = 0;
    this.autoPath = [];
    this.autoDest = null;
    this.particles = [];
    this.floaters = [];
    this.message = null;
    this.shake = 0;
    this.portalCooldown = false;
    this.lockedBuzzAt = -9;
    this.bumpAt = -9;
    this.levelScore = null;
    this.revealAround();
    this.trail.add(cellIndex(maze, start.x, start.y));
  }

  // The key hides where the walk hurts most: far from the start and far
  // from the gate, so grabbing it is always a real detour.
  placeKey(maze, start, exit, rng) {
    const fromStart = distanceField(maze, start.x, start.y);
    const fromExit = distanceField(maze, exit.x, exit.y);
    let best = null;
    let bestScore = -1;
    for (let y = 0; y < maze.rows; y++) {
      for (let x = 0; x < maze.cols; x++) {
        if ((x === start.x && y === start.y) || (x === exit.x && y === exit.y)) continue;
        const idx = cellIndex(maze, x, y);
        const score = fromStart[idx] + fromExit[idx] * 1.15 + rng.next() * 3;
        if (score > bestScore) {
          bestScore = score;
          best = { x, y };
        }
      }
    }
    return best;
  }

  say(text, seconds) {
    this.message = { text, until: this.now + (seconds || 2.6) };
  }

  objective() {
    if (!this.hasKey) return "Find the brass key";
    return "Reach the glowing gate";
  }

  lightRadius() {
    return 2.0 + 2.9 * Math.max(0, Math.min(1, this.oil / 100));
  }

  revealAround() {
    const radius = this.lightRadius();
    const depth = Math.ceil(radius + 1.5);
    const seen = new Set([cellIndex(this.maze, this.player.cx, this.player.cy)]);
    let frontier = [{ x: this.player.cx, y: this.player.cy, d: 0 }];
    this.explored[cellIndex(this.maze, this.player.cx, this.player.cy)] = 1;
    while (frontier.length > 0) {
      const nextFrontier = [];
      for (const cell of frontier) {
        if (cell.d >= depth) continue;
        for (const next of openNeighbours(this.maze, cell.x, cell.y)) {
          const idx = cellIndex(this.maze, next.x, next.y);
          if (seen.has(idx)) continue;
          seen.add(idx);
          const dx = next.x - this.player.px;
          const dy = next.y - this.player.py;
          if (Math.hypot(dx, dy) <= radius + 1.2) this.explored[idx] = 1;
          nextFrontier.push({ x: next.x, y: next.y, d: cell.d + 1 });
        }
      }
      frontier = nextFrontier;
    }
  }

  isExplored(x, y) {
    return this.explored[cellIndex(this.maze, x, y)] === 1;
  }

  exploredCount() {
    let n = 0;
    for (const v of this.explored) n += v;
    return n;
  }

  // Click-to-walk: only through ground the keeper has already seen, so
  // the mouse helps without ever solving the maze for you.
  walkTo(cell) {
    if (this.state !== "playing") return false;
    if (!this.isExplored(cell.x, cell.y)) {
      this.say("The lantern has not shown that ground yet.", 1.8);
      return false;
    }
    const from = { x: this.player.tx ?? this.player.cx, y: this.player.ty ?? this.player.cy };
    const path = this.routeTo(from, cell);
    if (path.length === 0 && !(from.x === cell.x && from.y === cell.y)) return false;
    this.autoPath = path;
    this.autoDest = { x: cell.x, y: cell.y };
    return true;
  }

  // Shortest route that knows moon gates exist: stepping on one gate is
  // an edge straight to its twin, so pathfinding never loops through it.
  routeTo(from, to) {
    if (from.x === to.x && from.y === to.y) return [];
    const parent = new Map();
    const keyOf = (c) => c.x + "," + c.y;
    const queue = [{ x: from.x, y: from.y }];
    parent.set(keyOf(from), null);
    while (queue.length > 0) {
      const here = queue.shift();
      const neighbours = openNeighbours(this.maze, here.x, here.y)
        .map((n) => ({ x: n.x, y: n.y }));
      if (this.portals.length === 2) {
        const [a, b] = this.portals;
        if (here.x === a.x && here.y === a.y) neighbours.push({ x: b.x, y: b.y });
        if (here.x === b.x && here.y === b.y) neighbours.push({ x: a.x, y: a.y });
      }
      for (const next of neighbours) {
        if (parent.has(keyOf(next))) continue;
        parent.set(keyOf(next), here);
        if (next.x === to.x && next.y === to.y) {
          const path = [];
          let cursor = next;
          while (cursor && !(cursor.x === from.x && cursor.y === from.y)) {
            path.push(cursor);
            cursor = parent.get(keyOf(cursor));
          }
          return path.reverse();
        }
        queue.push(next);
      }
    }
    return [];
  }

  update(dt) {
    this.now += dt;
    this.updateParticles(dt);
    if (this.shake > 0) this.shake = Math.max(0, this.shake - dt * 2.4);
    if (this.state !== "playing") return;
    this.elapsed += dt;
    const drain = TUNING.oilDrainPerSecond + (this.sprinting && this.player.tx !== null ? TUNING.oilSprintExtra : 0);
    this.oil = Math.max(0, this.oil - drain * dt);
    if (this.player.invuln > 0) this.player.invuln -= dt;
    this.movePlayer(dt);
    for (const warden of this.wardens) this.moveWarden(warden, dt);
    this.checkWardenTouch();
    this.revealAround();
  }

  movePlayer(dt) {
    const p = this.player;
    if (p.tx === null) {
      const next = this.nextStepCell();
      if (!next) return;
      p.tx = next.x;
      p.ty = next.y;
      p.face = next.face;
    }
    const speed = this.sprinting ? TUNING.sprintSpeed : TUNING.walkSpeed;
    const dx = p.tx - p.px;
    const dy = p.ty - p.py;
    const dist = Math.hypot(dx, dy);
    const travel = speed * dt;
    p.bob += dt * (this.sprinting ? 13 : 10);
    if (travel >= dist) {
      p.px = p.tx;
      p.py = p.ty;
      p.cx = p.tx;
      p.cy = p.ty;
      p.tx = null;
      p.ty = null;
      this.steps += 1;
      this.trail.add(cellIndex(this.maze, p.cx, p.cy));
      this.audio.step(this.sprinting);
      this.enterCell(p.cx, p.cy);
    } else {
      p.px += (dx / dist) * travel;
      p.py += (dy / dist) * travel;
    }
  }

  nextStepCell() {
    const p = this.player;
    if (this.autoPath.length > 0) {
      const cell = this.autoPath[0];
      // A route may name the far moon gate as its next step: stepping
      // through is the move, not a wall. Standing on a gate and
      // clicking a destination beyond it used to strand the keeper,
      // because the jump is not a neighbouring cell.
      if (this.portals.length === 2) {
        const [a, b] = this.portals;
        const twin = (p.cx === a.x && p.cy === a.y) ? b
          : (p.cx === b.x && p.cy === b.y) ? a : null;
        if (twin && cell.x === twin.x && cell.y === twin.y) {
          this.autoPath.shift();
          this.takeMoonGate(twin);
          return this.nextStepCell();
        }
      }
      this.autoPath.shift();
      const dx = cell.x - p.cx;
      const dy = cell.y - p.cy;
      const dir = DIRS.find((d) => d.dx === dx && d.dy === dy);
      if (dir && canWalk(this.maze, p.cx, p.cy, dir)) {
        return { x: cell.x, y: cell.y, face: dir.name };
      }
      this.autoPath = [];
      return null;
    }
    if (!this.heldDir) return null;
    this.autoDest = null;
    const dir = DIRS.find((d) => d.name === this.heldDir);
    if (!dir) return null;
    p.face = dir.name;
    if (!canWalk(this.maze, p.cx, p.cy, dir)) {
      if (this.now - this.bumpAt > 0.28) {
        this.bumpAt = this.now;
        this.audio.bump();
        this.shake = Math.max(this.shake, 0.12);
      }
      return null;
    }
    return { x: p.cx + dir.dx, y: p.cy + dir.dy, face: dir.name };
  }

  // Step through a moon gate to its twin, with the cooldown that stops
  // the far gate from throwing the keeper straight back.
  takeMoonGate(dest) {
    this.audio.portal();
    this.burst(this.player.cx, this.player.cy, "#d9a7ff", 18);
    this.player.cx = dest.x;
    this.player.cy = dest.y;
    this.player.px = dest.x;
    this.player.py = dest.y;
    this.player.tx = null;
    this.player.ty = null;
    this.portalCooldown = true;
    this.burst(dest.x, dest.y, "#d9a7ff", 18);
    this.floatText(dest.x, dest.y, "Moon gate", "#d9a7ff");
    this.revealAround();
  }

  enterCell(x, y) {
    for (const star of this.stars) {
      if (!star.taken && star.x === x && star.y === y) {
        star.taken = true;
        this.starsGot += 1;
        this.audio.star();
        this.burst(x, y, "#ffd94d", 14);
        this.floatText(x, y, "+" + TUNING.starScore, "#ffd94d");
      }
    }
    for (const flask of this.oils) {
      if (!flask.taken && flask.x === x && flask.y === y) {
        flask.taken = true;
        this.oil = Math.min(100, this.oil + TUNING.oilFlaskRefill);
        this.audio.oil();
        this.burst(x, y, "#ffb35c", 10);
        this.floatText(x, y, "Oil +" + TUNING.oilFlaskRefill, "#ffb35c");
      }
    }
    if (!this.hasKey && this.keyCell.x === x && this.keyCell.y === y) {
      this.hasKey = true;
      this.audio.key();
      this.burst(x, y, "#ffe08a", 22);
      this.floatText(x, y, "Brass key!", "#ffe08a");
      this.say("Key in hand. The gate will open now — follow the glow.", 3);
    }
    if (this.compassCell && !this.compassCell.taken &&
        this.compassCell.x === x && this.compassCell.y === y) {
      this.compassCell.taken = true;
      this.hasCompass = true;
      this.audio.compass();
      this.burst(x, y, "#8fe8ff", 16);
      this.floatText(x, y, "Compass!", "#8fe8ff");
      this.say("The compass remembers the key and the gate. Check the map.", 3);
    }
    for (const trap of this.traps) {
      if (!trap.sprung && trap.x === x && trap.y === y) {
        trap.sprung = true;
        this.elapsed += TUNING.trapTimePenalty;
        this.oil = Math.max(0, this.oil - TUNING.trapOilPenalty);
        this.shake = 0.55;
        this.audio.trap();
        this.burst(x, y, "#c9d4e8", 12);
        this.floatText(x, y, "+" + TUNING.trapTimePenalty + "s cracked stone!", "#ff9d8a");
      }
    }
    if (this.portals.length === 2 && !this.portalCooldown) {
      const [a, b] = this.portals;
      const dest = (a.x === x && a.y === y) ? b : (b.x === x && b.y === y) ? a : null;
      if (dest) {
        this.takeMoonGate(dest);
        // The planned route already continues from the far gate: drop
        // the steps that named the gates themselves and keep walking
        // it, instead of replanning straight to the final destination
        // and skipping whatever the route was visiting on the way.
        while (this.autoPath.length > 0 &&
               ((this.autoPath[0].x === dest.x && this.autoPath[0].y === dest.y) ||
                (this.autoPath[0].x === x && this.autoPath[0].y === y))) {
          this.autoPath.shift();
        }
        return;
      }
    }
    if (this.portalCooldown && !this.portals.some((c) => c.x === x && c.y === y)) {
      this.portalCooldown = false;
    }
    if (this.exit.x === x && this.exit.y === y) {
      if (this.hasKey) {
        this.finishLevel();
      } else if (this.now - this.lockedBuzzAt > 1.2) {
        this.lockedBuzzAt = this.now;
        this.audio.lockedGate();
        this.say("Locked. The brass key is still somewhere in the dark.", 2.6);
      }
    }
  }

  moveWarden(warden, dt) {
    if (warden.pause > 0) {
      warden.pause -= dt;
      return;
    }
    if (warden.tx === null) {
      const options = openNeighbours(this.maze, warden.cx, warden.cy);
      if (options.length === 0) return;
      const distToPlayer = distanceField(this.maze, this.player.cx, this.player.cy);
      const here = distToPlayer[cellIndex(this.maze, warden.cx, warden.cy)];
      warden.chasing = here >= 0 && here <= TUNING.wardenScent && this.player.invuln <= 0;
      let choice;
      if (warden.chasing) {
        // It has your scent: take the corridor that closes the distance.
        choice = options.reduce((best, opt) =>
          distToPlayer[cellIndex(this.maze, opt.x, opt.y)] <
          distToPlayer[cellIndex(this.maze, best.x, best.y)] ? opt : best);
      } else {
        // Patrol, don't pace: never reverse on the spot when another
        // corridor is open, so a warden covers its haunt instead of
        // jittering back and forth between two cells.
        const reverse = { north: "south", south: "north", east: "west", west: "east" }[warden.face];
        const onward = options.filter((opt) => opt.dir.name !== reverse);
        const pool = onward.length > 0 ? onward : options;
        const wobble = Math.sin(this.now * 0.9 + warden.seed) * 10;
        choice = pool[Math.abs(Math.floor(wobble)) % pool.length];
      }
      warden.tx = choice.x;
      warden.ty = choice.y;
      warden.face = choice.dir.name;
    }
    const dx = warden.tx - warden.px;
    const dy = warden.ty - warden.py;
    const dist = Math.hypot(dx, dy);
    const travel = TUNING.wardenSpeed * dt;
    if (travel >= dist) {
      warden.px = warden.tx;
      warden.py = warden.ty;
      warden.cx = warden.tx;
      warden.cy = warden.ty;
      warden.tx = null;
      warden.ty = null;
      if (openNeighbours(this.maze, warden.cx, warden.cy).length > 2) {
        warden.pause = 0.35;
      }
    } else {
      warden.px += (dx / dist) * travel;
      warden.py += (dy / dist) * travel;
    }
  }

  checkWardenTouch() {
    if (this.player.invuln > 0 || this.state !== "playing") return;
    for (const warden of this.wardens) {
      const dx = warden.px - this.player.px;
      const dy = warden.py - this.player.py;
      if (Math.hypot(dx, dy) < 0.42) {
        this.hits += 1;
        this.elapsed += TUNING.wardenTimePenalty;
        this.oil = Math.max(0, this.oil - TUNING.wardenOilPenalty);
        this.shake = 0.8;
        this.audio.wardenHit();
        this.burst(this.player.px, this.player.py, "#ff8a7a", 20);
        this.autoPath = [];
        this.autoDest = null;
        this.player.invuln = 3;
        // The warden that caught you drifts back to its own haunt, so the
        // corridor it was guarding is a fair fight again, not a wall.
        warden.cx = warden.home.x;
        warden.cy = warden.home.y;
        warden.px = warden.home.x;
        warden.py = warden.home.y;
        warden.tx = null;
        warden.ty = null;
        for (const other of this.wardens) {
          other.pause = Math.max(other.pause, 2.2);
          other.chasing = false;
        }
        this.say("The warden snuffs your flame and steals your time. +" +
          TUNING.wardenTimePenalty + "s.", 3);
        this.revealAround();
        return;
      }
    }
  }

  finishLevel() {
    const timeBonus = Math.max(0, Math.round((this.level.par - this.elapsed) * 10));
    const starBonus = this.starsGot * TUNING.starScore;
    const stepCost = this.steps * 2;
    const hitCost = this.hits * 120;
    const cleanBonus = this.hits === 0 ? 250 : 0;
    const total = Math.max(300,
      TUNING.levelBaseScore + starBonus + timeBonus + cleanBonus - stepCost - hitCost);
    this.levelScore = {
      base: TUNING.levelBaseScore, starBonus, timeBonus,
      cleanBonus, stepCost, hitCost, total,
    };
    this.totalScore += total;
    this.totalTime += this.elapsed;
    this.totalSteps += this.steps;
    this.totalStars += this.starsGot;
    this.totalHits += this.hits;
    this.burst(this.exit.x, this.exit.y, "#ffe08a", 42);
    if (this.levelIndex >= LEVELS.length - 1) {
      this.state = "victory";
      this.audio.victory();
    } else {
      this.state = "levelclear";
      this.audio.levelClear();
    }
  }

  nextLevel() {
    if (this.levelIndex < LEVELS.length - 1) this.startLevel(this.levelIndex + 1);
  }

  restartLevel() {
    this.startLevel(this.levelIndex);
  }

  grade() {
    if (this.totalScore >= 9500) return "S — Keeper of the Deep";
    if (this.totalScore >= 7800) return "A — Lantern Master";
    if (this.totalScore >= 6200) return "B — Steady Flame";
    if (this.totalScore >= 4600) return "C — Wandering Wick";
    return "D — The dark nearly won";
  }

  burst(x, y, colour, count) {
    for (let i = 0; i < count; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 0.7 + Math.random() * 1.9;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 0.7,
        life: 0.55 + Math.random() * 0.6,
        age: 0,
        colour,
        size: 0.045 + Math.random() * 0.07,
      });
    }
  }

  floatText(x, y, text, colour) {
    this.floaters.push({ x, y: y - 0.4, text, colour, age: 0, life: 1.5 });
  }

  updateParticles(dt) {
    for (const p of this.particles) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 2.6 * dt;
    }
    this.particles = this.particles.filter((p) => p.age < p.life);
    for (const f of this.floaters) {
      f.age += dt;
      f.y -= dt * 0.55;
    }
    this.floaters = this.floaters.filter((f) => f.age < f.life);
  }
}
