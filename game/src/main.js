// Shell: click handling (select / move / attack / heal), the animated
// enemy phase, HUD panel, battle log and ?shot= screenshot staging.
import { CLASSES, TERRAIN, battleFor } from "./config.js";
import { inRange, reachableTiles, terrainAt, unitAt } from "./board.js";
import {
  aiStep, allHeroesActed, attack, endPlayerTurn, foes, healAlly, heroes,
  moveUnit, newGame, selectUnit, selected, stageShot, waitUnit,
} from "./state.js";
import { H, W, drawBoard } from "./render.js";
import { bindInput } from "./input.js";
import { playEvent } from "./audio.js";

const params = new URLSearchParams(location.search);
const seed = Number(params.get("seed")) || 20261214;
const startLevel = Math.min(3, Math.max(1, Number(params.get("battle")) || 1));
let game = newGame(seed, startLevel);
let totalScore = 0;
let hover = null;
let floaters = [];
let aiTimer = 0;
const shot = params.get("shot");
if (shot) {
  stageShot(game, shot);
  if (shot === "cover" || shot === "enemy") {
    floaters = [
      { x: 6, y: 3, text: "-7", kind: "hit", age: 0.25 },
      { x: 4, y: 3, text: "-6", kind: "hit", age: 0.55 },
    ];
  }
}

const canvas = document.getElementById("board");
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext("2d");
const els = {};
for (const id of ["message", "stats", "card", "log", "endbtn", "waitbtn", "nextbtn"]) {
  els[id] = document.getElementById(id);
}

function drainEvents() {
  for (const kind of game.events.splice(0)) playEvent(kind);
  for (const f of game.floaters.splice(0)) floaters.push({ ...f, age: 0 });
}

function unitCard(unit) {
  if (!unit) return "<p class='dim'>Click a blue hero to select them. Blue tiles = move, red foes = attack.</p>";
  const cls = CLASSES[unit.cls];
  const terrain = terrainAt(game.battle, unit.x, unit.y);
  return `<div class="cardhead">${cls.icon} <b>${unit.name}</b> · ${cls.name} ${unit.side === "hero" ? "🛡️" : "👹"}</div>` +
    `<div class="cardgrid">` +
    `<span>❤️ ${unit.hp}/${unit.maxHp}</span><span>⚔️ ATK ${cls.atk}</span>` +
    `<span>🛡️ DEF ${cls.def}</span><span>👣 Move ${cls.move}</span>` +
    `<span>🎯 Range ${cls.range[0]}–${cls.range[1]}</span><span>💥 Crit ${Math.round(cls.crit * 100)}%</span>` +
    `</div><p class="dim">${cls.blurb}. Standing on ${terrain.name}: ${terrain.blurb}.` +
    `${unit.side === "hero" ? (unit.acted ? " Already acted." : unit.moved ? " Moved — now attack, heal or wait (W)." : " Click a blue tile to move.") : ""}</p>`;
}

function refreshPanel() {
  const unit = selected(game);
  const hoverUnit = hover ? unitAt(game.units, hover.x, hover.y) : null;
  els.card.innerHTML = unitCard(unit || hoverUnit);
  els.stats.innerHTML = [
    ["⚔️ Battle", `${game.level} · ${game.battle.name}`],
    ["🔄 Round", game.round],
    ["⭐ Score", totalScore + game.score],
    ["🛡️ Heroes", `${heroes(game).length} standing`],
    ["👹 Foes", `${foes(game).length} left`],
    ["🏹 Phase", game.phase === "player" ? "Your move" : game.phase === "enemy" ? "Enemy phase…" : game.phase],
  ].map(([k, v]) => `<div class="stat"><span>${k}</span><b>${v}</b></div>`).join("");
  els.log.innerHTML = game.log.slice(-9).map((line) => `<div>${line}</div>`).join("");
  els.log.scrollTop = els.log.scrollHeight;
  els.endbtn.disabled = game.phase !== "player";
  els.waitbtn.disabled = !(game.phase === "player" && unit);
  els.nextbtn.style.display = game.phase === "won" ? "block" : "none";
  els.nextbtn.textContent = game.level < 3 ? `▶ Next battle: ${battleFor(game.level + 1).name} (N)` : "▶ Play again — battle 1 (N)";
  els.message.textContent =
    game.phase === "won" ? `🏆 ${game.battle.name} is yours! Score ${totalScore + game.score}.`
    : game.phase === "lost" ? "💀 The banner falls. Press R to retry this battle."
    : game.phase === "enemy" ? "🔥 Enemy phase — hold the line!"
    : unit ? `${CLASSES[unit.cls].icon} ${unit.name} selected — ${unit.moved ? "click a red foe to attack" : "click a blue tile to move, or a red foe to attack"}.`
    : allHeroesActed(game) ? "All heroes acted — press Enter / End Turn."
    : "Select a hero (blue). Forest hides you, hills extend archers, forts heal.";
}

