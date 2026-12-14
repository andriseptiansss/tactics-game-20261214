// Ember Banner rules: select -> move -> attack/heal/wait, counterattacks,
// terrain defence and evasion, fort healing, the enemy AI phase, and
// win/lose across three battles. Pure logic; the shell animates it and
// the headless bot fights whole battles through these same calls.
import { CLASSES, HEROES, battleFor } from "./config.js";
import { dist, inRange, reachableTiles, terrainAt } from "./board.js";
import { makeRng } from "./random.js";

let nextId = 1;
function makeUnit(spec, side, level) {
  const cls = CLASSES[spec.cls];
  const bonus = side === "foe" ? (level - 1) * 2 : (level - 1) * 3;
  return {
    id: nextId++,
    cls: spec.cls,
    name: spec.name,
    side,
    x: spec.x,
    y: spec.y,
    maxHp: cls.hp + bonus,
    hp: cls.hp + bonus,
    moved: false,
    acted: false,
  };
}

export function newGame(seed = 20261214, level = 1) {
  nextId = 1;
  const battle = battleFor(level);
  const game = {
    rng: makeRng(seed + level * 7919),
    seed,
    level,
    battle,
    units: [
      ...HEROES.map((h) => makeUnit(h, "hero", level)),
      ...battle.foes.map((f) => makeUnit(f, "foe", level)),
    ],
    phase: "player", // player | enemy | won | lost
    round: 1,
    selectedId: null,
    score: 0,
    kills: 0,
    log: [`⚔️ Battle ${level}: ${battle.name}. Select a hero (blue).`],
    events: [],
    floaters: [], // {x, y, text, kind} damage numbers for the shell
    aiQueue: [],
  };
  return game;
}

export const heroes = (g) => g.units.filter((u) => u.side === "hero" && u.hp > 0);
export const foes = (g) => g.units.filter((u) => u.side === "foe" && u.hp > 0);
export const byId = (g, id) => g.units.find((u) => u.id === id) || null;
export const selected = (g) => byId(g, g.selectedId);

function log(g, text) {
  g.log.push(text);
  if (g.log.length > 40) g.log.shift();
}

function checkEnd(g) {
  if (g.phase === "won" || g.phase === "lost") return true;
  if (foes(g).length === 0) {
    g.phase = "won";
    const bonus = heroes(g).reduce((s, u) => s + u.hp, 0) * 5 + Math.max(0, 12 - g.round) * 40;
    g.score += bonus;
    log(g, `🏆 Victory in ${g.round} rounds! Survival bonus +${bonus}.`);
    g.events.push("win");
    return true;
  }
  if (heroes(g).length === 0) {
    g.phase = "lost";
    log(g, "💀 The banner falls… Press R to try the battle again.");
    g.events.push("lose");
    return true;
  }
  return false;
}

export function selectUnit(g, unit) {
  if (g.phase !== "player" || !unit || unit.side !== "hero" || unit.hp <= 0 || unit.acted) return false;
  g.selectedId = unit.id;
  g.events.push("select");
  return true;
}

export function moveUnit(g, unit, x, y) {
  if (unit.moved || unit.acted) return false;
  const tile = reachableTiles(g.battle, g.units, unit).find((t) => t.x === x && t.y === y);
  if (!tile) return false;
  unit.x = x;
  unit.y = y;
  unit.moved = true;
  g.events.push("move");
  return true;
}

function strike(g, attacker, defender, isCounter) {
  const aCls = CLASSES[attacker.cls];
  const dCls = CLASSES[defender.cls];
  const terrain = terrainAt(g.battle, defender.x, defender.y);
  if (g.rng() < terrain.evade) {
    g.floaters.push({ x: defender.x, y: defender.y, text: "MISS", kind: "miss" });
    log(g, `${attacker.name} ${isCounter ? "counters" : "attacks"} ${defender.name} — dodged in the forest!`);
    g.events.push("miss");
    return;
  }
  const crit = g.rng() < aCls.crit;
  const variance = Math.floor(g.rng() * 3); // 0..2
  let dmg = Math.max(1, aCls.atk - dCls.def - terrain.def + variance);
  if (crit) dmg = Math.round(dmg * 1.6);
  defender.hp = Math.max(0, defender.hp - dmg);
  g.floaters.push({ x: defender.x, y: defender.y, text: crit ? `CRIT ${dmg}` : `-${dmg}`, kind: crit ? "crit" : "hit" });
  log(g, `${aCls.icon} ${attacker.name} ${isCounter ? "counters" : "hits"} ${defender.name} for ${dmg}${crit ? " (crit!)" : ""}${defender.hp === 0 ? " — slain!" : ` (${defender.hp} HP left)`}.`);
  g.events.push(crit ? "crit" : "hit");
  if (defender.hp === 0 && defender.side === "foe") {
    g.kills += 1;
    g.score += 100;
  }
}

