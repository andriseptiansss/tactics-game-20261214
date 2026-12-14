// Canvas board: painted terrain tiles, unit tokens with HP bars,
// movement / attack highlights, damage floaters and the phase banner.
import { CLASSES, COLS, ROWS } from "./config.js";
import { attackTiles, reachableTiles, unitAt } from "./board.js";
import { foes, heroes, selected } from "./state.js";

export const TILE = 84;
export const W = COLS * TILE;
export const H = ROWS * TILE;

const TILE_FILL = {
  ".": ["#7fae56", "#74a34f"],
  F: ["#4d7d45", "#45713e"],
  H: ["#a08b5a", "#96814f"],
  "~": ["#3d7ea6", "#357294"],
  "+": ["#9a8f7d", "#8d8271"],
};

function drawTile(ctx, glyph, x, y, t) {
  const px = x * TILE;
  const py = y * TILE;
  ctx.fillStyle = TILE_FILL[glyph][(x + y) % 2];
  ctx.fillRect(px, py, TILE, TILE);
  ctx.strokeStyle = "rgba(30,45,25,0.35)";
  ctx.lineWidth = 1;
  ctx.strokeRect(px + 0.5, py + 0.5, TILE - 1, TILE - 1);
  if (glyph === "F") {
    for (const [ox, oy, s] of [[24, 30, 17], [56, 24, 14], [42, 54, 19]]) {
      ctx.fillStyle = "#5d4028";
      ctx.fillRect(px + ox - 3, py + oy + s * 0.5, 6, 12);
      ctx.fillStyle = "#2e5d33";
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s);
      ctx.lineTo(px + ox - s * 0.75, py + oy + s * 0.7);
      ctx.lineTo(px + ox + s * 0.75, py + oy + s * 0.7);
      ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#3a7340";
      ctx.beginPath();
      ctx.moveTo(px + ox, py + oy - s * 1.25);
      ctx.lineTo(px + ox - s * 0.5, py + oy + s * 0.15);
      ctx.lineTo(px + ox + s * 0.5, py + oy + s * 0.15);
      ctx.closePath(); ctx.fill();
    }
  } else if (glyph === "H") {
    ctx.fillStyle = "#7d6c44";
    ctx.beginPath();
    ctx.moveTo(px + 10, py + 66); ctx.lineTo(px + 42, py + 18); ctx.lineTo(px + 74, py + 66);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e8e0cc";
    ctx.beginPath();
    ctx.moveTo(px + 34, py + 30); ctx.lineTo(px + 42, py + 18); ctx.lineTo(px + 50, py + 30);
    ctx.lineTo(px + 45, py + 26); ctx.lineTo(px + 42, py + 31); ctx.lineTo(px + 38, py + 26);
    ctx.closePath(); ctx.fill();
  } else if (glyph === "~") {
    ctx.strokeStyle = "rgba(220,245,255,0.55)";
    ctx.lineWidth = 2.4;
    for (let row = 0; row < 3; row++) {
      ctx.beginPath();
      for (let i = 0; i <= TILE; i += 8) {
        const yy = py + 18 + row * 24 + Math.sin(i / 13 + t * 2.2 + row + x) * 3;
        if (i === 0) ctx.moveTo(px + i, yy); else ctx.lineTo(px + i, yy);
      }
      ctx.stroke();
    }
  } else if (glyph === "+") {
    ctx.fillStyle = "#b5a98f";
    ctx.fillRect(px + 14, py + 22, 56, 46);
    ctx.fillStyle = "#8d8271";
    for (let i = 0; i < 4; i++) ctx.fillRect(px + 14 + i * 15, py + 12, 10, 12);
    ctx.fillStyle = "#4a3b2a";
    ctx.beginPath();
    ctx.moveTo(px + 34, py + 68); ctx.lineTo(px + 34, py + 46);
    ctx.quadraticCurveTo(px + 42, py + 36, px + 50, py + 46);
    ctx.lineTo(px + 50, py + 68); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#c0392b";
    ctx.beginPath();
    ctx.moveTo(px + 42, py + 12); ctx.lineTo(px + 58, py + 17); ctx.lineTo(px + 42, py + 22);
    ctx.closePath(); ctx.fill();
    ctx.strokeStyle = "#4a3b2a"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(px + 42, py + 10); ctx.lineTo(px + 42, py + 24); ctx.stroke();
  } else {
    ctx.fillStyle = "rgba(255,255,220,0.35)";
    for (let i = 0; i < 4; i++) {
      const gx = px + ((x * 37 + i * 23) % 70) + 6;
      const gy = py + ((y * 29 + i * 31) % 70) + 6;
      ctx.fillRect(gx, gy, 3, 3);
    }
  }
}

