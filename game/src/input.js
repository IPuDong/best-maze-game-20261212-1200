// Hands on the keeper: keyboard, mouse and touch all steer the same
// lantern. Held keys are tracked as a stack so the last direction pressed
// wins and releasing it falls back to the one before.

import { screenToCell } from "./render.js";

const KEY_DIRS = {
  ArrowUp: "north", KeyW: "north",
  ArrowDown: "south", KeyS: "south",
  ArrowLeft: "west", KeyA: "west",
  ArrowRight: "east", KeyD: "east",
};

export function attachInput(canvas, game, actions) {
  const held = [];

  function refreshHeld() {
    game.heldDir = held.length > 0 ? held[held.length - 1] : null;
    if (game.heldDir) game.autoPath = [];
  }

  window.addEventListener("keydown", (event) => {
    game.audio.wake();
    const dir = KEY_DIRS[event.code];
    if (dir) {
      event.preventDefault();
      if (!held.includes(dir)) held.push(dir);
      refreshHeld();
      return;
    }
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
      game.sprinting = true;
      return;
    }
    if (event.repeat) return;
    if (event.code === "Enter" || event.code === "Space") {
      event.preventDefault();
      actions.confirm();
    } else if (event.code === "KeyP" || event.code === "Escape") {
      actions.pause();
    } else if (event.code === "KeyR") {
      actions.restart();
    } else if (event.code === "KeyM") {
      actions.mute();
    } else if (event.code === "KeyH") {
      actions.help();
    }
  });

  window.addEventListener("keyup", (event) => {
    const dir = KEY_DIRS[event.code];
    if (dir) {
      const at = held.indexOf(dir);
      if (at >= 0) held.splice(at, 1);
      refreshHeld();
    }
    if (event.code === "ShiftLeft" || event.code === "ShiftRight") {
      game.sprinting = false;
    }
  });

  function canvasPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    };
  }

  let pressStart = null;
  let padDir = null;

  canvas.addEventListener("pointerdown", (event) => {
    game.audio.wake();
    const point = canvasPoint(event);
    pressStart = point;
    const button = [...game.buttons].reverse().find((b) =>
      point.x >= b.x && point.x <= b.x + b.w && point.y >= b.y && point.y <= b.y + b.h);
    if (button) {
      if (button.id.startsWith("dir-")) {
        padDir = button.id.slice(4);
        game.heldDir = padDir;
        game.autoPath = [];
      } else {
        actions.button(button.id);
      }
      pressStart = null;
    }
  });

  canvas.addEventListener("pointerup", (event) => {
    if (padDir) {
      if (game.heldDir === padDir) game.heldDir = held.length ? held[held.length - 1] : null;
      padDir = null;
      return;
    }
    if (!pressStart) return;
    const point = canvasPoint(event);
    const dx = point.x - pressStart.x;
    const dy = point.y - pressStart.y;
    pressStart = null;
    if (game.state !== "playing") return;
    if (Math.hypot(dx, dy) > 36) {
      // A swipe is a shove in that direction.
      game.heldDir = Math.abs(dx) > Math.abs(dy)
        ? (dx > 0 ? "east" : "west")
        : (dy > 0 ? "south" : "north");
      game.autoPath = [];
      setTimeout(() => {
        if (held.length === 0) game.heldDir = null;
      }, 420);
      return;
    }
    const cell = screenToCell(game, point.x, point.y);
    if (cell) game.walkTo(cell);
  });

  canvas.addEventListener("pointercancel", () => {
    pressStart = null;
    padDir = null;
  });
}