export function attack(g, attacker, defender) {
  if (attacker.acted || defender.hp <= 0 || attacker.side === defender.side) return false;
  if (!inRange(g.battle, attacker, defender)) return false;
  attacker.acted = true;
  attacker.moved = true;
  strike(g, attacker, defender, false);
  // Counterattack if the defender survives and can reach the attacker.
  if (defender.hp > 0 && inRange(g.battle, defender, attacker)) {
    strike(g, defender, attacker, true);
  }
  if (g.selectedId === attacker.id) g.selectedId = null;
  checkEnd(g);
  return true;
}

export function healAlly(g, cleric, ally) {
  const cls = CLASSES[cleric.cls];
  if (!cls.heal || cleric.acted || ally.side !== cleric.side || ally.hp <= 0) return false;
  if (dist(cleric, ally) > 2 || ally.hp >= ally.maxHp) return false;
  const amount = Math.min(cls.heal, ally.maxHp - ally.hp);
  ally.hp += amount;
  cleric.acted = true;
  cleric.moved = true;
  g.floaters.push({ x: ally.x, y: ally.y, text: `+${amount}`, kind: "heal" });
  log(g, `✨ ${cleric.name} heals ${ally.name} for ${amount} (${ally.hp}/${ally.maxHp} HP).`);
  g.events.push("heal");
  if (g.selectedId === cleric.id) g.selectedId = null;
  return true;
}

export function waitUnit(g, unit) {
  if (unit.acted) return false;
  unit.acted = true;
  unit.moved = true;
  log(g, `${unit.name} waits${g.battle.map[unit.y][unit.x] === "+" ? " on the fort" : ""}.`);
  if (g.selectedId === unit.id) g.selectedId = null;
  return true;
}

function fortHeal(g, side) {
  for (const u of g.units) {
    if (u.side === side && u.hp > 0 && g.battle.map[u.y][u.x] === "+" && u.hp < u.maxHp) {
      const amount = Math.min(3, u.maxHp - u.hp);
      u.hp += amount;
      g.floaters.push({ x: u.x, y: u.y, text: `+${amount}`, kind: "heal" });
      log(g, `🏰 ${u.name} recovers ${amount} HP on the fort.`);
    }
  }
}

export function endPlayerTurn(g) {
  if (g.phase !== "player") return false;
  for (const u of heroes(g)) { u.acted = true; u.moved = true; }
  g.selectedId = null;
  fortHeal(g, "hero");
  g.phase = "enemy";
  g.aiQueue = foes(g).map((u) => u.id);
  log(g, `— Enemy phase (round ${g.round}) —`);
  g.events.push("phase");
  return true;
}

