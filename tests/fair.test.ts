import { expect, it } from 'vitest';
import { LEVEL_COUNT, levelConfig, starsFor } from '../src/levels';
import { seededRandom } from '../src/rng';
import { playLevel } from './bot';

// A simulated player plays every level several times, so no level is impossible.
const random = seededRandom(42);
const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);
const wins = (n: number, r: { moves: number; seconds: number }) => {
  const { moveLimit, timeLimit } = levelConfig(n);
  return r.moves <= (moveLimit ?? Infinity) && r.seconds <= (timeLimit ?? Infinity);
};

it('lets a perfect memory win every level, with 3 stars within reach', () => {
  const bad = levels.filter((n) => {
    const tries = Array.from({ length: 5 }, () => playLevel(n, 99, random));
    return !tries.every((r) => wins(n, r)) || !tries.some((r) => starsFor(n, r.moves, r.seconds) === 3);
  });
  expect(bad).toEqual([]);
});

it('lets a good memory (last 10 cards) win at least 85% of the time in every world', () => {
  for (let w = 0; w < 20; w++) {
    const results = levels.slice(w * 50, w * 50 + 50).flatMap((n) => [0, 1, 2].map(() => wins(n, playLevel(n, 10, random))));
    expect(results.filter(Boolean).length / results.length, `world ${w + 1}`).toBeGreaterThan(0.85);
  }
});
