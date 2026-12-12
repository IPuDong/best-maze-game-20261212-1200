// Full-screen moments: the title, the pause, the reckoning after each
// depth, and the dawn at the end of the fifth. Each is drawn over the
// live maze so the game never disappears behind a menu.

import { LEVELS } from "./levels.js";
import { formatTime } from "./game.js";
import { drawPanelBox, drawButton, drawStarShape, drawKeyShape } from "./render.js";

function dim(ctx, alpha) {
  ctx.fillStyle = "rgba(4,6,12," + alpha + ")";
  ctx.fillRect(0, 0, 1280, 720);
}

function centred(ctx, text, y, font, colour) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(text, 640, y);
}

export function drawTitle(ctx, game) {
  dim(ctx, 0.58);
  drawPanelBox(ctx, 240, 58, 800, 604, "rgba(13,17,28,0.94)", "rgba(255,217,122,0.55)");
  // A lantern sigil above the name.
  const cx = 640;
  const cy = 132;
  const glow = ctx.createRadialGradient(cx, cy, 4, cx, cy, 120);
  glow.addColorStop(0, "rgba(255,214,130,0.55)");
  glow.addColorStop(1, "rgba(255,214,130,0)");
  ctx.fillStyle = glow;
  ctx.fillRect(cx - 130, cy - 130, 260, 260);
  ctx.strokeStyle = "#c9a24d";
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(cx, cy - 34, 13, Math.PI, 0);
  ctx.stroke();
  ctx.fillStyle = "#3a2c14";
  ctx.fillRect(cx - 20, cy - 22, 40, 56);
  ctx.strokeRect(cx - 20, cy - 22, 40, 56);
  ctx.beginPath();
  ctx.ellipse(cx, cy + 6, 9, 17, 0, 0, Math.PI * 2);
  ctx.fillStyle = "#ffe9a8";
  ctx.fill();
  centred(ctx, "LANTERNDEEP", 212, "bold 64px Georgia, serif", "#ffe6a3");
  centred(ctx, "the keeper's maze", 254, "italic 22px Georgia, serif", "rgba(247,236,210,0.85)");
  centred(ctx, "Five depths of stone. One brass key in each. Oil that never lasts quite long enough.",
    292, "17px Georgia, serif", "rgba(247,236,210,0.92)");
  const rows = [
    ["Move", "WASD or arrow keys — or click ground your lantern has shown"],
    ["Sprint", "Hold Shift: faster feet, thirstier flame"],
    ["Explore", "The map fills as you walk; ember stars are worth 150 each"],
    ["Beware", "Cracked stone costs time. Wardens steal time and oil"],
  ];
  rows.forEach(([label, text], i) => {
    const y = 336 + i * 34;
    ctx.font = "bold 16px Georgia, serif";
    ctx.fillStyle = "#ffd97a";
    ctx.textAlign = "right";
    ctx.fillText(label, 470, y);
    ctx.font = "16px Georgia, serif";
    ctx.fillStyle = "rgba(247,236,210,0.92)";
    ctx.textAlign = "left";
    ctx.fillText(text, 492, y);
  });
  // Depth cards double as a level select for returning keepers.
  LEVELS.forEach((level, i) => {
    const x = 292 + i * 142;
    const y = 486;
    game.buttons.push({ id: "level-" + i, x, y, w: 128, h: 74 });
    drawPanelBox(ctx, x, y, 128, 74, level.palette.panel, "rgba(255,217,122,0.4)");
    ctx.textAlign = "center";
    ctx.fillStyle = level.palette.accent;
    ctx.font = "bold 21px Georgia, serif";
    ctx.fillText(String(i + 1), x + 64, y + 24);
    ctx.font = "12.5px Georgia, serif";
    ctx.fillStyle = "rgba(247,236,210,0.9)";
    const words = level.name.split(" ");
    ctx.fillText(words.slice(0, 2).join(" "), x + 64, y + 46);
    ctx.fillText(words.slice(2).join(" ") || (level.cols + "×" + level.rows), x + 64, y + 63);
  });
  drawButton(ctx, game, "start", 520, 584, 240, 52, "Light the lantern", { primary: true, bold: true, size: 20 });
  centred(ctx, "Enter also starts · M mutes · P pauses · R restarts a depth",
    652, "13px Verdana, sans-serif", "rgba(247,236,210,0.55)");
}

export function drawPaused(ctx, game) {
  dim(ctx, 0.55);
  drawPanelBox(ctx, 440, 216, 400, 288, "rgba(13,17,28,0.95)", "rgba(255,217,122,0.55)");
  centred(ctx, "The flame holds its breath", 272, "bold 27px Georgia, serif", "#ffe6a3");
  centred(ctx, game.level.name + " · " + formatTime(game.elapsed) + " · " + game.steps + " steps",
    310, "16px Georgia, serif", "rgba(247,236,210,0.85)");
  drawButton(ctx, game, "resume", 540, 344, 200, 46, "Keep walking", { primary: true, bold: true });
  drawButton(ctx, game, "restart", 540, 402, 200, 42, "Restart depth");
  drawButton(ctx, game, "title", 540, 452, 200, 42, "Back to title");
}

