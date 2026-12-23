import { describe, expect, it } from 'vitest';
import { LEVEL_COUNT, dealLevel, levelConfig, starsFor } from '../src/levels';
import { SYMBOLS } from '../src/symbols';

const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);

describe('levels', () => {
  it('has 20 levels', () => expect(LEVEL_COUNT).toBe(20));

  it.each(levels)('level %i deals every symbol exactly twice', (n) => {
    const { cols, rows } = levelConfig(n);
    const deck = dealLevel(n);
    expect(deck).toHaveLength(cols * rows);
    const counts = new Map<number, number>();
    for (const s of deck) counts.set(s, (counts.get(s) ?? 0) + 1);
    expect([...counts.values()].every((c) => c === 2)).toBe(true);
    expect(deck.every((s) => SYMBOLS[s] !== undefined)).toBe(true);
  });

  it.each(levels)('level %i deals the same layout every time', (n) => {
    expect(dealLevel(n)).toEqual(dealLevel(n));
  });

  it('gives different levels different layouts', () => {
    expect(new Set(levels.map((n) => dealLevel(n).join())).size).toBe(LEVEL_COUNT);
  });

  // Players compare results on the same layout, so a released level must never
  // change. If this fails, undo the change instead of updating the snapshot.
  it('keeps released layouts frozen', () => {
    expect(levels.map((n) => `${n}: ${dealLevel(n).join(' ')}`)).toMatchSnapshot();
  });

  it('never gets smaller, and has a timer only from level 11', () => {
    for (const n of levels) {
      const c = levelConfig(n);
      if (n > 1) {
        const p = levelConfig(n - 1);
        expect(c.cols * c.rows).toBeGreaterThanOrEqual(p.cols * p.rows);
      }
      expect(c.timeLimit !== null).toBe(n >= 11);
    }
  });

  it('refuses levels that do not exist', () => {
    expect(() => levelConfig(0)).toThrow();
    expect(() => levelConfig(LEVEL_COUNT + 1)).toThrow();
  });
});

describe('stars', () => {
  it('counts only moves on levels without a timer', () => {
    const g = levelConfig(1).goals;
    expect(starsFor(1, g.three.moves, 9999)).toBe(3);
    expect(starsFor(1, g.three.moves + 1, 0)).toBe(2);
    expect(starsFor(1, g.two.moves + 1, 0)).toBe(1);
  });

  it('needs both few moves and a fast time on timed levels', () => {
    const g = levelConfig(11).goals;
    expect(starsFor(11, g.three.moves, g.three.seconds!)).toBe(3);
    expect(starsFor(11, g.three.moves, g.three.seconds! + 1)).toBe(2);
    expect(starsFor(11, g.two.moves + 1, 1)).toBe(1);
  });

  it('sets star times inside the time limit', () => {
    for (const n of levels.filter((l) => l >= 11)) {
      const { goals, timeLimit } = levelConfig(n);
      expect(goals.three.seconds!).toBeLessThan(goals.two.seconds!);
      expect(goals.two.seconds!).toBeLessThan(timeLimit!);
    }
  });
});
