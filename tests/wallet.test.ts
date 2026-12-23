import { describe, expect, it } from 'vitest';
import { DAILY, ITEMS, REWARDS, hintPrice, rewardFor } from '../src/economy';
import { LEVEL_COUNT } from '../src/levels';
import { FLIPS, LOOKS } from '../src/looks';
import { Wallet } from '../src/wallet';

const memoryStore = (start: string | null = null) => {
  let value = start;
  return { getItem: () => value, setItem: (_: string, v: string) => { value = v; } };
};
const rich = (store = memoryStore()) => { const w = new Wallet(store); w.add({ coins: 5000, diamonds: 500 }); return w; };

describe('rewards', () => {
  it('pays more for more stars, and only a little for replays', () => {
    expect([1, 2, 3].map((s) => rewardFor(5, s, 0))).toEqual([{ coins: 15, diamonds: 0 }, { coins: 20, diamonds: 0 }, { coins: 25, diamonds: 1 }]);
    expect(rewardFor(5, 3, 3)).toEqual({ coins: 2, diamonds: 0 });
    expect(rewardFor(5, 1, 3)).toEqual({ coins: 2, diamonds: 0 });
  });
  it('pays for stars gained on a replay, once', () => {
    expect(rewardFor(5, 3, 1)).toEqual({ coins: 12, diamonds: 1 });
  });
  it('pays the boss reward once', () => {
    expect(rewardFor(50, 1, 0)).toEqual({ coins: 90, diamonds: 10 });
    expect(rewardFor(50, 1, 1)).toEqual({ coins: 2, diamonds: 0 });
  });
  it('lets even a one-star player buy a hint every three levels, in every world', () => {
    for (let n = 1; n <= LEVEL_COUNT; n++) expect(rewardFor(n, 1, 0).coins * 3).toBeGreaterThanOrEqual(hintPrice(n));
  });
  it('makes the whole shop affordable by playing', () => {
    let coins = 0, diamonds = 0;
    for (let n = 1; n <= LEVEL_COUNT; n++) { const r = rewardFor(n, n % 4 ? 2 : 3, 0); coins += r.coins; diamonds += r.diamonds; }
    const cost = (c: string) => ITEMS.filter((i) => i.currency === c).reduce((s, i) => s + i.price, 0);
    expect(coins).toBeGreaterThan(cost('coins') * 2);
    expect(diamonds).toBeGreaterThan(cost('diamonds') * 0.75);
  });
});

describe('Wallet', () => {
  it('starts with a few coins and remembers changes', () => {
    const store = memoryStore();
    new Wallet(store).add({ coins: 10, diamonds: 2 });
    const w = new Wallet(store);
    expect([w.coins, w.diamonds]).toEqual([REWARDS.start.coins + 10, 2]);
  });
  it('pays earlier players for levels they already finished, only once', () => {
    const store = memoryStore();
    const finished = [{ level: 1, stars: 3 }, { level: 2, stars: 1 }];
    new Wallet(store, finished);
    const w = new Wallet(store, finished);
    expect([w.coins, w.diamonds]).toEqual([50 + 25 + 15, 1]);
  });
  it('never spends more than there is', () => {
    const w = new Wallet(memoryStore());
    expect(w.spendCoins(51)).toBe(false);
    expect(w.spendCoins(50)).toBe(true);
    expect(w.coins).toBe(0);
    expect(w.buy('tap-ripple')).toBe(false);
    expect(w.owns('tap-ripple')).toBe(false);
  });
  it('buys an item once, uses it, and can switch back', () => {
    const store = memoryStore();
    const w = rich(store);
    expect(w.buy('tap-ripple')).toBe(true);
    expect(w.buy('tap-ripple')).toBe(false);
    expect(w.coins).toBe(50 + 5000 - 200);
    expect(new Wallet(store).using('tap')).toBe('tap-ripple');
    w.use('tap', null);
    expect(w.using('tap')).toBeNull();
    expect(w.owns('tap-ripple')).toBe(true);
  });
  it("won't use things that aren't owned or don't fit", () => {
    const w = rich();
    w.use('tap', 'tap-fire');
    expect(w.using('tap')).toBeNull();
    w.buy('back-night');
    w.use('tap', 'back-night');
    expect(w.using('tap')).toBeNull();
  });
  it.each(['not json', '7', '{"money":{"coins":-5,"diamonds":"x"},"owned":["hack"],"inUse":{"tap":"tap-fire"}}'])('survives damaged data: %s', (raw) => {
    const w = new Wallet(memoryStore(raw));
    expect(w.coins).toBeGreaterThanOrEqual(0);
    expect(w.diamonds).toBe(0);
    expect(w.using('tap')).toBeNull();
  });
});

describe('suggestions', () => {
  it('come at most every third win, and only for things the player can afford', () => {
    const poor = new Wallet(memoryStore());
    for (let i = 0; i < 9; i++) expect(poor.offerAfterWin()).toBeNull();
    const w = rich();
    const offers = Array.from({ length: 9 }, () => !!w.offerAfterWin());
    expect(offers).toEqual([false, false, true, false, false, true, false, false, true]);
  });
  it('wait ten wins after "No thanks"', () => {
    const w = rich();
    w.noThanks();
    const offers = Array.from({ length: 10 }, () => !!w.offerAfterWin());
    expect(offers.indexOf(true)).toBe(9);
  });
  it('stop when everything is owned', () => {
    const w = new Wallet(memoryStore());
    w.add({ coins: 99999, diamonds: 99999 });
    for (const i of ITEMS) w.buy(i.id);
    for (let i = 0; i < 9; i++) expect(w.offerAfterWin()).toBeNull();
  });
});

describe('daily reward', () => {
  const day = (d: number, h = 12) => new Date(2027, 1, d, h); // February 2027: 28 days
  it('grows over seven days, then starts again', () => {
    const w = new Wallet(memoryStore());
    const got = Array.from({ length: 8 }, (_, i) => w.collectDaily(day(24 + i))); // crosses the end of the month
    expect(got).toEqual([...DAILY, DAILY[0]]);
  });
  it('can be taken once a day, and starts over after a missed day', () => {
    const w = new Wallet(memoryStore());
    w.collectDaily(day(1, 23));
    expect(w.collectDaily(day(1, 23))).toBeNull();
    expect(w.dailyDay(day(2, 0))).toBe(1);
    expect(w.dailyDay(day(3))).toBe(0);
  });
  it('gives nothing when the clock is turned back', () => {
    const w = new Wallet(memoryStore());
    w.collectDaily(day(10));
    expect(w.dailyDay(day(9))).toBeNull();
  });
});

describe('shop items', () => {
  it('have unique ids and a look for every item', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    for (const i of ITEMS) {
      if (i.slot === 'flip') expect(FLIPS[i.id], i.id).toBeDefined();
      else expect((LOOKS[i.slot] as Record<string, unknown>)[i.id], i.id).toBeDefined();
    }
  });
  it('keep white text readable on every theme', () => {
    const light = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    for (const [id, t] of Object.entries(LOOKS.theme)) for (const c of [t.ground, t.deep]) expect(1.05 / (light(c) + 0.05), id).toBeGreaterThan(4.5);
  });
});
