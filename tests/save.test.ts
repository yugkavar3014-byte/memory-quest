import { describe, expect, it } from 'vitest';
import { Profile, cleanName } from '../src/profile';
import { Progress } from '../src/progress';
import { mergeSaves, type SaveData } from '../src/save';
import { Wallet } from '../src/wallet';

const memoryStore = (start: string | null = null) => {
  let value = start;
  return { getItem: () => value, setItem: (_: string, v: string) => { value = v; } };
};
class Phone {
  progress = new Progress(memoryStore());
  wallet: Wallet;
  profile = new Profile(memoryStore());
  constructor(saved: string | null = null) { this.wallet = new Wallet(memoryStore(saved)); }
  save(): SaveData { return { best: this.progress.export(), wallet: this.wallet.export(), profile: this.profile.export() }; }
  load(s: SaveData) { this.progress.adopt(s.best); this.wallet.adopt(s.wallet); this.profile.adopt(s.profile); }
}

describe('playing on two phones', () => {
  it('adds up coins from both, without losing or doubling any', () => {
    const a = new Phone(), b = new Phone();
    a.wallet.add({ coins: 1000, diamonds: 10 });
    let cloud = a.save();
    b.load(mergeSaves(b.save(), cloud));
    expect(b.wallet.coins).toBe(1050);
    // Both phones play and spend while offline.
    a.wallet.add({ coins: 20, diamonds: 1 });
    b.wallet.add({ coins: 30, diamonds: 2 });
    b.wallet.buy('tap-ripple');
    for (let i = 0; i < 3; i++) { // syncing again and again changes nothing
      cloud = mergeSaves(a.save(), cloud); a.load(cloud);
      cloud = mergeSaves(b.save(), cloud); b.load(cloud);
    }
    a.load(mergeSaves(a.save(), cloud));
    for (const p of [a, b]) {
      expect([p.wallet.coins, p.wallet.diamonds]).toEqual([1050 + 20 + 30 - 200, 13]);
      expect(p.wallet.owns('tap-ripple')).toBe(true);
    }
  });

  it('gives the starting coins once, not once per phone', () => {
    const a = new Phone(), b = new Phone();
    expect(mergeSaves(a.save(), b.save()).wallet.ledger).toEqual({});
    a.load(mergeSaves(a.save(), b.save()));
    expect(a.wallet.coins).toBe(50);
  });

  it('keeps the best result of every level', () => {
    const a = new Phone(), b = new Phone();
    a.progress.record(1, 3, 5); a.progress.record(2, 1, 9);
    b.progress.record(1, 1, 4); b.progress.record(2, 2, 12); b.progress.record(3, 2, 8);
    expect(mergeSaves(a.save(), b.save()).best).toEqual({ 1: { stars: 3, moves: 4 }, 2: { stars: 2, moves: 9 }, 3: { stars: 2, moves: 8 } });
  });

  it('gives the same answer in either order', () => {
    const a = new Phone(), b = new Phone();
    a.wallet.add({ coins: 500, diamonds: 50 }); a.wallet.buy('tap-ripple'); a.wallet.collectDaily(new Date(2027, 0, 5));
    b.wallet.add({ coins: 9, diamonds: 99 }); b.wallet.buy('back-night'); b.wallet.collectDaily(new Date(2027, 0, 6));
    b.profile.change('Asha', 4);
    a.wallet.adopt({ ...a.wallet.export(), inUseAt: 5 }); b.wallet.adopt({ ...b.wallet.export(), inUseAt: 9 });
    const [x, y] = [mergeSaves(a.save(), b.save()), mergeSaves(b.save(), a.save())];
    expect(x).toEqual(y);
    expect(x.profile.name).toBe('Asha');
    expect(x.wallet.daily.day).toBe('2027-01-06');
    expect(x.wallet.inUse).toEqual({ back: 'back-night' });
  });

  it('pays each friend reward once', () => {
    const a = new Phone(), b = new Phone();
    expect(a.wallet.addBonus('friend1')).toBe(true);
    expect(a.wallet.addBonus('friend1')).toBe(false);
    b.wallet.addBonus('friend1');
    b.load(mergeSaves(a.save(), b.save()));
    expect(b.wallet.diamonds).toBe(50);
  });
});

it('keeps the money of players from before cloud saves', () => {
  for (const [coins, diamonds] of [[5450, 485], [12, 0]]) {
    const store = memoryStore(JSON.stringify({ money: { coins, diamonds }, owned: ['tap-hearts'], inUse: { tap: 'tap-hearts' }, daily: { day: '2027-01-01', streak: 3 } }));
    for (const w of [new Wallet(store), new Wallet(store)]) {
      expect([w.coins, w.diamonds, w.using('tap')]).toEqual([coins, diamonds, 'tap-hearts']);
    }
  }
});

it('cleans nicknames, in any language', () => {
  expect(cleanName('  <b>Asha</b>  ')).toBe('bAshab');
  expect(cleanName('आशा  १२')).toBe('आशा १२');
  expect(cleanName('@@@')).toBe('');
  expect(cleanName('x'.repeat(40))).toHaveLength(16);
  const p = new Profile(memoryStore());
  const before = p.name;
  p.change('!!!', 3);
  expect(p.name).toBe(before);
});
