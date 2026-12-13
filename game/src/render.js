// Drawing Lanterndeep: stone, fog and lantern-light on one canvas.
// The maze fills the left of the screen; the right panel is the keeper's
// journal — the map that fills as you explore, the clock, the counts.

import { formatTime } from "./game.js";
import { cellHash } from "./rng.js";

export const MAZE_AREA = { x: 18, y: 78, w: 942, h: 624 };
export const PANEL = { x: 976, y: 14, w: 290, h: 692 };

export function layoutFor(game) {
  const cs = Math.min(MAZE_AREA.w / game.maze.cols, MAZE_AREA.h / game.maze.rows);
  const w = cs * game.maze.cols;
  const h = cs * game.maze.rows;
  return {
    cs,
    ox: MAZE_AREA.x + (MAZE_AREA.w - w) / 2,
    oy: MAZE_AREA.y + (MAZE_AREA.h - h) / 2,
    w, h,
  };
}

export function cellCentre(layout, x, y) {
  return { x: layout.ox + (x + 0.5) * layout.cs, y: layout.oy + (y + 0.5) * layout.cs };
}

export function screenToCell(game, sx, sy) {
  const layout = layoutFor(game);
  const x = Math.floor((sx - layout.ox) / layout.cs);
  const y = Math.floor((sy - layout.oy) / layout.cs);
  if (x < 0 || y < 0 || x >= game.maze.cols || y >= game.maze.rows) return null;
  return { x, y };
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

export function drawPanelBox(ctx, x, y, w, h, fill, stroke) {
  roundRect(ctx, x, y, w, h, 14);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = stroke;
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

export function drawButton(ctx, game, id, x, y, w, h, label, options) {
  const opts = options || {};
  game.buttons.push({ id, x, y, w, h });
  roundRect(ctx, x, y, w, h, 10);
  ctx.fillStyle = opts.primary ? "#b8862e" : "rgba(255,244,214,0.10)";
  ctx.fill();
  ctx.strokeStyle = opts.primary ? "#ffd97a" : "rgba(255,230,170,0.45)";
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = opts.primary ? "#241a05" : "#f7ecd2";
  ctx.font = (opts.bold ? "bold " : "") + (opts.size || 17) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(label, x + w / 2, y + h / 2 + 1);
}

function brightnessAt(game, x, y) {
  const dx = x - game.player.px;
  const dy = y - game.player.py;
  const dist = Math.hypot(dx, dy);
  const radius = game.lightRadius();
  if (dist <= radius) {
    const t = dist / radius;
    return 1 - 0.38 * t * t;
  }
  return game.isExplored(x, y) ? 0.5 : 0.15;
}

function shade(hex, factor) {
  const n = parseInt(hex.slice(1), 16);
  const r = Math.min(255, Math.round(((n >> 16) & 255) * factor));
  const g = Math.min(255, Math.round(((n >> 8) & 255) * factor));
  const b = Math.min(255, Math.round((n & 255) * factor));
  return "rgb(" + r + "," + g + "," + b + ")";
}

export function drawStarShape(ctx, x, y, r, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? r : r * 0.45;
    const px = Math.cos(angle) * rad;
    const py = Math.sin(angle) * rad;
    if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.fillStyle = colour;
  ctx.fill();
  ctx.restore();
}

export function drawKeyShape(ctx, x, y, size, colour) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(-0.6);
  ctx.strokeStyle = colour;
  ctx.lineWidth = Math.max(2, size * 0.16);
  ctx.beginPath();
  ctx.arc(-size * 0.34, 0, size * 0.3, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(-size * 0.08, 0);
  ctx.lineTo(size * 0.62, 0);
  ctx.moveTo(size * 0.38, 0);
  ctx.lineTo(size * 0.38, size * 0.3);
  ctx.moveTo(size * 0.62, 0);
  ctx.lineTo(size * 0.62, size * 0.38);
  ctx.stroke();
  ctx.restore();
}

function drawFlask(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "#8a5a2b";
  ctx.fillRect(-size * 0.14, -size * 0.52, size * 0.28, size * 0.24);
  ctx.beginPath();
  ctx.moveTo(-size * 0.14, -size * 0.3);
  ctx.lineTo(size * 0.14, -size * 0.3);
  ctx.lineTo(size * 0.36, size * 0.42);
  ctx.quadraticCurveTo(0, size * 0.58, -size * 0.36, size * 0.42);
  ctx.closePath();
  ctx.fillStyle = "#d98a3d";
  ctx.fill();
  ctx.fillStyle = "rgba(255,220,150,0.85)";
  ctx.beginPath();
  ctx.ellipse(-size * 0.1, size * 0.18, size * 0.09, size * 0.2, 0.3, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCompassShape(ctx, x, y, size) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.5, 0, Math.PI * 2);
  ctx.fillStyle = "#17384a";
  ctx.fill();
  ctx.strokeStyle = "#c9a24d";
  ctx.lineWidth = Math.max(2, size * 0.1);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(0, -size * 0.36);
  ctx.lineTo(size * 0.13, 0);
  ctx.lineTo(0, size * 0.36);
  ctx.lineTo(-size * 0.13, 0);
  ctx.closePath();
  ctx.fillStyle = "#ff6b5e";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(0, 0, size * 0.08, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe6a3";
  ctx.fill();
  ctx.restore();
}

function drawGate(ctx, game, layout) {
  const { x, y } = cellCentre(layout, game.exit.x, game.exit.y);
  const cs = layout.cs;
  const bright = brightnessAt(game, game.exit.x, game.exit.y);
  const pulse = 0.75 + 0.25 * Math.sin(game.now * 3.2);
  const glow = ctx.createRadialGradient(x, y, 2, x, y, cs * 1.5);
  glow.addColorStop(0, "rgba(140,255,210," + (0.5 * pulse * Math.max(bright, 0.35)) + ")");
  glow.addColorStop(1, "rgba(140,255,210,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(x - cs * 1.5, y - cs * 1.5, cs * 3, cs * 3);
  // Stone arch with a door of light.
  ctx.fillStyle = shade(game.level.palette.wallTop, Math.max(bright, 0.3));
  roundRect(ctx, x - cs * 0.36, y - cs * 0.44, cs * 0.72, cs * 0.88, cs * 0.3);
  ctx.fill();
  const doorGrad = ctx.createLinearGradient(x, y - cs * 0.4, x, y + cs * 0.44);
  doorGrad.addColorStop(0, game.hasKey ? "#d8ffe9" : "#7fb8a4");
  doorGrad.addColorStop(1, game.hasKey ? "#39d99a" : "#2c6e5c");
  ctx.fillStyle = doorGrad;
  roundRect(ctx, x - cs * 0.26, y - cs * 0.36, cs * 0.52, cs * 0.8, cs * 0.24);
  ctx.fill();
  ctx.strokeStyle = "rgba(10,40,30,0.55)";
  ctx.lineWidth = Math.max(1.5, cs * 0.045);
  ctx.beginPath();
  ctx.moveTo(x, y - cs * 0.34);
  ctx.lineTo(x, y + cs * 0.42);
  ctx.stroke();
  if (!game.hasKey) {
    ctx.beginPath();
    ctx.arc(x, y + cs * 0.02, cs * 0.13, 0, Math.PI * 2);
    ctx.fillStyle = "#2b2110";
    ctx.fill();
    ctx.strokeStyle = "#ffd97a";
    ctx.lineWidth = Math.max(2, cs * 0.05);
    ctx.stroke();
    ctx.fillStyle = "#ffd97a";
    ctx.beginPath();
    ctx.arc(x, y, cs * 0.045, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(x - cs * 0.025, y, cs * 0.05, cs * 0.09);
  } else {
    drawStarShape(ctx, x, y - cs * 0.05, cs * 0.16, "#fff7cf");
  }
  ctx.font = "bold " + Math.max(11, cs * 0.3) + "px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillStyle = "rgba(220,255,238," + Math.max(0.35, bright) + ")";
  const labelY = game.exit.y === 0 ? y + cs * 0.72 : y - cs * 0.56;
  ctx.fillText("EXIT", x, labelY);
}

function drawMaze(ctx, game, layout) {
  const pal = game.level.palette;
  const { cs, ox, oy } = layout;
  // Backing slab with a carved border.
  drawPanelBox(ctx, ox - 10, oy - 10, layout.w + 20, layout.h + 20, "#0a0d14", "rgba(255,217,122,0.28)");
  for (let y = 0; y < game.maze.rows; y++) {
    for (let x = 0; x < game.maze.cols; x++) {
      const bright = brightnessAt(game, x, y);
      const px = ox + x * cs;
      const py = oy + y * cs;
      ctx.fillStyle = shade((x + y) % 2 === 0 ? pal.floorA : pal.floorB, bright);
      ctx.fillRect(px, py, cs + 0.5, cs + 0.5);
      // Stone speckle, fixed per cell so the floor never shimmers.
      const h1 = cellHash(x, y, 3);
      const h2 = cellHash(x, y, 11);
      ctx.fillStyle = "rgba(255,255,255," + (0.05 * bright) + ")";
      ctx.fillRect(px + h1 * cs * 0.8, py + h2 * cs * 0.8, Math.max(1.5, cs * 0.05), Math.max(1.5, cs * 0.05));
      ctx.fillStyle = "rgba(0,0,0," + (0.16 * bright) + ")";
      ctx.fillRect(px + h2 * cs * 0.75, py + h1 * cs * 0.75, Math.max(2, cs * 0.09), Math.max(1.5, cs * 0.04));
      if (game.trail.has(y * game.maze.cols + x) && bright > 0.3) {
        ctx.beginPath();
        ctx.arc(px + cs / 2, py + cs / 2, Math.max(1.6, cs * 0.055), 0, Math.PI * 2);
        ctx.fillStyle = "rgba(255,217,122," + (0.4 * bright) + ")";
        ctx.fill();
      }
    }
  }
  // Traps, portals and pickups sit on the floor, under the walls' shadow.
  for (const trap of game.traps) {
    const bright = brightnessAt(game, trap.x, trap.y);
    if (bright < 0.3) continue;
    const { x, y } = cellCentre(layout, trap.x, trap.y);
    ctx.strokeStyle = trap.sprung ? "rgba(20,16,12,0.9)" : "rgba(230,238,255," + (0.75 * bright) + ")";
    ctx.lineWidth = Math.max(1.4, cs * 0.045);
    ctx.beginPath();
    ctx.moveTo(x - cs * 0.3, y - cs * 0.18);
    ctx.lineTo(x - cs * 0.08, y + cs * 0.02);
    ctx.lineTo(x + cs * 0.12, y - cs * 0.12);
    ctx.lineTo(x + cs * 0.32, y + cs * 0.16);
    ctx.moveTo(x - cs * 0.08, y + cs * 0.02);
    ctx.lineTo(x + cs * 0.02, y + cs * 0.3);
    ctx.stroke();
  }
  for (const portal of game.portals) {
    const bright = brightnessAt(game, portal.x, portal.y);
    if (bright < 0.25) continue;
    const { x, y } = cellCentre(layout, portal.x, portal.y);
    for (let ring = 0; ring < 3; ring++) {
      ctx.beginPath();
      ctx.ellipse(x, y, cs * (0.34 - ring * 0.09), cs * (0.42 - ring * 0.1),
        Math.sin(game.now * 1.7 + ring) * 0.35, 0, Math.PI * 2);
      ctx.strokeStyle = "rgba(217,167,255," + ((0.85 - ring * 0.22) * bright) + ")";
      ctx.lineWidth = Math.max(1.6, cs * 0.05);
      ctx.stroke();
    }
  }
  const bob = Math.sin(game.now * 3.4) * cs * 0.045;
  for (const star of game.stars) {
    if (star.taken) continue;
    const bright = brightnessAt(game, star.x, star.y);
    if (bright < 0.3) continue;
    const { x, y } = cellCentre(layout, star.x, star.y);
    const glow = ctx.createRadialGradient(x, y + bob, 1, x, y + bob, cs * 0.55);
    glow.addColorStop(0, "rgba(255,217,77,0.55)");
    glow.addColorStop(1, "rgba(255,217,77,0)");
    ctx.fillStyle = glow;
    ctx.fillRect(x - cs * 0.55, y - cs * 0.55, cs * 1.1, cs * 1.1);
    drawStarShape(ctx, x, y + bob, cs * 0.24, "#ffd94d");
  }
  for (const flask of game.oils) {
    if (flask.taken) continue;
    if (brightnessAt(game, flask.x, flask.y) < 0.3) continue;
    const { x, y } = cellCentre(layout, flask.x, flask.y);
    drawFlask(ctx, x, y + bob * 0.6, cs * 0.62);
  }
  if (!game.hasKey) {
    const bright = brightnessAt(game, game.keyCell.x, game.keyCell.y);
    if (bright >= 0.25) {
      const { x, y } = cellCentre(layout, game.keyCell.x, game.keyCell.y);
      const glow = ctx.createRadialGradient(x, y, 1, x, y, cs * 0.7);
      glow.addColorStop(0, "rgba(255,224,138,0.65)");
      glow.addColorStop(1, "rgba(255,224,138,0)");
      ctx.fillStyle = glow;
      ctx.fillRect(x - cs * 0.7, y - cs * 0.7, cs * 1.4, cs * 1.4);
      drawKeyShape(ctx, x, y + bob, cs * 0.72, "#ffd94d");
    }
  }
  if (game.compassCell && !game.compassCell.taken &&
      brightnessAt(game, game.compassCell.x, game.compassCell.y) >= 0.3) {
    const { x, y } = cellCentre(layout, game.compassCell.x, game.compassCell.y);
    drawCompassShape(ctx, x, y + bob * 0.7, cs * 0.66);
  }
  // Entry shrine.
  {
    const { x, y } = cellCentre(layout, game.start.x, game.start.y);
    ctx.strokeStyle = "rgba(255,217,122,0.65)";
    ctx.lineWidth = Math.max(1.6, cs * 0.05);
    ctx.beginPath();
    ctx.arc(x, y, cs * 0.34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = "bold " + Math.max(10, cs * 0.26) + "px Georgia, serif";
    ctx.textAlign = "center";
    ctx.fillStyle = "rgba(255,236,190,0.9)";
    ctx.fillText("IN", x, y + cs * 0.09);
  }
  drawGate(ctx, game, layout);
  drawWalls(ctx, game, layout);
}

function drawWalls(ctx, game, layout) {
  const pal = game.level.palette;
  const { cs, ox, oy } = layout;
  const thick = Math.max(3, cs * 0.17);
  ctx.lineCap = "round";
  for (let y = 0; y < game.maze.rows; y++) {
    for (let x = 0; x < game.maze.cols; x++) {
      const walls = game.maze.walls[y * game.maze.cols + x];
      const bright = brightnessAt(game, x, y);
      const px = ox + x * cs;
      const py = oy + y * cs;
      const segments = [];
      if (walls & 1) segments.push([px, py, px + cs, py]);
      if (walls & 8) segments.push([px, py, px, py + cs]);
      if (x === game.maze.cols - 1 && (walls & 2)) segments.push([px + cs, py, px + cs, py + cs]);
      if (y === game.maze.rows - 1 && (walls & 4)) segments.push([px, py + cs, px + cs, py + cs]);
      for (const [x1, y1, x2, y2] of segments) {
        ctx.strokeStyle = shade(pal.wallDark, bright);
        ctx.lineWidth = thick + 2.5;
        ctx.beginPath();
        ctx.moveTo(x1, y1 + 2);
        ctx.lineTo(x2, y2 + 2);
        ctx.stroke();
        ctx.strokeStyle = shade(pal.wall, bright);
        ctx.lineWidth = thick;
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.lineTo(x2, y2);
        ctx.stroke();
        ctx.strokeStyle = shade(pal.wallTop, bright * 0.95);
        ctx.lineWidth = Math.max(1.4, thick * 0.34);
        ctx.beginPath();
        ctx.moveTo(x1, y1 - thick * 0.22);
        ctx.lineTo(x2, y2 - thick * 0.22);
        ctx.stroke();
      }
      // A torch on the odd wall corner, purely for the warmth.
      if (cellHash(x, y, 29) > 0.93 && bright > 0.45) {
        const tx = px + cs * 0.5;
        const ty = py + cs * 0.16;
        const flicker = 0.8 + 0.2 * Math.sin(game.now * 11 + x * 3 + y);
        const glow = ctx.createRadialGradient(tx, ty, 1, tx, ty, cs * 0.9);
        glow.addColorStop(0, "rgba(255,170,80," + (0.4 * flicker) + ")");
        glow.addColorStop(1, "rgba(255,170,80,0)");
        ctx.fillStyle = glow;
        ctx.fillRect(tx - cs, ty - cs, cs * 2, cs * 2);
        ctx.fillStyle = "#ffcf7a";
        ctx.beginPath();
        ctx.ellipse(tx, ty, cs * 0.07, cs * 0.13 * flicker, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }
}

function drawKeeper(ctx, game, layout) {
  const p = game.player;
  if (p.invuln > 0 && Math.floor(game.now * 10) % 2 === 0 && game.state === "playing") {
    ctx.globalAlpha = 0.45;
  }
  const cs = layout.cs;
  const x = layout.ox + (p.px + 0.5) * cs;
  const bobY = Math.abs(Math.sin(p.bob)) * cs * 0.045;
  const y = layout.oy + (p.py + 0.5) * cs - bobY;
  // Lantern light first, so it spills over stone and keeper alike.
  const radius = game.lightRadius() * cs;
  const flicker = 1 + Math.sin(game.now * 9.3) * 0.025 + Math.sin(game.now * 23.7) * 0.015;
  const light = ctx.createRadialGradient(x, y, cs * 0.2, x, y, radius * flicker);
  light.addColorStop(0, "rgba(255,214,130,0.34)");
  light.addColorStop(0.45, "rgba(255,190,100,0.15)");
  light.addColorStop(1, "rgba(255,180,90,0)");
  ctx.fillStyle = light;
  ctx.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  // Shadow, cloak, hood, face.
  ctx.fillStyle = "rgba(0,0,0,0.4)";
  ctx.beginPath();
  ctx.ellipse(x, y + cs * 0.36, cs * 0.3, cs * 0.11, 0, 0, Math.PI * 2);
  ctx.fill();
  const sway = Math.sin(p.bob) * cs * 0.03;
  ctx.beginPath();
  ctx.moveTo(x, y - cs * 0.42);
  ctx.quadraticCurveTo(x + cs * 0.34, y - cs * 0.1, x + cs * 0.3 + sway, y + cs * 0.38);
  ctx.quadraticCurveTo(x, y + cs * 0.46, x - cs * 0.3 + sway, y + cs * 0.38);
  ctx.quadraticCurveTo(x - cs * 0.34, y - cs * 0.1, x, y - cs * 0.42);
  ctx.fillStyle = "#31556e";
  ctx.fill();
  ctx.strokeStyle = "#9fd4e8";
  ctx.lineWidth = Math.max(1.4, cs * 0.04);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(x, y - cs * 0.24, cs * 0.21, 0, Math.PI * 2);
  ctx.fillStyle = "#24435a";
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y - cs * 0.2, cs * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = "#f2c99a";
  ctx.fill();
  const look = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[p.face];
  ctx.fillStyle = "#26313d";
  ctx.beginPath();
  ctx.arc(x + look[0] * cs * 0.05 - cs * 0.05, y - cs * 0.21 + look[1] * cs * 0.03, Math.max(1.3, cs * 0.028), 0, Math.PI * 2);
  ctx.arc(x + look[0] * cs * 0.05 + cs * 0.05, y - cs * 0.21 + look[1] * cs * 0.03, Math.max(1.3, cs * 0.028), 0, Math.PI * 2);
  ctx.fill();
  // The lantern itself, held toward the facing side.
  const lx = x + look[0] * cs * 0.34 + (look[1] !== 0 ? cs * 0.3 : 0);
  const ly = y + cs * 0.08 + look[1] * cs * 0.12 + Math.sin(game.now * 5.1) * cs * 0.02;
  ctx.strokeStyle = "#5a4322";
  ctx.lineWidth = Math.max(1.6, cs * 0.045);
  ctx.beginPath();
  ctx.moveTo(x + look[0] * cs * 0.16, y + cs * 0.02);
  ctx.lineTo(lx, ly - cs * 0.16);
  ctx.stroke();
  roundRect(ctx, lx - cs * 0.11, ly - cs * 0.15, cs * 0.22, cs * 0.3, cs * 0.05);
  ctx.fillStyle = "#3a2c14";
  ctx.fill();
  ctx.strokeStyle = "#c9a24d";
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(lx, ly, cs * 0.055, cs * 0.095 * flicker, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9a8";
  ctx.fill();
  ctx.globalAlpha = 1;
  // Compass needle: a small arrow orbiting the keeper toward the goal.
  if (game.hasCompass && game.state === "playing") {
    const goal = game.hasKey ? game.exit : game.keyCell;
    const angle = Math.atan2(goal.y - p.py, goal.x - p.px);
    const ax = x + Math.cos(angle) * cs * 0.62;
    const ay = y + Math.sin(angle) * cs * 0.62;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(angle);
    ctx.beginPath();
    ctx.moveTo(cs * 0.16, 0);
    ctx.lineTo(-cs * 0.1, -cs * 0.09);
    ctx.lineTo(-cs * 0.04, 0);
    ctx.lineTo(-cs * 0.1, cs * 0.09);
    ctx.closePath();
    ctx.fillStyle = "#8fe8ff";
    ctx.fill();
    ctx.restore();
  }
}

function drawWardens(ctx, game, layout) {
  const cs = layout.cs;
  for (const warden of game.wardens) {
    const bright = brightnessAt(game, warden.cx, warden.cy);
    if (bright < 0.22) continue;
    const x = layout.ox + (warden.px + 0.5) * cs;
    const y = layout.oy + (warden.py + 0.5) * cs + Math.sin(game.now * 2.6 + warden.seed) * cs * 0.03;
    ctx.fillStyle = "rgba(0,0,0,0.45)";
    ctx.beginPath();
    ctx.ellipse(x, y + cs * 0.4, cs * 0.32, cs * 0.11, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x, y - cs * 0.52);
    ctx.quadraticCurveTo(x + cs * 0.36, y - cs * 0.2, x + cs * 0.3, y + cs * 0.34);
    ctx.lineTo(x + cs * 0.16, y + cs * 0.24);
    ctx.lineTo(x + cs * 0.05, y + cs * 0.4);
    ctx.lineTo(x - cs * 0.07, y + cs * 0.24);
    ctx.lineTo(x - cs * 0.18, y + cs * 0.38);
    ctx.lineTo(x - cs * 0.3, y + cs * 0.3);
    ctx.quadraticCurveTo(x - cs * 0.36, y - cs * 0.2, x, y - cs * 0.52);
    ctx.fillStyle = "rgba(24,20,38," + (0.55 + 0.45 * bright) + ")";
    ctx.fill();
    ctx.strokeStyle = "rgba(160,140,220," + (0.7 * bright) + ")";
    ctx.lineWidth = Math.max(1.4, cs * 0.04);
    ctx.stroke();
    const look = { north: [0, -1], south: [0, 1], east: [1, 0], west: [-1, 0] }[warden.face];
    // A hunting warden shows it: eyes flare and a mark bobs overhead,
    // so the keeper gets a fair warning to break line of scent.
    const eyeR = Math.max(1.8, cs * (warden.chasing ? 0.07 : 0.045));
    if (warden.chasing) {
      ctx.fillStyle = "rgba(255,94,77," + (0.25 * bright) + ")";
      ctx.beginPath();
      ctx.arc(x + look[0] * cs * 0.06, y - cs * 0.3, cs * 0.24, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = warden.chasing ? "#ff7a5c" : "#ff5e4d";
    ctx.beginPath();
    ctx.arc(x + look[0] * cs * 0.06 - cs * 0.09, y - cs * 0.3, eyeR, 0, Math.PI * 2);
    ctx.arc(x + look[0] * cs * 0.06 + cs * 0.09, y - cs * 0.3, eyeR, 0, Math.PI * 2);
    ctx.fill();
    if (warden.chasing) {
      ctx.font = "bold " + Math.max(13, cs * 0.42) + "px Georgia, serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillStyle = "rgba(255,122,92," + bright + ")";
      ctx.fillText("!", x, y - cs * (0.78 + Math.sin(game.now * 6 + warden.seed) * 0.05));
    }
  }
}

function drawParticlesAndFloaters(ctx, game, layout) {
  const cs = layout.cs;
  for (const p of game.particles) {
    const alpha = 1 - p.age / p.life;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = p.colour;
    ctx.beginPath();
    ctx.arc(layout.ox + (p.x + 0.5) * cs, layout.oy + (p.y + 0.5) * cs,
      Math.max(1.4, p.size * cs), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.font = "bold " + Math.max(13, cs * 0.34) + "px Georgia, serif";
  ctx.textAlign = "center";
  for (const f of game.floaters) {
    ctx.globalAlpha = 1 - f.age / f.life;
    ctx.fillStyle = f.colour;
    ctx.fillText(f.text, layout.ox + (f.x + 0.5) * cs, layout.oy + (f.y + 0.5) * cs);
  }
  ctx.globalAlpha = 1;
}

function drawTopHud(ctx, game) {
  const pal = game.level.palette;
  drawPanelBox(ctx, 18, 14, 942, 52, pal.panel, "rgba(255,217,122,0.35)");
  ctx.textBaseline = "middle";
  ctx.textAlign = "left";
  ctx.fillStyle = pal.ink;
  ctx.font = "bold 21px Georgia, serif";
  const heading = "Depth " + (game.levelIndex + 1) + " · " + game.level.name;
  ctx.fillText(heading, 36, 41);
  const headingWidth = ctx.measureText(heading).width;
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = "rgba(247,236,210,0.78)";
  ctx.fillText("— " + game.objective(), 36 + headingWidth + 16, 42);
  const stats = [
    ["TIME", formatTime(game.elapsed)],
    ["STEPS", String(game.steps)],
    ["STARS", game.starsGot + "/" + game.stars.length],
    ["SCORE", String(game.totalScore)],
  ];
  let sx = 942 - 18;
  ctx.textAlign = "right";
  for (let i = stats.length - 1; i >= 0; i--) {
    const [label, value] = stats[i];
    ctx.font = "bold 20px Georgia, serif";
    ctx.fillStyle = "#ffe6a3";
    ctx.fillText(value, sx, 36);
    ctx.font = "10px Verdana, sans-serif";
    ctx.fillStyle = "rgba(247,236,210,0.62)";
    ctx.fillText(label, sx, 55);
    sx -= Math.max(74, ctx.measureText(value).width + 42);
  }
  if (game.message && game.now < game.message.until) {
    ctx.font = "italic 16px Georgia, serif";
    const w = Math.min(880, ctx.measureText(game.message.text).width + 44);
    drawPanelBox(ctx, 18 + (942 - w) / 2, 688 - 4, w, 30, "rgba(10,12,20,0.88)", "rgba(255,217,122,0.5)");
    ctx.fillStyle = "#f7ecd2";
    ctx.textAlign = "center";
    ctx.fillText(game.message.text, 18 + 942 / 2, 700);
  }
}

function drawMinimap(ctx, game, x, y, w, h) {
  const pal = game.level.palette;
  drawPanelBox(ctx, x, y, w, h, "#141a24", "rgba(255,217,122,0.35)");
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.textAlign = "left";
  ctx.fillStyle = "rgba(247,236,210,0.75)";
  const pct = Math.round((game.exploredCount() / (game.maze.cols * game.maze.rows)) * 100);
  ctx.fillText("MAP — " + pct + "% EXPLORED", x + 12, y + 18);
  const innerX = x + 12;
  const innerY = y + 28;
  const innerW = w - 24;
  const innerH = h - 40;
  const cs = Math.min(innerW / game.maze.cols, innerH / game.maze.rows);
  const ox = innerX + (innerW - cs * game.maze.cols) / 2;
  const oy = innerY + (innerH - cs * game.maze.rows) / 2;
  ctx.fillStyle = "#0a0e16";
  ctx.fillRect(ox, oy, cs * game.maze.cols, cs * game.maze.rows);
  for (let cy = 0; cy < game.maze.rows; cy++) {
    for (let cx = 0; cx < game.maze.cols; cx++) {
      if (!game.isExplored(cx, cy)) continue;
      ctx.fillStyle = shade(pal.floorA, 1.25);
      ctx.fillRect(ox + cx * cs, oy + cy * cs, cs, cs);
    }
  }
  ctx.strokeStyle = shade(pal.wallTop, 0.95);
  ctx.lineWidth = Math.max(1, cs * 0.16);
  ctx.beginPath();
  for (let cy = 0; cy < game.maze.rows; cy++) {
    for (let cx = 0; cx < game.maze.cols; cx++) {
      if (!game.isExplored(cx, cy)) continue;
      const walls = game.maze.walls[cy * game.maze.cols + cx];
      const px = ox + cx * cs;
      const py = oy + cy * cs;
      if (walls & 1) { ctx.moveTo(px, py); ctx.lineTo(px + cs, py); }
      if (walls & 8) { ctx.moveTo(px, py); ctx.lineTo(px, py + cs); }
      if (cx === game.maze.cols - 1 && (walls & 2)) { ctx.moveTo(px + cs, py); ctx.lineTo(px + cs, py + cs); }
      if (cy === game.maze.rows - 1 && (walls & 4)) { ctx.moveTo(px, py + cs); ctx.lineTo(px + cs, py + cs); }
    }
  }
  ctx.stroke();
  const dot = (cell, colour, r) => {
    ctx.beginPath();
    ctx.arc(ox + (cell.x + 0.5) * cs, oy + (cell.y + 0.5) * cs, r, 0, Math.PI * 2);
    ctx.fillStyle = colour;
    ctx.fill();
  };
  if (game.hasCompass || game.isExplored(game.exit.x, game.exit.y)) dot(game.exit, "#39d99a", Math.max(3, cs * 0.34));
  if (!game.hasKey && (game.hasCompass || game.isExplored(game.keyCell.x, game.keyCell.y))) {
    dot(game.keyCell, "#ffd94d", Math.max(2.6, cs * 0.3));
  }
  for (const star of game.stars) {
    if (!star.taken && game.isExplored(star.x, star.y)) dot(star, "rgba(255,217,77,0.8)", Math.max(1.6, cs * 0.18));
  }
  dot({ x: game.player.px, y: game.player.py }, "#ffffff", Math.max(3, cs * 0.34));
  ctx.beginPath();
  ctx.arc(ox + (game.player.px + 0.5) * cs, oy + (game.player.py + 0.5) * cs,
    Math.max(5, cs * 0.55), 0, Math.PI * 2);
  ctx.strokeStyle = "rgba(255,217,122,0.9)";
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function drawSidePanel(ctx, game) {
  const pal = game.level.palette;
  const { x, y, w } = PANEL;
  drawPanelBox(ctx, x, y, w, PANEL.h, pal.panel, "rgba(255,217,122,0.35)");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#ffe6a3";
  ctx.font = "bold 30px Georgia, serif";
  ctx.fillText("LANTERNDEEP", x + w / 2, y + 34);
  ctx.font = "italic 13.5px Georgia, serif";
  ctx.fillStyle = "rgba(247,236,210,0.75)";
  ctx.fillText("the keeper's maze", x + w / 2, y + 60);
  drawMinimap(ctx, game, x + 14, y + 76, w - 28, 196);
  // Oil gauge: the clock you can see shrinking.
  const gx = x + 14;
  const gy = y + 288;
  ctx.textAlign = "left";
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillStyle = "rgba(247,236,210,0.8)";
  ctx.fillText("LANTERN OIL", gx, gy);
  ctx.textAlign = "right";
  ctx.fillText(Math.round(game.oil) + "%", gx + w - 28, gy);
  roundRect(ctx, gx, gy + 10, w - 28, 14, 7);
  ctx.fillStyle = "rgba(255,255,255,0.1)";
  ctx.fill();
  const oilW = (w - 28) * Math.max(0, Math.min(1, game.oil / 100));
  if (oilW > 4) {
    const grad = ctx.createLinearGradient(gx, 0, gx + w, 0);
    grad.addColorStop(0, "#ff9d3d");
    grad.addColorStop(1, "#ffd94d");
    roundRect(ctx, gx, gy + 10, oilW, 14, 7);
    ctx.fillStyle = game.oil < 22 && Math.floor(game.now * 3) % 2 === 0 ? "#ff6b5e" : grad;
    ctx.fill();
  }
  // Key and compass status.
  const statusY = gy + 52;
  drawKeyShape(ctx, gx + 16, statusY, 26, game.hasKey ? "#ffd94d" : "rgba(200,190,170,0.35)");
  ctx.textAlign = "left";
  ctx.font = "15px Georgia, serif";
  ctx.fillStyle = game.hasKey ? "#ffe6a3" : "rgba(247,236,210,0.55)";
  ctx.fillText(game.hasKey ? "Brass key — gate open" : "Brass key — not found", gx + 42, statusY);
  drawCompassShape(ctx, gx + 16, statusY + 34, 26);
  if (!game.hasCompass) {
    ctx.fillStyle = "rgba(10,14,22,0.55)";
    ctx.beginPath();
    ctx.arc(gx + 16, statusY + 34, 13, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = game.hasCompass ? "#bdefff" : "rgba(247,236,210,0.55)";
  ctx.fillText(game.hasCompass ? "Compass — needle true" : "Compass — hidden", gx + 42, statusY + 34);
  // Legend.
  const legendY = statusY + 72;
  ctx.font = "bold 12px Verdana, sans-serif";
  ctx.fillStyle = "rgba(247,236,210,0.8)";
  ctx.fillText("IN THE DARK", gx, legendY);
  const rows = [
    ["star", "Ember star  +150"],
    ["flask", "Oil flask  refills light"],
    ["trap", "Cracked stone  +5s"],
    ["warden", "Warden  steals time"],
    ["portal", "Moon gate  folds space"],
  ];
  rows.forEach(([kind, label], i) => {
    const ry = legendY + 22 + i * 24;
    if (kind === "star") drawStarShape(ctx, gx + 12, ry, 9, "#ffd94d");
    if (kind === "flask") drawFlask(ctx, gx + 12, ry, 22);
    if (kind === "trap") {
      ctx.strokeStyle = "#e6eeff";
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(gx + 2, ry - 5);
      ctx.lineTo(gx + 10, ry + 2);
      ctx.lineTo(gx + 16, ry - 4);
      ctx.lineTo(gx + 23, ry + 6);
      ctx.stroke();
    }
    if (kind === "warden") {
      ctx.beginPath();
      ctx.arc(gx + 12, ry, 9, 0, Math.PI * 2);
      ctx.fillStyle = "#241e38";
      ctx.fill();
      ctx.fillStyle = "#ff5e4d";
      ctx.beginPath();
      ctx.arc(gx + 8.5, ry - 2, 1.8, 0, Math.PI * 2);
      ctx.arc(gx + 15.5, ry - 2, 1.8, 0, Math.PI * 2);
      ctx.fill();
    }
    if (kind === "portal") {
      ctx.beginPath();
      ctx.ellipse(gx + 12, ry, 7, 10, 0.3, 0, Math.PI * 2);
      ctx.strokeStyle = "#d9a7ff";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.font = "13.5px Georgia, serif";
    ctx.fillStyle = "rgba(247,236,210,0.85)";
    ctx.fillText(label, gx + 34, ry);
  });
  // On-screen pad for mouse and touch keepers.
  const padCx = x + w / 2;
  const padCy = y + PANEL.h - 74;
  const btn = 44;
  drawButton(ctx, game, "dir-north", padCx - btn / 2, padCy - btn - 6, btn, btn, "▲", { size: 16 });
  drawButton(ctx, game, "dir-west", padCx - btn - 28, padCy - btn / 2, btn, btn, "◀", { size: 16 });
  drawButton(ctx, game, "dir-east", padCx + 28, padCy - btn / 2, btn, btn, "▶", { size: 16 });
  drawButton(ctx, game, "dir-south", padCx - btn / 2, padCy + 6, btn, btn, "▼", { size: 16 });
  ctx.font = "11.5px Verdana, sans-serif";
  ctx.fillStyle = "rgba(247,236,210,0.55)";
  ctx.textAlign = "center";
  ctx.fillText("WASD / arrows · Shift sprint · click seen ground", x + w / 2, y + PANEL.h - 14);
}

export function drawScene(ctx, game) {
  game.buttons = [];
  const pal = game.level.palette;
  const bg = ctx.createLinearGradient(0, 0, 0, 720);
  bg.addColorStop(0, "#0d1120");
  bg.addColorStop(1, "#05070d");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 1280, 720);
  // Faint dust motes over the whole scene.
  for (let i = 0; i < 70; i++) {
    const dx = cellHash(i, 7, 41) * 1280;
    const dy = cellHash(i, 13, 43) * 720;
    ctx.fillStyle = "rgba(255,230,180," + (0.04 + cellHash(i, 3, 47) * 0.07) + ")";
    ctx.fillRect(dx, dy, 1.6, 1.6);
  }
  const layout = layoutFor(game);
  ctx.save();
  if (game.shake > 0) {
    const mag = game.shake * 7;
    ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
  }
  drawMaze(ctx, game, layout);
  drawWardens(ctx, game, layout);
  drawKeeper(ctx, game, layout);
  drawParticlesAndFloaters(ctx, game, layout);
  ctx.restore();
  drawTopHud(ctx, game);
  drawSidePanel(ctx, game);
  // Soft vignette to seat the scene.
  const vig = ctx.createRadialGradient(640, 360, 420, 640, 360, 860);
  vig.addColorStop(0, "rgba(0,0,0,0)");
  vig.addColorStop(1, "rgba(0,0,0,0.42)");
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, 1280, 720);
  void pal;
}
