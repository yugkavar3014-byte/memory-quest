import type { Best } from './progress';
import type { Slot } from './economy';

// Everything about a player that goes to the cloud, and how two copies are
// joined. Joining never loses anything: the best result of each level wins,
// and coins are added up per device, so playing on two phones can't lose or
// double them.

/** What one device has earned and spent, ever. These numbers only go up. */
export interface Ledger { coinsIn: number; coinsOut: number; diamondsIn: number; diamondsOut: number }
export interface WalletData {
  ledger: Record<string, Ledger>;
  owned: string[];
  /** Friend rewards already received: each id counts once. */
  bonuses: string[];
  daily: { day: string; streak: number };
  inUse: Partial<Record<Slot, string>>;
  inUseAt: number;
}
export interface ProfileData { name: string; avatar: number; at: number }
export interface SaveData { best: Record<number, Best>; wallet: WalletData; profile: ProfileData }

const union = (a: string[], b: string[]) => [...new Set([...a, ...b])].sort();

export function mergeSaves(a: SaveData, b: SaveData): SaveData {
  const best = { ...a.best };
  for (const [key, theirs] of Object.entries(b.best)) {
    const level = Number(key), ours = best[level];
    best[level] = ours ? { stars: Math.max(ours.stars, theirs.stars), moves: Math.min(ours.moves, theirs.moves) } : theirs;
  }
  const ledger = { ...a.wallet.ledger };
  for (const [device, l] of Object.entries(b.wallet.ledger)) {
    const o = ledger[device];
    ledger[device] = o ? {
      coinsIn: Math.max(o.coinsIn, l.coinsIn), coinsOut: Math.max(o.coinsOut, l.coinsOut),
      diamondsIn: Math.max(o.diamondsIn, l.diamondsIn), diamondsOut: Math.max(o.diamondsOut, l.diamondsOut),
    } : l;
  }
  const [da, db] = [a.wallet.daily, b.wallet.daily];
  const looks = b.wallet.inUseAt > a.wallet.inUseAt ? b.wallet : a.wallet;
  return {
    best,
    wallet: {
      ledger,
      owned: union(a.wallet.owned, b.wallet.owned),
      bonuses: union(a.wallet.bonuses, b.wallet.bonuses),
      daily: db.day > da.day || (db.day === da.day && db.streak > da.streak) ? db : da,
      inUse: looks.inUse,
      inUseAt: looks.inUseAt,
    },
    profile: b.profile.at > a.profile.at ? b.profile : a.profile,
  };
}