function afterAction() {
  drainEvents();
  refreshPanel();
  if (game.phase === "player" && allHeroesActed(game)) {
    setTimeout(() => { if (game.phase === "player") { endPlayerTurn(game); afterAction(); } }, 650);
  }
}

function clickTile(x, y) {
  if (shot || game.phase !== "player") return;
  const clicked = unitAt(game.units, x, y);
  const unit = selected(game);
  if (unit && clicked && clicked.side === "foe" && inRange(game.battle, unit, clicked)) {
    attack(game, unit, clicked);
    return afterAction();
  }
  if (unit && clicked && clicked.side === "hero" && CLASSES[unit.cls].heal && clicked !== unit) {
    if (healAlly(game, unit, clicked)) return afterAction();
  }
  if (clicked && clicked.side === "hero" && !clicked.acted) {
    selectUnit(game, clicked);
    return afterAction();
  }
  if (unit && !unit.moved) {
    const tile = reachableTiles(game.battle, game.units, unit).find((t) => t.x === x && t.y === y);
    if (tile && (x !== unit.x || y !== unit.y)) {
      moveUnit(game, unit, x, y);
      return afterAction();
    }
  }
  if (unit && clicked === unit) {
    waitUnit(game, unit);
    return afterAction();
  }
  refreshPanel();
}

function doEndTurn() {
  if (shot) return;
  if (endPlayerTurn(game)) afterAction();
}
function doWait() {
  const unit = selected(game);
  if (unit && waitUnit(game, unit)) afterAction();
}
function doRestart() {
  game = newGame(seed, game.level);
  floaters = [];
  afterAction();
}
function doNextBattle() {
  if (game.phase !== "won") return;
  totalScore += game.score;
  const next = game.level < 3 ? game.level + 1 : 1;
  if (next === 1) totalScore = 0;
  game = newGame(seed, next);
  floaters = [];
  afterAction();
}

bindInput(canvas, {
  hover: (tile) => { hover = tile; if (!shot) refreshPanel(); },
  tile: clickTile,
  endTurn: doEndTurn,
  wait: doWait,
  deselect: () => { game.selectedId = null; refreshPanel(); },
  restart: doRestart,
  nextBattle: doNextBattle,
});
els.endbtn.addEventListener("click", doEndTurn);
els.waitbtn.addEventListener("click", doWait);
els.nextbtn.addEventListener("click", doNextBattle);
document.getElementById("restartbtn").addEventListener("click", doRestart);

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) {
    for (const f of floaters) f.age += dt;
    floaters = floaters.filter((f) => f.age < 1.15);
    if (game.phase === "enemy") {
      aiTimer += dt;
      if (aiTimer > 0.72) {
        aiTimer = 0;
        aiStep(game);
        afterAction();
      }
    }
  }
  drawBoard(ctx, game, shot ? 9.25 : now / 1000, shot ? null : hover, floaters);
  requestAnimationFrame(frame);
}
refreshPanel();
requestAnimationFrame(frame);

// Terrain legend is static text in index.html; TERRAIN imported for the card.
void TERRAIN;
