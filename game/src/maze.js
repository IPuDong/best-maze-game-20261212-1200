// Maze carving and route-finding. Walls are a bitmask per cell:
// north 1, east 2, south 4, west 8. A passage is open when neither
// neighbour claims the wall between them.

export const DIRS = [
  { name: "north", dx: 0, dy: -1, bit: 1, opposite: 4 },
  { name: "east", dx: 1, dy: 0, bit: 2, opposite: 8 },
  { name: "south", dx: 0, dy: 1, bit: 4, opposite: 1 },
  { name: "west", dx: -1, dy: 0, bit: 8, opposite: 2 },
];

export function cellIndex(maze, x, y) {
  return y * maze.cols + x;
}

export function inside(maze, x, y) {
  return x >= 0 && y >= 0 && x < maze.cols && y < maze.rows;
}

export function canWalk(maze, x, y, dir) {
  const nx = x + dir.dx;
  const ny = y + dir.dy;
  if (!inside(maze, nx, ny)) return false;
  return (maze.walls[cellIndex(maze, x, y)] & dir.bit) === 0;
}

export function openNeighbours(maze, x, y) {
  const out = [];
  for (const dir of DIRS) {
    if (canWalk(maze, x, y, dir)) out.push({ x: x + dir.dx, y: y + dir.dy, dir });
  }
  return out;
}

function carvePassage(maze, x, y, dir) {
  maze.walls[cellIndex(maze, x, y)] &= ~dir.bit;
  maze.walls[cellIndex(maze, x + dir.dx, y + dir.dy)] &= ~dir.opposite;
}

// Recursive-backtracker carving, then braiding: knocking through a few
// extra walls so the maze has loops, shortcuts and real route choices
// instead of one correct corridor and a hundred dead ends.
export function generateMaze(cols, rows, braid, rng) {
  const maze = { cols, rows, walls: new Uint8Array(cols * rows).fill(15) };
  const visited = new Uint8Array(cols * rows);
  const stack = [{ x: 0, y: rows - 1 }];
  visited[cellIndex(maze, 0, rows - 1)] = 1;
  while (stack.length > 0) {
    const here = stack[stack.length - 1];
    const options = DIRS.filter((dir) => {
      const nx = here.x + dir.dx;
      const ny = here.y + dir.dy;
      return inside(maze, nx, ny) && !visited[cellIndex(maze, nx, ny)];
    });
    if (options.length === 0) {
      stack.pop();
      continue;
    }
    const dir = rng.pick(options);
    carvePassage(maze, here.x, here.y, dir);
    const next = { x: here.x + dir.dx, y: here.y + dir.dy };
    visited[cellIndex(maze, next.x, next.y)] = 1;
    stack.push(next);
  }
  const knockThroughs = Math.floor(cols * rows * braid);
  for (let i = 0; i < knockThroughs; i++) {
    const x = rng.int(0, cols - 1);
    const y = rng.int(0, rows - 1);
    const dir = rng.pick(DIRS);
    if (inside(maze, x + dir.dx, y + dir.dy)) carvePassage(maze, x, y, dir);
  }
  return maze;
}

// Breadth-first distances from one cell, through open passages only.
export function distanceField(maze, fromX, fromY) {
  const dist = new Int32Array(maze.cols * maze.rows).fill(-1);
  const queue = [{ x: fromX, y: fromY }];
  dist[cellIndex(maze, fromX, fromY)] = 0;
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    const d = dist[cellIndex(maze, here.x, here.y)];
    for (const next of openNeighbours(maze, here.x, here.y)) {
      const idx = cellIndex(maze, next.x, next.y);
      if (dist[idx] === -1) {
        dist[idx] = d + 1;
        queue.push(next);
      }
    }
  }
  return dist;
}

// The shortest walking route between two cells, as a list of cells
// starting after `from` and ending at `to`. Empty when unreachable.
export function findPath(maze, from, to) {
  if (from.x === to.x && from.y === to.y) return [];
  const parent = new Int32Array(maze.cols * maze.rows).fill(-2);
  const queue = [{ x: from.x, y: from.y }];
  parent[cellIndex(maze, from.x, from.y)] = -1;
  for (let head = 0; head < queue.length; head++) {
    const here = queue[head];
    for (const next of openNeighbours(maze, here.x, here.y)) {
      const idx = cellIndex(maze, next.x, next.y);
      if (parent[idx] !== -2) continue;
      parent[idx] = cellIndex(maze, here.x, here.y);
      if (next.x === to.x && next.y === to.y) {
        const path = [];
        let cursor = idx;
        while (cursor !== -1) {
          path.push({ x: cursor % maze.cols, y: Math.floor(cursor / maze.cols) });
          cursor = parent[cursor];
        }
        path.reverse();
        path.shift();
        return path;
      }
      queue.push(next);
    }
  }
  return [];
}

export function isDeadEnd(maze, x, y) {
  return openNeighbours(maze, x, y).length === 1;
}

// Pick spread-out cells for treasure and trouble: far from the start,
// far from each other, and fond of dead ends where a detour is a gamble.
export function scatterCells(maze, count, rng, options) {
  const opts = options || {};
  const avoid = new Set((opts.avoid || []).map((c) => cellIndex(maze, c.x, c.y)));
  const minFromStart = opts.minFromStart || 0;
  const fromStart = opts.fromStart
    ? distanceField(maze, opts.fromStart.x, opts.fromStart.y)
    : null;
  const candidates = [];
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const idx = cellIndex(maze, x, y);
      if (avoid.has(idx)) continue;
      if (fromStart && fromStart[idx] < minFromStart) continue;
      let weight = 1 + rng.next();
      if (opts.preferDeadEnds && isDeadEnd(maze, x, y)) weight += 2.2;
      if (fromStart) weight += Math.min(2, fromStart[idx] / 18);
      candidates.push({ x, y, weight });
    }
  }
  candidates.sort((a, b) => b.weight - a.weight);
  const chosen = [];
  const minGap = opts.minGap || 3;
  for (const cand of candidates) {
    if (chosen.length >= count) break;
    const tooClose = chosen.some(
      (c) => Math.abs(c.x - cand.x) + Math.abs(c.y - cand.y) < minGap,
    );
    if (!tooClose) chosen.push({ x: cand.x, y: cand.y });
  }
  // If the gap rule starved us, top up with whatever is left.
  for (const cand of candidates) {
    if (chosen.length >= count) break;
    if (!chosen.some((c) => c.x === cand.x && c.y === cand.y)) {
      chosen.push({ x: cand.x, y: cand.y });
    }
  }
  return chosen;
}

// The cell a keeper would least like to walk to: far by corridor, not crow.
export function farthestCell(maze, from, rng, avoid) {
  const dist = distanceField(maze, from.x, from.y);
  const avoidSet = new Set((avoid || []).map((c) => cellIndex(maze, c.x, c.y)));
  let best = null;
  let bestScore = -1;
  for (let y = 0; y < maze.rows; y++) {
    for (let x = 0; x < maze.cols; x++) {
      const idx = cellIndex(maze, x, y);
      if (avoidSet.has(idx) || dist[idx] < 0) continue;
      const score = dist[idx] + rng.next() * 2;
      if (score > bestScore) {
        bestScore = score;
        best = { x, y };
      }
    }
  }
  return best;
}
