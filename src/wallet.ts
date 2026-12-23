import { DAILY, ITEMS, OFFER, REWARDS, itemById, rewardFor, type Item, type Money, type Slot } from './economy';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'memory-quest:wallet:v1';
const whole = (n: unknown): number => (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0);

/** The player's own calendar day, such as "2026-01-31". */
export const dayKey = (d: Date): string =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

/** Coins, diamonds, bought items and daily rewards on this device. */
export class Wallet {
  private money: Money = { ...REWARDS.start };
  private owned = new Set<string>();
  private inUse: Partial<Record<Slot, string>> = {};
  private daily = { day: '', streak: 0 };
  private winsToOffer = OFFER.everyWins;

  /** `finished` = levels won before the wallet existed, so those players get their rewards too. */
  constructor(private store: Store, finished: { level: number; stars: number }[] = []) {
    let data: any = null;
    try { data = JSON.parse(store.getItem(KEY) ?? 'null'); } catch { /* unreadable: start fresh */ }
    if (data && typeof data === 'object' && data.money) {
      this.money = { coins: whole(data.money.coins), diamonds: whole(data.money.diamonds) };
      if (Array.isArray(data.owned)) this.owned = new Set(data.owned.filter((id: unknown) => typeof id === 'string' && itemById(id)));
      for (const i of ITEMS) if (this.owned.has(i.id) && data.inUse?.[i.slot] === i.id) this.inUse[i.slot] = i.id;
      if (/^\d{4}-\d\d-\d\d$/.test(data.daily?.day)) this.daily = { day: data.daily.day, streak: whole(data.daily.streak) };
      this.winsToOffer = Math.min(OFFER.winsAfterNoThanks, whole(data.winsToOffer));
    } else {
      for (const f of finished) this.gain(rewardFor(f.level, f.stars, 0));
      this.save();
    }
  }

  get coins(): number { return this.money.coins; }
  get diamonds(): number { return this.money.diamonds; }

  private gain(m: Money) { this.money.coins += m.coins; this.money.diamonds += m.diamonds; }
  add(m: Money): void { this.gain(m); this.save(); }

  /** Takes coins if there are enough. Returns whether it worked. */
  spendCoins(price: number): boolean {
    if (this.money.coins < price) return false;
    this.money.coins -= price;
    this.save();
    return true;
  }

  // ---------- Shop ----------
  owns(id: string): boolean { return this.owned.has(id); }
  using(slot: Slot): string | null { return this.inUse[slot] ?? null; }
  missing(i: Item): number { return Math.max(0, i.price - this.money[i.currency]); }

  /** Buys an item and starts using it. */
  buy(id: string): boolean {
    const i = itemById(id);
    if (!i || this.owned.has(id) || this.missing(i) > 0) return false;
    this.money[i.currency] -= i.price;
    this.owned.add(id);
    this.inUse[i.slot] = id;
    this.save();
    return true;
  }

  /** `null` goes back to the look that comes with the game. */
  use(slot: Slot, id: string | null): void {
    if (id === null) delete this.inUse[slot];
    else if (this.owned.has(id) && itemById(id)?.slot === slot) this.inUse[slot] = id;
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
      this.store.setItem(KEY, JSON.stringify({ money: this.money, owned: [...this.owned], inUse: this.inUse, daily: this.daily, winsToOffer: this.winsToOffer }));
    } catch { /* Storage is blocked: it lasts until the game closes. */ }
  }
}
