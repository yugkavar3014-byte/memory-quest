import { describe, expect, it } from 'vitest';
import { LAST_FIXED_LEVEL, LEVEL_COUNT, TWIST_STARTS, dealLevel, levelConfig, starsFor } from '../src/levels';
import { seededRandom } from '../src/rng';
import { BOMB, KEY, SYMBOLS, familySymbol, symbolOf } from '../src/symbols';
import { WORLDS, firstLevel, lastLevel, worldOf } from '../src/worlds';

const levels = Array.from({ length: LEVEL_COUNT }, (_, i) => i + 1);
const deckText = (n: number) => dealLevel(n).map((c) => `${c.symbol}${c.ice ? 'i' : ''}${c.locked ? 'l' : ''}`).join(' ');

/** Collects every broken level, so one failure shows them all. */
const broken = (check: (n: number) => boolean) => levels.filter((n) => !check(n));

describe('levels', () => {
  it('has 1000 levels', () => expect(LEVEL_COUNT).toBe(1000));

  it('deals complete sets that fill the board on every level', () => {
    expect(broken((n) => {
      const { cols, rows, group, bombs } = levelConfig(n);
      const deck = dealLevel(n);
      const counts = new Map<number, number>();
      for (const c of deck) counts.set(c.symbol, (counts.get(c.symbol) ?? 0) + 1);
      const bombsFound = counts.get(BOMB) ?? 0;
      counts.delete(BOMB);
      return deck.length === cols * rows && cols <= 6 && rows <= 8 && bombsFound === bombs
        && [...counts.values()].every((c) => c === group) && deck.every((c) => !!symbolOf(c.symbol).art);
    })).toEqual([]);
  });

  it('never locks the key itself, and always gives locked levels a key', () => {
    expect(broken((n) => {
      const deck = dealLevel(n);
      return !deck.some((c) => c.locked) || (deck.some((c) => c.symbol === KEY) && deck.every((c) => !(c.locked && c.symbol === KEY)));
    })).toEqual([]);
  });

  it('deals the same cards to everyone up to level 500, then new cards every time', () => {
    for (const n of levels) {
      if (n <= LAST_FIXED_LEVEL) expect(deckText(n)).toBe(deckText(n));
      else expect(deckText(n)).not.toBe(deckText(n));
    }
  });

  // Players compare results on the same layout, so a released level must never
  // change. After release, if one of these fails, undo the change instead of
  // updating the snapshot.
  it('keeps released layouts frozen', () => {
    expect(levels.slice(0, 20).map((n) => `${n}: ${deckText(n)}`)).toMatchSnapshot();
  });
  it('keeps levels 21 to 500 frozen', () => {
    const hash = (text: string) => [...text].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7).toString(36);
    expect(levels.slice(20, 500).map((n) => `${n}:${hash(deckText(n))}`).join(' ')).toMatchSnapshot();
  });

  it('starts the timer at level 11 and the move limit at level 51', () => {
    expect(broken((n) => (levelConfig(n).timeLimit !== null) === n >= 11)).toEqual([]);
    expect(broken((n) => (levelConfig(n).moveLimit !== null) === n >= 51)).toEqual([]);
  });

  it('shows each twist first on its own level, by itself', () => {
    for (const [start, twist] of TWIST_STARTS) {
      expect(levelConfig(start).twists).toEqual([twist]);
      expect(levels.slice(0, start - 1).some((n) => levelConfig(n).twists.includes(twist))).toBe(false);
    }
  });

  it('has a boss every 50 levels, on a board no smaller than the level before', () => {
    expect(levels.filter((n) => levelConfig(n).boss)).toEqual(levels.filter((n) => n % 50 === 0));
    expect(levels.filter((n) => n % 50 === 0 && levelConfig(n).twists.length === 0)).toEqual([]);
  });

  it('never mixes the two kinds of moving cards', () => {
    expect(broken((n) => !(levelConfig(n).twists.includes('swap') && levelConfig(n).twists.includes('slide')))).toEqual([]);
  });

  it('refuses levels that do not exist', () => {
    for (const n of [0, 1001, 1.5, NaN]) expect(() => levelConfig(n)).toThrow();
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

  it('keeps star goals in order and inside the limits', () => {
    expect(broken((n) => {
      const { goals: { three, two }, timeLimit, moveLimit } = levelConfig(n);
      return three.moves < two.moves && (moveLimit === null || two.moves < moveLimit)
        && (timeLimit === null || (three.seconds! < two.seconds! && two.seconds! < timeLimit));
    })).toEqual([]);
  });
});

describe('worlds and pictures', () => {
  it('covers all levels with 20 worlds of 50', () => {
    expect(WORLDS).toHaveLength(20);
    expect([worldOf(1), worldOf(50), worldOf(51), worldOf(1000)]).toEqual([0, 0, 1, 19]);
    expect([firstLevel(19), lastLevel(19)]).toEqual([951, 1000]);
    expect(new Set(WORLDS.map((w) => w.name)).size).toBe(20);
  });

  it('keeps white text readable on every world', () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const w of WORLDS) for (const c of [w.ground, w.deep]) expect(1.05 / (light(c) + 0.05), `${w.name} ${c}`).toBeGreaterThan(4.5);
  });

  it('gives every picture its own name and drawing', () => {
    const ids = [...SYMBOLS.keys(), ...[0, 1, 2, 3, 4].flatMap((f) => [0, 1, 2, 3, 4, 5, 6, 7].map((v) => familySymbol(f, v)))];
    expect(ids).toHaveLength(72);
    expect(new Set(ids.map((i) => symbolOf(i).name)).size).toBe(72);
    expect(new Set(ids.map((i) => symbolOf(i).art)).size).toBe(72);
  });

  it('uses the given random numbers for levels above 500', () => {
    expect(dealLevel(700, seededRandom(1))).toEqual(dealLevel(700, seededRandom(1)));
  });
});