function drawHighlights(ctx, game, t) {
  const unit = selected(game);
  if (!unit || game.phase !== "player") return;
  if (!unit.moved) {
    for (const tile of reachableTiles(game.battle, game.units, unit)) {
      ctx.fillStyle = "rgba(92,200,232,0.38)";
      ctx.fillRect(tile.x * TILE + 3, tile.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = "rgba(180,235,255,0.8)";
      ctx.strokeRect(tile.x * TILE + 3.5, tile.y * TILE + 3.5, TILE - 7, TILE - 7);
    }
  }
  // Attackable foes pulse red; healable allies glow green for the cleric.
  const pulse = 0.55 + Math.sin(t * 6) * 0.3;
  for (const tile of attackTiles(game.battle, unit)) {
    const target = unitAt(game.units, tile.x, tile.y);
    if (!target) continue;
    if (target.side === "foe") {
      ctx.fillStyle = `rgba(232,69,44,${pulse * 0.5})`;
      ctx.fillRect(tile.x * TILE + 3, tile.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = "#ff6a4d";
      ctx.lineWidth = 3;
      ctx.strokeRect(tile.x * TILE + 4, tile.y * TILE + 4, TILE - 8, TILE - 8);
      ctx.font = "bold 20px system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("⚔️", tile.x * TILE + TILE - 16, tile.y * TILE + 24);
    } else if (CLASSES[unit.cls].heal && target.hp < target.maxHp) {
      ctx.fillStyle = "rgba(127,216,106,0.4)";
      ctx.fillRect(tile.x * TILE + 3, tile.y * TILE + 3, TILE - 6, TILE - 6);
      ctx.strokeStyle = "#7fd86a";
      ctx.lineWidth = 3;
      ctx.strokeRect(tile.x * TILE + 4, tile.y * TILE + 4, TILE - 8, TILE - 8);
    }
  }
}

function drawUnit(ctx, game, unit, t, hoverId) {
  const cx = unit.x * TILE + TILE / 2;
  const cy = unit.y * TILE + TILE / 2 - 4;
  const hero = unit.side === "hero";
  const done = hero && unit.acted && game.phase === "player";
  ctx.save();
  if (done) ctx.globalAlpha = 0.45;
  // shadow + token
  ctx.fillStyle = "rgba(0,0,0,0.3)";
  ctx.beginPath(); ctx.ellipse(cx, cy + 26, 26, 8, 0, 0, Math.PI * 2); ctx.fill();
  const grad = ctx.createRadialGradient(cx - 8, cy - 12, 6, cx, cy, 30);
  grad.addColorStop(0, hero ? "#4d7fd6" : "#d65a4d");
  grad.addColorStop(1, hero ? "#274a8f" : "#8f2f27");
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = unit.id === game.selectedId ? "#ffe9a8" : unit.id === hoverId ? "#ffffff" : "rgba(20,26,18,0.7)";
  ctx.lineWidth = unit.id === game.selectedId ? 4 : 2.4;
  ctx.beginPath(); ctx.arc(cx, cy, 27, 0, Math.PI * 2); ctx.stroke();
  if (unit.id === game.selectedId) {
    const bobY = Math.sin(t * 5) * 3;
    ctx.fillStyle = "#ffe9a8";
    ctx.beginPath();
    ctx.moveTo(cx - 9, cy - 44 + bobY); ctx.lineTo(cx + 9, cy - 44 + bobY); ctx.lineTo(cx, cy - 32 + bobY);
    ctx.closePath(); ctx.fill();
  }
  ctx.font = "30px system-ui, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText(CLASSES[unit.cls].icon, cx, cy + 1);
  ctx.textBaseline = "alphabetic";
  // name
  ctx.font = "bold 12.5px system-ui, sans-serif";
  ctx.fillStyle = "rgba(10,16,10,0.72)";
  const label = unit.name;
  const w = ctx.measureText(label).width + 10;
  ctx.beginPath(); ctx.roundRect(cx - w / 2, cy + 28, w, 17, 5); ctx.fill();
  ctx.fillStyle = "#f6f1e2";
  ctx.fillText(label, cx, cy + 41);
  // HP bar
  const frac = Math.max(0, unit.hp / unit.maxHp);
  ctx.fillStyle = "rgba(10,16,10,0.75)";
  ctx.fillRect(cx - 27, cy - 36, 54, 8);
  ctx.fillStyle = frac > 0.5 ? "#7fd86a" : frac > 0.25 ? "#f2c14e" : "#e8452c";
  ctx.fillRect(cx - 26, cy - 35, 52 * frac, 6);
  ctx.font = "bold 10.5px system-ui, sans-serif";
  ctx.fillStyle = "#fff";
  ctx.fillText(`${unit.hp}`, cx, cy - 29.5);
  ctx.restore();
}

export function drawBoard(ctx, game, t, hover, floaters) {
  ctx.clearRect(0, 0, W, H);
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) drawTile(ctx, game.battle.map[y][x], x, y, t);
  }
  drawHighlights(ctx, game, t);
  if (hover && game.phase === "player") {
    ctx.strokeStyle = "rgba(255,255,255,0.85)";
    ctx.lineWidth = 2;
    ctx.strokeRect(hover.x * TILE + 1.5, hover.y * TILE + 1.5, TILE - 3, TILE - 3);
  }
  const hoverUnit = hover ? unitAt(game.units, hover.x, hover.y) : null;
  for (const unit of game.units) {
    if (unit.hp > 0) drawUnit(ctx, game, unit, t, hoverUnit ? hoverUnit.id : null);
  }
  // damage floaters (shell supplies age in seconds)
  ctx.textAlign = "center";
  for (const f of floaters) {
    const alpha = Math.max(0, 1 - f.age / 1.15);
    ctx.globalAlpha = alpha;
    ctx.font = `bold ${f.kind === "crit" ? 25 : 21}px system-ui, sans-serif`;
    ctx.fillStyle = f.kind === "heal" ? "#7fd86a" : f.kind === "miss" ? "#dfe8ee" : f.kind === "crit" ? "#ffd94d" : "#ff8a70";
    ctx.strokeStyle = "rgba(10,14,10,0.8)";
    ctx.lineWidth = 4;
    const fx = f.x * TILE + TILE / 2;
    const fy = f.y * TILE + 22 - f.age * 34;
    ctx.strokeText(f.text, fx, fy);
    ctx.fillText(f.text, fx, fy);
  }
  ctx.globalAlpha = 1;
  // phase banner
  const banner = game.phase === "enemy" ? "🔥 ENEMY PHASE"
    : game.phase === "won" ? "🏆 VICTORY!"
    : game.phase === "lost" ? "💀 DEFEAT"
    : null;
  if (banner) {
    ctx.fillStyle = game.phase === "won" ? "rgba(46,92,40,0.88)" : "rgba(110,34,26,0.88)";
    ctx.beginPath(); ctx.roundRect(W / 2 - 190, 14, 380, 54, 13); ctx.fill();
    ctx.strokeStyle = "#ffe9a8"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.roundRect(W / 2 - 190, 14, 380, 54, 13); ctx.stroke();
    ctx.fillStyle = "#fff6e0";
    ctx.font = "bold 29px system-ui, sans-serif";
    ctx.fillText(banner, W / 2, 51);
  }
  // army counts, top corners
  ctx.font = "bold 16px system-ui, sans-serif";
  ctx.fillStyle = "rgba(10,16,10,0.7)";
  ctx.beginPath(); ctx.roundRect(8, 8, 128, 30, 8); ctx.fill();
  ctx.beginPath(); ctx.roundRect(W - 136, 8, 128, 30, 8); ctx.fill();
  ctx.fillStyle = "#bcd6ff";
  ctx.textAlign = "left";
  ctx.fillText(`🛡️ Heroes ${heroes(game).length}`, 18, 29);
  ctx.fillStyle = "#ffc4b8";
  ctx.textAlign = "right";
  ctx.fillText(`👹 Foes ${foes(game).length}`, W - 18, 29);
}
