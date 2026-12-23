import { seededRandom, shuffle } from './rng';
import { FAMILY_SIZE, FAMILY_COUNT, HOURGLASS, KEY, BOMB, familySymbol } from './symbols';

export type Twist = 'lookalikes' | 'hourglass' | 'peek' | 'key' | 'swap' | 'triples' | 'ice' | 'bomb' | 'slide';
export interface Goal { moves: number; seconds: number | null }
export interface LevelConfig {
  cols: number;
  rows: number;
  /** How many equal cards make a set: 2 (pairs) or 3 (triples). */
  group: 2 | 3;
  bombs: number;
  twists: Twist[];
  boss: boolean;
  /** Seconds allowed, or null when the level has no timer. */
  timeLimit: number | null;
  /** Moves allowed, or null when there is no limit. */
  moveLimit: number | null;
  goals: { three: Goal; two: Goal };
}
export interface CardSpec { symbol: number; ice: boolean; locked: boolean }

export const LEVEL_COUNT = 1000;
export const WORLD_SIZE = 50;
/** Up to this level everyone gets the same cards. After it, every try is dealt anew. */
export const LAST_FIXED_LEVEL = 500;

// ---------------------------------------------------------------- Tuning ---
// The first 20 levels are written by hand: [columns, rows, seconds or null].
const OPENING: [number, number, number | null][] = [
  [2, 2, null], [2, 3, null], [2, 3, null], [2, 4, null], [2, 4, null],
  [2, 5, null], [2, 5, null], [3, 4, null], [3, 4, null], [3, 4, null],
  [3, 4, 90], [3, 4, 80], [3, 4, 70],
  [4, 4, 120], [4, 4, 115], [4, 4, 110], [4, 4, 105], [4, 4, 100], [4, 4, 95], [4, 4, 90],
];

/** The level where each twist first appears. */
export const TWIST_STARTS: [number, Twist][] = [
  [31, 'lookalikes'], [76, 'hourglass'], [101, 'peek'], [151, 'key'], [201, 'swap'],
  [301, 'triples'], [401, 'ice'], [426, 'bomb'], [751, 'slide'],
];
export const MOVE_LIMIT_START = 51;

// After level 20: grids from small to large, used more and more as the band goes on.
interface Band { to: number; grids: [number, number][]; boss: [number, number]; extras: number }
const BANDS: Band[] = [
  { to: 50, grids: [[4, 4]], boss: [4, 5], extras: 0 },
  { to: 100, grids: [[4, 4], [4, 5]], boss: [4, 6], extras: 1 },
  { to: 200, grids: [[4, 5], [4, 6]], boss: [5, 6], extras: 1 },
  { to: 300, grids: [[4, 6], [5, 6]], boss: [5, 6], extras: 1 },
  { to: 400, grids: [[4, 6], [5, 6], [6, 6]], boss: [6, 6], extras: 1 },
  { to: 500, grids: [[5, 6], [6, 6]], boss: [6, 7], extras: 1 },
  { to: 750, grids: [[4, 6], [5, 6], [6, 6], [6, 7]], boss: [6, 7], extras: 2 },
  { to: 1000, grids: [[5, 6], [6, 6], [6, 7], [6, 8]], boss: [6, 8], extras: 2 },
];

const TWIST_CHANCE = 0.65;  // how often the newest twist returns after its first 10 levels
const lerp = (from: number, to: number, t: number) => from + (to - from) * t;
// --------------------------------------------------------------------------

function goalsFor(sets: number, group: 2 | 3, timeLimit: number | null, timeShare: number) {
  // Big boards are harder to remember, so they get extra moves.
  const perSet = (group === 2 ? 1.75 : 3.6) + Math.max(0, sets - 8) * 0.03;
  const seconds = (share: number) => (timeLimit === null ? null : Math.round(timeLimit * share));
  return {
    three: { moves: Math.ceil(sets * perSet), seconds: seconds(timeShare) },
    two: { moves: Math.ceil(sets * perSet * 1.43), seconds: seconds(timeShare + 0.25) },
  };
}

function pickTwists(level: number, extras: number, easy: boolean, random: () => number): Twist[] {
  const known = TWIST_STARTS.filter(([start]) => start <= level);
  const newest = known.at(-1);
  if (!newest) return [];
  const [start, twist] = newest;
  const chosen: Twist[] = [];
  const boss = level % WORLD_SIZE === 0;
  const isNew = level - start < 10;
  if (isNew || boss || random() < TWIST_CHANCE) chosen.push(twist);
  // A brand-new twist is shown alone first, and easy levels stay simple.
  if (level - start < 4) return chosen;
  const want = easy ? 0 : boss ? extras + 1 : Math.floor(random() * (extras + 1)) + (chosen.length ? 0 : 1);
  for (const [, t] of shuffle(known.slice(0, -1), random)) {
    if (chosen.length >= want + (chosen.includes(twist) ? 1 : 0)) break;
    // Two kinds of moving cards at once would be a mess.
    if (t === 'swap' && chosen.includes('slide')) continue;
    chosen.push(t);
  }
  return chosen;
}