// One enemy activation: pick the move+attack that deals the most expected
// damage (kills first, heroes' cleric/archer preferred), else advance on
// the nearest hero. Returns false when the enemy phase is over.
export function aiStep(g) {
  if (g.phase !== "enemy") return false;
  while (g.aiQueue.length) {
    const foe = byId(g, g.aiQueue.shift());
    if (!foe || foe.hp <= 0) continue;
    const cls = CLASSES[foe.cls];
    const tiles = reachableTiles(g.battle, g.units, foe);
    let best = null;
    for (const tile of tiles) {
      const probe = { ...foe, x: tile.x, y: tile.y };
      for (const hero of heroes(g)) {
        if (!inRange(g.battle, probe, hero)) continue;
        const terrain = terrainAt(g.battle, hero.x, hero.y);
        const expected = Math.max(1, cls.atk - CLASSES[hero.cls].def - terrain.def + 1) * (1 - terrain.evade);
        const killBonus = expected >= hero.hp ? 50 : 0;
        const preyBonus = hero.cls === "cleric" || hero.cls === "mage" ? 4 : hero.cls === "archer" ? 2 : 0;
        const counterRisk = inRange(g.battle, hero, probe) ? Math.max(1, CLASSES[hero.cls].atk - cls.def) * 0.5 : 0;
        const value = expected + killBonus + preyBonus - counterRisk - tile.cost * 0.1;
        if (!best || value > best.value) best = { value, tile, hero };
      }
    }
    if (best) {
      foe.x = best.tile.x;
      foe.y = best.tile.y;
      foe.moved = true;
      attack(g, foe, best.hero);
    } else {
      // Advance toward the nearest hero, preferring defensive ground.
      let bestTile = { x: foe.x, y: foe.y };
      let bestScore = Infinity;
      for (const tile of tiles) {
        const nearest = Math.min(...heroes(g).map((h) => Math.abs(h.x - tile.x) + Math.abs(h.y - tile.y)));
        const terrain = terrainAt(g.battle, tile.x, tile.y);
        const score = nearest - terrain.def * 0.6 - terrain.evade;
        if (score < bestScore) { bestScore = score; bestTile = tile; }
      }
      foe.x = bestTile.x;
      foe.y = bestTile.y;
      foe.moved = true;
      foe.acted = true;
      log(g, `${cls.icon} ${foe.name} advances.`);
      g.events.push("move");
    }
    if (checkEnd(g)) return false;
    return true;
  }
  // Enemy phase done: refresh heroes for the next round.
  fortHeal(g, "foe");
  g.round += 1;
  g.phase = "player";
  for (const u of heroes(g)) { u.moved = false; u.acted = false; }
  for (const u of foes(g)) { u.moved = false; u.acted = false; }
  log(g, `— Round ${g.round}: your move —`);
  g.events.push("phase");
  return false;
}

export function allHeroesActed(g) {
  return heroes(g).every((u) => u.acted);
}

// Deterministic staging for screenshots via ?shot=.
export function stageShot(g, shot) {
  g.score = 420;
  g.kills = 2;
  if (shot === "start") {
    g.score = 0; g.kills = 0;
    return g;
  }
  // Mid-battle: some wounds, two foes down, archer selected on a hill.
  const byName = (n) => g.units.find((u) => u.name === n);
  byName("Bram").hp = 19; byName("Bram").x = 4; byName("Bram").y = 3;
  byName("Syl").x = 3; byName("Syl").y = 3;
  byName("Odo").x = 2; byName("Odo").y = 4;
  byName("Mira").x = 3; byName("Mira").y = 5; byName("Mira").hp = 15;
  byName("Fenn").x = 5; byName("Fenn").y = 2; byName("Fenn").hp = 14;
  const foeList = foes(g);
  foeList[0].hp = 0;
  if (foeList[1]) { foeList[1].hp = 13; foeList[1].x = 6; foeList[1].y = 3; }
  if (foeList[2]) { foeList[2].x = 7; foeList[2].y = 4; }
  if (foeList[3]) { foeList[3].hp = 9; foeList[3].x = 6; foeList[3].y = 5; }
  g.round = 4;
  g.log = [
    "🗡️ Fenn crits Snap for 11 — slain!",
    "👹 Boulder hits Bram for 6 (19 HP left).",
    "🏹 Syl hits Boulder for 7 (13 HP left).",
    "— Round 4: your move —",
  ];
  if (shot === "enemy") {
    g.phase = "enemy";
    g.aiQueue = foes(g).map((u) => u.id);
    g.log.push("— Enemy phase (round 4) —");
  } else if (shot === "victory") {
    for (const f of foes(g)) f.hp = 0;
    g.kills = g.battle.foes.length;
    g.score = 980;
    g.phase = "won";
    g.log.push("🏆 Victory in 6 rounds! Survival bonus +480.");
  } else {
    selectUnit(g, byName("Syl"));
  }
  return g;
}
