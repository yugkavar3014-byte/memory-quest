import { describe, expect, it } from 'vitest';
import { Game, type Rules } from '../src/game';
import type { CardSpec } from '../src/levels';
import { BOMB, KEY } from '../src/symbols';

const game = (symbols: number[], rules: Partial<Rules> = {}, marks: Record<number, Partial<CardSpec>> = {}) =>
  new Game(symbols.map((symbol, i) => ({ symbol, ice: false, locked: false, ...marks[i] })), rules);
const states = (g: Game) => g.cards.map((c) => c.state);

describe('pairs', () => {
  it('keeps a matching pair open', () => {
    const g = game([0, 1, 0, 1]);
    expect(g.flip(0)).toBe('pick');
    expect(g.flip(2)).toBe('match');
    expect(states(g)).toEqual(['matched', 'down', 'matched', 'down']);
    expect(g.moves).toBe(1);
    expect(g.setsLeft).toBe(1);
  });

  it('shows a wrong pair, then turns it back over', () => {
    const g = game([0, 1, 0, 1]);
    g.flip(0);
    expect(g.flip(1)).toBe('miss');
    expect(states(g)).toEqual(['up', 'up', 'down', 'down']);
    expect(g.flip(2)).toBe('ignored'); // locked while the wrong pair shows
    expect(g.settle()).toEqual([]);
    expect(states(g)).toEqual(['down', 'down', 'down', 'down']);
    expect(g.moves).toBe(1);
  });

  it('ignores the same card twice, matched cards and bad positions', () => {
    const g = game([0, 1, 0, 1]);
    g.flip(0);
    expect(g.flip(0)).toBe('ignored');
    g.flip(2);
    expect(g.flip(0)).toBe('ignored');
    expect(g.flip(99)).toBe('ignored');
    expect(g.moves).toBe(1);
  });

  it('is won when every pair is open', () => {
    const g = game([0, 1, 0, 1]);
    g.flip(0); g.flip(2); g.flip(1);
    expect(g.won).toBe(false);
    expect(g.flip(3)).toBe('win');
    expect(g.won).toBe(true);
  });

  it('points the tutorial hand at a card, then at its partner', () => {
    const g = game([0, 1, 0, 1]);
    expect(g.guide()).toBe(0);
    g.flip(0);
    expect(g.guide()).toBe(2);
  });
});

describe('twists', () => {
  it('triples: needs three, and stops at the first wrong card', () => {
    const g = game([0, 0, 0, 1, 1, 1], { group: 3 });
    g.flip(0);
    expect(g.flip(3)).toBe('miss');
    g.settle();
    g.flip(0);
    expect(g.flip(1)).toBe('pick');
    expect(g.flip(4)).toBe('miss');
    g.settle();
    expect(states(g).every((s) => s === 'down')).toBe(true);
    g.flip(0); g.flip(1);
    expect(g.flip(2)).toBe('match');
    expect(g.moves).toBe(3);
  });

  it('ice: the first tap only breaks the ice', () => {
    const g = game([0, 0], {}, { 0: { ice: true } });
    expect(g.flip(0)).toBe('crack');
    expect(states(g)[0]).toBe('down');
    expect(g.flip(0)).toBe('pick');
    expect(g.moves).toBe(0);
  });

  it('bomb: warns once, then goes off, and keeps the card already picked', () => {
    const g = game([0, 0, BOMB, BOMB]);
    g.flip(0);
    expect(g.flip(2)).toBe('bomb');
    g.settle();
    expect(g.flip(2)).toBe('boom');
    g.settle();
    expect(g.flip(3)).toBe('bomb'); // the other bomb gives its own warning
    g.settle();
    expect(g.moves).toBe(0);
    expect(g.flip(1)).toBe('win'); // bombs may stay hidden
  });

  it('key: locked cards open when the keys match', () => {
    const g = game([KEY, KEY, 1, 1], {}, { 2: { locked: true } });
    expect(g.flip(2)).toBe('locked');
    g.flip(0); g.flip(1);
    expect(g.flip(2)).toBe('pick');
    expect(g.flip(3)).toBe('win');
  });

  it('swap: two hidden cards trade places after every third mistake', () => {
    const g = game([0, 1, 0, 1, 2, 2], { swap: true });
    const moved = [1, 2, 3].map(() => { g.flip(0); expect(g.flip(1)).toBe('miss'); const m = g.settle(); return m.length; });
    expect(moved.slice(0, 2)).toEqual([0, 0]);
    expect(moved[2]).toBe(2);
    expect(g.cards.map((c) => c.id).sort()).toEqual([0, 1, 2, 3, 4, 5]);
    expect(g.cards.filter((c, i) => c.id !== i)).toHaveLength(2);
  });

  it('slide: a whole row moves one step after every fourth move, also after a match', () => {
    const g = game([0, 1, 2, 0, 1, 2], { cols: 3, slide: true });
    for (let k = 0; k < 3; k++) { g.flip(0); g.flip(1); expect(g.settle()).toEqual([]); }
    g.flip(0);
    expect(g.flip(3)).toBe('match');
    expect(g.busy).toBe(true); // no taps until the row has moved
    expect(g.flip(1)).toBe('ignored');
    expect(g.settle()).toHaveLength(3);
    expect([[2, 0, 1, 3, 4, 5], [0, 1, 2, 5, 3, 4]]).toContainEqual(g.cards.map((c) => c.id));
  });
});
