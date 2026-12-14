// Grid helpers: terrain lookup, Dijkstra movement range over terrain
// costs, Manhattan attack range (archers gain +1 from a hill).
import { CLASSES, COLS, ROWS, TERRAIN } from "./config.js";

export const key = (x, y) => `${x},${y}`;
export const inBounds = (x, y) => x >= 0 && y >= 0 && x < COLS && y < ROWS;
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);

export function terrainAt(battle, x, y) {
  return TERRAIN[battle.map[y][x]] || TERRAIN["."];
}

export function unitAt(units, x, y) {
  return units.find((u) => u.hp > 0 && u.x === x && u.y === y) || null;
}

// Every tile the unit can end its move on, with the cheapest cost.
// Enemies block passage; allies can be passed but not stacked on.
export function reachableTiles(battle, units, unit) {
  const cls = CLASSES[unit.cls];
  const best = new Map([[key(unit.x, unit.y), 0]]);
  const queue = [{ x: unit.x, y: unit.y, cost: 0 }];
  while (queue.length) {
    queue.sort((a, b) => a.cost - b.cost);
    const cur = queue.shift();
    if (cur.cost > best.get(key(cur.x, cur.y))) continue;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const x = cur.x + dx;
      const y = cur.y + dy;
      if (!inBounds(x, y)) continue;
      const terrain = terrainAt(battle, x, y);
      if (terrain.move > 50) continue;
      const occupant = unitAt(units, x, y);
      if (occupant && occupant.side !== unit.side) continue;
      const cost = cur.cost + terrain.move;
      if (cost > cls.move) continue;
      if (cost < (best.get(key(x, y)) ?? Infinity)) {
        best.set(key(x, y), cost);
        queue.push({ x, y, cost });
      }
    }
  }
  const tiles = [];
  for (const [k, cost] of best) {
    const [x, y] = k.split(",").map(Number);
    const occupant = unitAt(units, x, y);
    if (occupant && occupant !== unit) continue;
    tiles.push({ x, y, cost });
  }
  return tiles;
}

export function attackRange(battle, unit) {
  const cls = CLASSES[unit.cls];
  let max = cls.range[1];
  if (unit.cls === "archer" && battle.map[unit.y][unit.x] === "H") max += 1;
  return [cls.range[0], max];
}

export function inRange(battle, unit, target) {
  const [min, max] = attackRange(battle, unit);
  const d = dist(unit, target);
  return d >= min && d <= max;
}

// Tiles a unit could attack from its current square (for highlights).
export function attackTiles(battle, unit) {
  const [min, max] = attackRange(battle, unit);
  const tiles = [];
  for (let y = 0; y < ROWS; y++) {
    for (let x = 0; x < COLS; x++) {
      const d = Math.abs(x - unit.x) + Math.abs(y - unit.y);
      if (d >= min && d <= max) tiles.push({ x, y });
    }
  }
  return tiles;
}
