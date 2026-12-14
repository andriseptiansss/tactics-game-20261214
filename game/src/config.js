// Ember Banner data: unit classes, terrain and the three battle maps.
// Map glyphs: . plain, F forest, H hill, ~ water, + fort.

export const COLS = 9;
export const ROWS = 7;

export const TERRAIN = {
  ".": { name: "Plain", move: 1, def: 0, evade: 0, blurb: "open ground" },
  F: { name: "Forest", move: 2, def: 1, evade: 0.2, blurb: "+1 def, 20% evade, slow" },
  H: { name: "Hill", move: 2, def: 1, evade: 0, blurb: "+1 def, +1 archer range" },
  "~": { name: "River", move: 99, def: 0, evade: 0, blurb: "impassable" },
  "+": { name: "Fort", move: 1, def: 2, evade: 0, blurb: "+2 def, heals 3/turn" },
};

export const CLASSES = {
  knight: { name: "Knight", icon: "🛡️", hp: 31, move: 4, range: [1, 1], atk: 10, def: 3, crit: 0.05, blurb: "armoured front line" },
  archer: { name: "Archer", icon: "🏹", hp: 20, move: 4, range: [2, 3], atk: 8, def: 1, crit: 0.1, blurb: "shoots 2–3 tiles, no melee" },
  mage: { name: "Mage", icon: "🔮", hp: 18, move: 3, range: [1, 2], atk: 12, def: 0, crit: 0.08, blurb: "huge damage, fragile" },
  cleric: { name: "Cleric", icon: "✨", hp: 21, move: 4, range: [1, 2], atk: 4, def: 1, crit: 0.03, heal: 10, blurb: "heals allies 10 HP" },
  scout: { name: "Scout", icon: "🗡️", hp: 23, move: 6, range: [1, 1], atk: 8, def: 2, crit: 0.22, blurb: "fast, frequent crits" },
  brute: { name: "Brute", icon: "👹", hp: 28, move: 3, range: [1, 1], atk: 9, def: 2, crit: 0.05, blurb: "slow wall of muscle" },
  raider: { name: "Raider", icon: "🐺", hp: 19, move: 5, range: [1, 1], atk: 7, def: 1, crit: 0.12, blurb: "fast flanker" },
  hexer: { name: "Hexer", icon: "🦉", hp: 16, move: 3, range: [1, 2], atk: 9, def: 0, crit: 0.06, blurb: "curses from range" },
  stinger: { name: "Stinger", icon: "🦂", hp: 17, move: 4, range: [2, 2], atk: 7, def: 1, crit: 0.15, blurb: "spits at exactly 2 tiles" },
};

export const HEROES = [
  { cls: "knight", name: "Bram", x: 1, y: 3 },
  { cls: "archer", name: "Syl", x: 0, y: 1 },
  { cls: "mage", name: "Odo", x: 0, y: 5 },
  { cls: "cleric", name: "Mira", x: 1, y: 5 },
  { cls: "scout", name: "Fenn", x: 1, y: 1 },
];

export const BATTLES = [
  {
    name: "The Ford of Embers",
    map: [
      "..F...F..",
      ".F..~..H.",
      "....~.F..",
      ".H..+....",
      "....~..F.",
      ".F..~....",
      "..H...F..",
    ],
    foes: [
      { cls: "raider", name: "Gnasher", x: 7, y: 1 },
      { cls: "brute", name: "Boulder", x: 7, y: 3 },
      { cls: "stinger", name: "Vex", x: 8, y: 5 },
      { cls: "raider", name: "Snap", x: 6, y: 5 },
      { cls: "hexer", name: "Moth", x: 8, y: 2 },
    ],
  },
  {
    name: "Pinewatch Ambush",
    map: [
      ".FF...FF.",
      ".F..H..F.",
      "...FFF...",
      ".H..+..H.",
      "...FFF...",
      ".F..~..F.",
      ".FF.~.FF.",
    ],
    foes: [
      { cls: "raider", name: "Thorn", x: 7, y: 0 },
      { cls: "brute", name: "Havoc", x: 6, y: 3 },
      { cls: "hexer", name: "Umbra", x: 8, y: 3 },
      { cls: "stinger", name: "Prickle", x: 7, y: 6 },
      { cls: "raider", name: "Rook", x: 8, y: 5 },
      { cls: "brute", name: "Maul", x: 8, y: 1 },
    ],
  },
  {
    name: "The Ashen Fort",
    map: [
      "..H...H..",
      ".F..+..F.",
      "....~....",
      ".F..~..F.",
      "....~....",
      ".H..+..H.",
      "..F...F..",
    ],
    foes: [
      { cls: "brute", name: "Warlord Karg", x: 7, y: 3 },
      { cls: "hexer", name: "Sister Ash", x: 8, y: 2 },
      { cls: "hexer", name: "Brother Cinder", x: 8, y: 4 },
      { cls: "raider", name: "Fang", x: 6, y: 1 },
      { cls: "raider", name: "Claw", x: 6, y: 5 },
      { cls: "stinger", name: "Widow", x: 8, y: 0 },
      { cls: "brute", name: "Anvil", x: 8, y: 6 },
    ],
  },
];

export function battleFor(level) {
  return BATTLES[Math.min(level - 1, BATTLES.length - 1)];
}