export function drawHelp(ctx, game) {
  dim(ctx, 0.6);
  drawPanelBox(ctx, 330, 120, 620, 480, "rgba(13,17,28,0.96)", "rgba(255,217,122,0.55)");
  centred(ctx, "A keeper's notes", 168, "bold 32px Georgia, serif", "#ffe6a3");
  const lines = [
    "Every depth hides one brass key and one locked gate.",
    "Your lantern burns oil as you walk; flasks refill it.",
    "Dim light means a small world — sprint only when it matters.",
    "Ember stars: +150 each. The compass marks key and gate.",
    "Cracked stone: +5 seconds and a spill of oil.",
    "Wardens hunt by scent when you are near. A touch costs",
    "10 seconds and a spill of oil, then it drifts home.",
    "Moon gates (depth 3+) fold two far corners together.",
    "Score loves a fast, star-rich, untouched run.",
    "",
    "WASD / arrows move · Shift sprints · click seen ground",
    "to walk there · swipe or use the pad on touch screens.",
  ];
  lines.forEach((line, i) => {
    centred(ctx, line, 216 + i * 27, "16.5px Georgia, serif", "rgba(247,236,210,0.92)");
  });
  drawButton(ctx, game, "resume", 540, 532, 200, 46, "Back", { primary: true, bold: true });
}

function scoreRows(game) {
  const s = game.levelScore;
  if (!s) return [];
  return [
    ["Depth cleared", s.base],
    ["Ember stars × " + game.starsGot, s.starBonus],
    ["Under par (" + formatTime(game.level.par) + ")", s.timeBonus],
    ["Untouched by wardens", s.cleanBonus],
    ["Steps × " + game.steps, -s.stepCost],
    ["Warden hits × " + game.hits, -s.hitCost],
  ].filter(([, v]) => v !== 0);
}

export function drawLevelClear(ctx, game) {
  dim(ctx, 0.5);
  drawPanelBox(ctx, 390, 108, 500, 504, "rgba(13,17,28,0.95)", "rgba(255,217,122,0.6)");
  drawStarShape(ctx, 640, 168, 26, "#ffd94d");
  centred(ctx, game.level.name + " cleared", 220, "bold 34px Georgia, serif", "#ffe6a3");
  centred(ctx, formatTime(game.elapsed) + " · " + game.steps + " steps · " +
    game.starsGot + "/" + game.stars.length + " stars · oil " + Math.round(game.oil) + "%",
    256, "16.5px Georgia, serif", "rgba(247,236,210,0.88)");
  let y = 302;
  for (const [label, value] of scoreRows(game)) {
    ctx.font = "16.5px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(247,236,210,0.9)";
    ctx.fillText(label, 470, y);
    ctx.textAlign = "right";
    ctx.fillStyle = value >= 0 ? "#b7f0c9" : "#ffab9d";
    ctx.fillText((value >= 0 ? "+" : "") + value, 810, y);
    y += 30;
  }
  ctx.strokeStyle = "rgba(255,217,122,0.4)";
  ctx.beginPath();
  ctx.moveTo(470, y - 8);
  ctx.lineTo(810, y - 8);
  ctx.stroke();
  centred(ctx, "Depth score  " + game.levelScore.total, y + 22, "bold 25px Georgia, serif", "#ffe6a3");
  centred(ctx, "Running total  " + game.totalScore, y + 56, "17px Georgia, serif", "rgba(247,236,210,0.85)");
  drawButton(ctx, game, "next", 520, 540, 240, 50,
    "Descend to depth " + (game.levelIndex + 2), { primary: true, bold: true, size: 18 });
}

export function drawVictory(ctx, game) {
  dim(ctx, 0.45);
  drawPanelBox(ctx, 360, 84, 560, 552, "rgba(13,17,28,0.96)", "rgba(255,217,122,0.65)");
  drawKeyShape(ctx, 640, 148, 54, "#ffd94d");
  centred(ctx, "DAWN, AT LAST", 212, "bold 44px Georgia, serif", "#ffe6a3");
  centred(ctx, "All five depths walked. The lantern can rest.", 250,
    "italic 17px Georgia, serif", "rgba(247,236,210,0.88)");
  const rows = [
    ["Total time", formatTime(game.totalTime)],
    ["Total steps", String(game.totalSteps)],
    ["Ember stars", String(game.totalStars) + " / 45"],
    ["Warden hits", String(game.totalHits)],
    ["Final depth score", String(game.levelScore ? game.levelScore.total : 0)],
  ];
  rows.forEach(([label, value], i) => {
    const y = 302 + i * 36;
    ctx.font = "17px Georgia, serif";
    ctx.textAlign = "left";
    ctx.fillStyle = "rgba(247,236,210,0.9)";
    ctx.fillText(label, 470, y);
    ctx.textAlign = "right";
    ctx.fillStyle = "#ffe6a3";
    ctx.font = "bold 18px Georgia, serif";
    ctx.fillText(value, 810, y);
  });
  centred(ctx, "TOTAL  " + game.totalScore, 502, "bold 34px Georgia, serif", "#ffd94d");
  centred(ctx, game.grade(), 540, "bold 20px Georgia, serif", "#b7f0c9");
  drawButton(ctx, game, "again", 520, 570, 240, 50, "Walk it again", { primary: true, bold: true, size: 18 });
}
