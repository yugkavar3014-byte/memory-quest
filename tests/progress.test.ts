import { describe, expect, it } from 'vitest';
import { Progress } from '../src/progress';

const memoryStore = (start: string | null = null) => {
  let value = start;
  return { getItem: () => value, setItem: (_: string, v: string) => { value = v; } };
};

describe('Progress', () => {
  it('starts with only level 1 open', () => {
    const p = new Progress(memoryStore());
    expect(p.isOpen(1)).toBe(true);
    expect(p.isOpen(2)).toBe(false);
  });

  it('opens the next level and survives a restart', () => {
    const store = memoryStore();
    new Progress(store).record(1, 2, 4);
    const p = new Progress(store);
    expect(p.isOpen(2)).toBe(true);
    expect(p.best(1)).toEqual({ stars: 2, moves: 4 });
    expect(p.nextLevel()).toBe(2);
  });

  it('keeps the best result when a replay goes worse', () => {
    const p = new Progress(memoryStore());
    p.record(1, 3, 2);
    p.record(1, 1, 9);
    expect(p.best(1)).toEqual({ stars: 3, moves: 2 });
  });

  it.each(['not json', 'null', '[]', '{"best":{"1":{"stars":99}}}', '{"best":7}'])(
    'starts fresh from damaged data: %s', (raw) => {
      const p = new Progress(memoryStore(raw));
      expect(p.nextLevel()).toBe(1);
      expect(p.totalStars()).toBe(0);
    });

  it('still works when storage is blocked', () => {
    const p = new Progress({
      getItem: () => { throw new Error('blocked'); },
      setItem: () => { throw new Error('blocked'); },
    });
    p.record(1, 3, 2);
    expect(p.isOpen(2)).toBe(true);
  });
});
