import { seededRandom, shuffle } from './rng';

export interface Goal { moves: number; seconds: number | null }
export interface LevelConfig {
  cols: number;
  rows: number;
  /** Seconds allowed, or null when the level has no timer. */
  timeLimit: number | null;
  goals: { three: Goal; two: Goal };
}

// One row per level: [columns, rows, time limit in seconds (null = no timer)].
// Change these numbers to tune the difficulty. Changing the grid size also
// changes that level's cards, so don't do that after the game is released.
const TABLE: [number, number, number | null][] = [
  [2, 2, null], [2, 3, null], [2, 3, null], [2, 4, null], [2, 4, null],
  [2, 5, null], [2, 5, null], [3, 4, null], [3, 4, null], [3, 4, null],
  [3, 4, 90], [3, 4, 80], [3, 4, 70],
  [4, 4, 120], [4, 4, 115], [4, 4, 110], [4, 4, 105], [4, 4, 100], [4, 4, 95], [4, 4, 90],
];

export const LEVEL_COUNT = TABLE.length;

// How many symbols levels pick from. Fixed on purpose: adding new symbols to
// the game later must not change the cards in levels people already played.
const SYMBOL_POOL = 16;

export function levelConfig(level: number): LevelConfig {
  const row = TABLE[level - 1];
  if (!row) throw new RangeError(`There is no level ${level}`);
  const [cols, rows, timeLimit] = row;
  const pairs = (cols * rows) / 2;
  const seconds = (share: number) => (timeLimit === null ? null : Math.round(timeLimit * share));
  return {
    cols, rows, timeLimit,
    goals: {
      three: { moves: Math.ceil(pairs * 1.75), seconds: seconds(0.5) },
      two: { moves: Math.ceil(pairs * 2.5), seconds: seconds(0.75) },
    },
  };
}

/** The symbol on each card, left to right, top to bottom. */
export function dealLevel(level: number): number[] {
  const { cols, rows } = levelConfig(level);
  const random = seededRandom(level);
  const pool = Array.from({ length: SYMBOL_POOL }, (_, i) => i);
  const chosen = shuffle(pool, random).slice(0, (cols * rows) / 2);
  return shuffle([...chosen, ...chosen], random);
}

export function starsFor(level: number, moves: number, seconds: number): 1 | 2 | 3 {
  const { goals } = levelConfig(level);
  const meets = (g: Goal) => moves <= g.moves && (g.seconds === null || seconds <= g.seconds);
  return meets(goals.three) ? 3 : meets(goals.two) ? 2 : 1;
}