function makeConfig(level: number): LevelConfig {
  if (!Number.isInteger(level) || level < 1 || level > LEVEL_COUNT) throw new RangeError(`There is no level ${level}`);
  const opening = OPENING[level - 1];
  if (opening) {
    const [cols, rows, timeLimit] = opening;
    return {
      cols, rows, timeLimit, group: 2, bombs: 0, twists: [], boss: false, moveLimit: null,
      goals: goalsFor((cols * rows) / 2, 2, timeLimit, 0.5),
    };
  }

  const random = seededRandom(level * 7919);
  const bandIndex = BANDS.findIndex((b) => level <= b.to);
  const band = BANDS[bandIndex];
  const from = bandIndex === 0 ? OPENING.length : BANDS[bandIndex - 1].to;
  const along = (level - from) / (band.to - from); // 0 at the start of the band, 1 at its end
  const boss = level % WORLD_SIZE === 0;
  const easy = level % 10 === 1; // a breather every ten levels
  const twists = pickTwists(level, band.extras, easy, random);

  const reach = Math.min(1, along + 0.35) * band.grids.length;
  const size = easy ? 0 : Math.min(band.grids.length - 1, Math.floor(Math.sqrt(random()) * reach));
  let [cols, rows] = boss ? band.boss : band.grids[size];
  const has = (t: Twist) => twists.includes(t);
  const group = has('triples') ? 3 : 2;
  // Triples are much harder to remember, so they use smaller boards.
  if (group === 3) [cols, rows] = boss && level > 500 ? [6, 6] : easy || level < 350 ? [4, 6] : [5, 6];
  const bombs = !has('bomb') ? 0 : group * (level > 750 ? 2 : 1);

  const sets = (cols * rows - bombs) / group;
  // Seconds and moves allowed for each move a very good player needs. Both
  // get tighter as the game goes on. Moving cards earn some extra room.
  const overall = level / LEVEL_COUNT;
  const moving = has('swap') || has('slide') ? 1.1 : 1;
  const target = goalsFor(sets, group, null, 0).three.moves;
  const perMove = (level <= 50 ? lerp(7, 6, along) : lerp(6.2, 4.6, overall)) * (group === 3 ? 1.1 : 1) * moving;
  const timeLimit = Math.round((target * perMove) / 5) * 5;
  const moveLimit = level < MOVE_LIMIT_START ? null : Math.ceil(target * lerp(2, 1.6, overall) * moving);
  return { cols, rows, group, bombs, twists, boss, timeLimit, moveLimit, goals: goalsFor(sets, group, timeLimit, 0.6) };
}

const configs = new Map<number, LevelConfig>();
export function levelConfig(level: number): LevelConfig {
  let config = configs.get(level);
  if (!config) configs.set(level, (config = makeConfig(level)));
  return config;
}

/** The cards of a level, left to right, top to bottom. */
export function dealLevel(level: number, random = level <= LAST_FIXED_LEVEL ? seededRandom(level) : Math.random): CardSpec[] {
  const { cols, rows, group, bombs, twists } = levelConfig(level);
  const has = (t: Twist) => twists.includes(t);
  const sets = (cols * rows - bombs) / group;

  // Pictures 0-15 for the opening levels, 0-31 later. These numbers are fixed
  // on purpose: adding pictures must not change levels people already played.
  const pool = Array.from({ length: level <= OPENING.length ? 16 : 32 }, (_, i) => i);
  let chosen = shuffle(pool, random);
  if (has('lookalikes')) {
    const family = Math.floor(random() * FAMILY_COUNT);
    const count = Math.min(FAMILY_SIZE, sets - 1, level <= 50 ? 4 : level <= 300 ? 6 : 8);
    const alike = shuffle(Array.from({ length: FAMILY_SIZE }, (_, i) => i), random).slice(0, count);
    chosen = [...alike.map((v) => familySymbol(family, v)), ...chosen];
  }
  if (has('hourglass')) chosen.unshift(HOURGLASS);
  if (has('key')) chosen.unshift(KEY);
  chosen = chosen.slice(0, sets);

  const symbols = shuffle([...Array.from({ length: group }, () => chosen).flat(), ...Array(bombs).fill(BOMB)], random);
  const cards = symbols.map((symbol) => ({ symbol, ice: false, locked: false }));
  const mark = (count: number, allowed: (c: CardSpec) => boolean, change: (c: CardSpec) => void) =>
    shuffle(cards.filter(allowed), random).slice(0, count).forEach(change);
  if (has('key')) mark(Math.round(cards.length / 6), (c) => c.symbol < KEY || c.symbol >= 100, (c) => { c.locked = true; });
  if (has('ice')) mark(Math.round(cards.length / 4), (c) => !c.locked, (c) => { c.ice = true; });
  return cards;
}

export function starsFor(level: number, moves: number, seconds: number): 1 | 2 | 3 {
  const { goals } = levelConfig(level);
  const meets = (g: Goal) => moves <= g.moves && (g.seconds === null || seconds <= g.seconds);
  return meets(goals.three) ? 3 : meets(goals.two) ? 2 : 1;
}
