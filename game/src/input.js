// Mouse/touch tile picking plus keyboard shortcuts: Enter ends the
// turn, W waits with the selected hero, Esc deselects, R restarts.
import { TILE } from "./render.js";
import { COLS, ROWS } from "./config.js";

export function tileFromEvent(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  const x = Math.floor(((event.clientX - rect.left) / rect.width) * COLS);
  const y = Math.floor(((event.clientY - rect.top) / rect.height) * ROWS);
  if (x < 0 || y < 0 || x >= COLS || y >= ROWS) return null;
  return { x, y, px: x * TILE, py: y * TILE };
}

export function bindInput(canvas, handlers) {
  canvas.addEventListener("pointermove", (event) => handlers.hover(tileFromEvent(canvas, event)));
  canvas.addEventListener("pointerleave", () => handlers.hover(null));
  canvas.addEventListener("pointerdown", (event) => {
    event.preventDefault();
    const tile = tileFromEvent(canvas, event);
    if (tile) handlers.tile(tile.x, tile.y);
  });
  window.addEventListener("keydown", (event) => {
    if (event.repeat) return;
    const key = event.key;
    if (key === "Enter" || key === " ") { event.preventDefault(); handlers.endTurn(); }
    else if (key === "w" || key === "W") handlers.wait();
    else if (key === "Escape") handlers.deselect();
    else if (key === "r" || key === "R") handlers.restart();
    else if (key === "n" || key === "N") handlers.nextBattle();
  });
}
