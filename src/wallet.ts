import { DAILY, ITEMS, OFFER, REFERRAL, REWARDS, itemById, rewardFor, type Item, type Money, type Slot } from './economy';
import type { Ledger, WalletData } from './save';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const WALLET_KEY = 'memory-quest:wallet:v1';
const KEY = WALLET_KEY;
const newDevice = () => Array.from({ length: 12 }, () => Math.floor(Math.random() * 36).toString(36)).join('');
const emptyLedger = (): Ledger => ({ coinsIn: 0, coinsOut: 0, diamondsIn: 0, diamondsOut: 0 });
const whole = (n: unknown): number => (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0);

/** The player's own calendar day, such as "2026-01-31". */
export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Coins, diamonds, bought items and daily rewards on this device. */
export class Wallet {
  /** This device's id. Each device keeps its own line in the ledger. */
  private device = newDevice();
  private ledger: Record<string, Ledger> = {};
  private owned = new Set<string>();
  private bonuses = new Set<string>();
  private inUseAt = 0;
  private inUse: Partial<Record<Slot, string>> = {};
  private daily = { day: '', streak: 0 };
  private winsToOffer = OFFER.everyWins;

  /** `finished` = levels won before the wallet existed, so those players get their rewards too. */
  constructor(private store: Store, finished: { level: number; stars: number }[] = []) {
    let data: any = null;
    try { data = JSON.parse(store.getItem(KEY) ?? 'null'); } catch { /* unreadable: start fresh */ }
    if (data && typeof data === 'object' && (data.money || data.ledger)) {
      if (/^[a-z0-9]{12}$/.test(data.device)) this.device = data.device;
      this.read(data);
      if (data.money && !data.ledger) { // saved before cloud saves existed
        const change = whole(data.money.coins) - REWARDS.start.coins;
        this.ledger[this.device] = { coinsIn: Math.max(0, change), coinsOut: Math.max(0, -change), diamondsIn: whole(data.money.diamonds), diamondsOut: 0 };
        this.save();
      }
      this.winsToOffer = Math.min(OFFER.winsAfterNoThanks, whole(data.winsToOffer));
    } else {
      for (const f of finished) this.gain(rewardFor(f.level, f.stars, 0));
      this.save();
    }
  }

  private read(data: any) {
    this.ledger = {};
    for (const [device, l] of Object.entries<any>(data?.ledger ?? {})) {
      if (/^[a-z0-9]{12}$/.test(device)) this.ledger[device] = { coinsIn: whole(l?.coinsIn), coinsOut: whole(l?.coinsOut), diamondsIn: whole(l?.diamondsIn), diamondsOut: whole(l?.diamondsOut) };
    }
    const texts = (x: unknown) => (Array.isArray(x) ? x.filter((v): v is string => typeof v === 'string') : []);
    this.owned = new Set(texts(data?.owned).filter((id) => itemById(id)));
    this.bonuses = new Set(texts(data?.bonuses));
    this.inUse = {};
    for (const i of ITEMS) if (this.owned.has(i.id) && data?.inUse?.[i.slot] === i.id) this.inUse[i.slot] = i.id;
    this.inUseAt = whole(data?.inUseAt);
    this.daily = /^\d{4}-\d\d-\d\d$/.test(data?.daily?.day) ? { day: data.daily.day, streak: whole(data.daily.streak) } : { day: '', streak: 0 };
  }

  /** For cloud saves. */
  export(): WalletData {
    return { ledger: structuredClone(this.ledger), owned: [...this.owned], bonuses: [...this.bonuses], daily: { ...this.daily }, inUse: { ...this.inUse }, inUseAt: this.inUseAt };
  }
  adopt(data: unknown): void { this.read(data); this.save(); }

  private sum(key: keyof Ledger): number { return Object.values(this.ledger).reduce((n, l) => n + l[key], 0); }
  get coins(): number { return Math.max(0, REWARDS.start.coins + this.sum('coinsIn') - this.sum('coinsOut')); }
  get diamonds(): number {
    return Math.max(0, REWARDS.start.diamonds + this.bonuses.size * REFERRAL.diamonds + this.sum('diamondsIn') - this.sum('diamondsOut'));
  }

  private get mine(): Ledger { return (this.ledger[this.device] ??= emptyLedger()); }
  private gain(m: Money) { this.mine.coinsIn += m.coins; this.mine.diamondsIn += m.diamonds; }

  /** Friend reward: each id pays once, on all devices together. Returns whether it was new. */
  addBonus(id: string): boolean {
    if (this.bonuses.has(id) || this.bonuses.size > REFERRAL.mostFriends) return false;
    this.bonuses.add(id);
    this.save();
    return true;
  }
  add(m: Money): void { this.gain(m); this.save(); }

  /** Takes coins if there are enough. Returns whether it worked. */
  spendCoins(price: number): boolean {
    if (this.coins < price) return false;
    this.mine.coinsOut += price;
    this.save();
    return true;
  }

  // ---------- Shop ----------
  owns(id: string): boolean { return this.owned.has(id); }
  using(slot: Slot): string | null { return this.inUse[slot] ?? null; }
  missing(i: Item): number { return Math.max(0, i.price - this[i.currency]); }

  /** Buys an item and starts using it. */
  buy(id: string): boolean {
    const i = itemById(id);
    if (!i || this.owned.has(id) || this.missing(i) > 0) return false;
    this.mine[i.currency === 'coins' ? 'coinsOut' : 'diamondsOut'] += i.price;
    this.owned.add(id);
    this.inUse[i.slot] = id;
    this.inUseAt = Date.now();
    this.save();
    return true;
  }

  /** `null` goes back to the look that comes with the game. */
  use(slot: Slot, id: string | null): void {
    if (id === null) delete this.inUse[slot];
    else if (this.owned.has(id) && itemById(id)?.slot === slot) this.inUse[slot] = id;
    this.inUseAt = Date.now();
    this.save();
  }

  // ---------- Suggestions after a win ----------
  /** Counts a win. Returns something the player can afford now, or null when it's not time to suggest. */
  offerAfterWin(random: () => number = Math.random): Item | null {
    this.winsToOffer = Math.max(0, this.winsToOffer - 1);
    const choices = ITEMS.filter((i) => !this.owned.has(i.id) && this.missing(i) === 0);
    const offer = this.winsToOffer === 0 && choices.length ? choices[Math.floor(random() * choices.length)] : null;
    if (offer) this.winsToOffer = OFFER.everyWins;
    this.save();
    return offer;
  }
  noThanks(): void { this.winsToOffer = OFFER.winsAfterNoThanks; this.save(); }

  // ---------- Daily reward ----------
  /** The day (0-6) waiting to be collected, or null if today's is taken. */
  dailyDay(now = new Date()): number | null {
    if (this.daily.day >= dayKey(now)) return null; // taken today, or the clock was turned back
    const yesterday = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
    return this.daily.day === yesterday ? this.daily.streak % DAILY.length : 0;
  }
  collectDaily(now = new Date()): Money | null {
    const day = this.dailyDay(now);
    if (day === null) return null;
    this.daily = { day: dayKey(now), streak: day + 1 };
    this.gain(DAILY[day]);
    this.save();
    return DAILY[day];
  }

  private save(): void {
    try {
      this.store.setItem(KEY, JSON.stringify({ device: this.device, winsToOffer: this.winsToOffer, ...this.export() }));
    } catch { /* Storage is blocked: it lasts until the game closes. */ }
  }
}
