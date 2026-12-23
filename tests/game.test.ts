import { describe, expect, it } from 'vitest';
import { Game } from '../src/game';

describe('Game', () => {
  it('keeps a matching pair open', () => {
    const g = new Game([0, 1, 0, 1]);
    expect(g.flip(0)).toBe('first');
    expect(g.flip(2)).toBe('match');
    expect(g.cards.map((c) => c.state)).toEqual(['matched', 'down', 'matched', 'down']);
    expect(g.moves).toBe(1);
  });

  it('shows a wrong pair, then turns it back over', () => {
    const g = new Game([0, 1, 0, 1]);
    g.flip(0);
    expect(g.flip(1)).toBe('miss');
    expect(g.cards[0].state).toBe('up');
    expect(g.cards[1].state).toBe('up');
    expect(g.flip(2)).toBe('ignored'); // locked while the wrong pair shows
    expect(g.coverMiss()).toEqual([0, 1]);
    expect(g.cards.every((c) => c.state === 'down')).toBe(true);
    expect(g.moves).toBe(1);
  });

  it('ignores the same card twice, matched cards and bad positions', () => {
    const g = new Game([0, 1, 0, 1]);
    g.flip(0);
    expect(g.flip(0)).toBe('ignored');
    g.flip(2);
    expect(g.flip(0)).toBe('ignored');
    expect(g.flip(99)).toBe('ignored');
    expect(g.moves).toBe(1);
  });

  it('is won when every pair is open', () => {
    const g = new Game([0, 1, 0, 1]);
    g.flip(0); g.flip(2); g.flip(1);
    expect(g.won).toBe(false);
    expect(g.flip(3)).toBe('win');
    expect(g.won).toBe(true);
  });

  it('points the tutorial hand at a card, then at its partner', () => {
    const g = new Game([0, 1, 0, 1]);
    expect(g.guide()).toBe(0);
    g.flip(0);
    expect(g.guide()).toBe(2);
  });
});
