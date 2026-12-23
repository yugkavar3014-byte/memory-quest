import { WORLD_SIZE } from './levels';

// ==========================================================================
//  ALL PRICES AND REWARDS ARE IN THIS FILE. Change the numbers to tune them.
// ==========================================================================

export interface Money { coins: number; diamonds: number }
export type Currency = keyof Money;

export const REWARDS = {
  start: { coins: 50, diamonds: 0 },   // what a new player begins with
  finish: 10,                          // coins for finishing a level the first time
  perStar: 5,                          // extra coins for each star
  perWorld: 1,                         // extra coins for each world already finished
  replay: 2,                           // coins for finishing a level again
  threeStars: 1,                       // diamonds, the first time a level gets 3 stars
  boss: { coins: 75, diamonds: 10 },   // extra, the first time a boss is beaten
};

/** Seven days in a row. Missing a day starts again at day 1. */
export const DAILY: Money[] = [
  { coins: 20, diamonds: 0 }, { coins: 30, diamonds: 0 }, { coins: 40, diamonds: 1 }, { coins: 50, diamonds: 0 },
  { coins: 60, diamonds: 2 }, { coins: 80, diamonds: 0 }, { coins: 100, diamonds: 20 },
];
export const DAILY_AFTER_LEVEL = 3; // new players finish the tutorial first

/** Diamonds for each friend who joins and finishes this level. The new friend gets the same. */
export const REFERRAL = { diamonds: 50, level: 5, mostFriends: 20 };

const HINT = { price: 30, perWorld: 2 };

/** Shop suggestions: at most one, after this many wins. "No thanks" makes the next wait longer. */
export const OFFER = { everyWins: 3, winsAfterNoThanks: 10 };

export type Slot = 'tap' | 'theme' | 'back' | 'flip' | 'party';
export interface Item { id: string; slot: Slot; name: string; price: number; currency: Currency }
const item = (slot: Slot, id: string, name: string, price: number, currency: Currency): Item => ({ slot, id, name, price, currency });

// Never change an id: players' purchases are saved under it.
export const ITEMS: Item[] = [
  item('tap', 'tap-ripple', 'Ripple', 200, 'coins'),
  item('tap', 'tap-sparkle', 'Sparkle', 300, 'coins'),
  item('tap', 'tap-hearts', 'Hearts', 600, 'coins'),
  item('tap', 'tap-petals', 'Petals', 900, 'coins'),
  item('tap', 'tap-fire', 'Fire', 1400, 'coins'),
  item('tap', 'tap-lightning', 'Lightning', 2000, 'coins'),
  item('theme', 'theme-midnight', 'Midnight', 15, 'diamonds'),
  item('theme', 'theme-rose', 'Rose garden', 20, 'diamonds'),
  item('theme', 'theme-tea', 'Tea hills', 25, 'diamonds'),
  item('theme', 'theme-peacock', 'Peacock', 35, 'diamonds'),
  item('theme', 'theme-palace', 'Golden palace', 50, 'diamonds'),
  item('back', 'back-rangoli', 'Rangoli', 10, 'diamonds'),
  item('back', 'back-night', 'Night sky', 15, 'diamonds'),
  item('back', 'back-paisley', 'Paisley', 20, 'diamonds'),
  item('back', 'back-feather', 'Peacock feather', 30, 'diamonds'),
  item('back', 'back-elephant', 'Royal elephant', 40, 'diamonds'),
  item('flip', 'flip-tumble', 'Tumble', 15, 'diamonds'),
  item('flip', 'flip-spin', 'Double spin', 25, 'diamonds'),
  item('flip', 'flip-jump', 'Jump', 35, 'diamonds'),
  item('party', 'party-stars', 'Star burst', 15, 'diamonds'),
  item('party', 'party-flowers', 'Flower shower', 25, 'diamonds'),
  item('party', 'party-fireworks', 'Fireworks', 40, 'diamonds'),
];
export const itemById = (id: string): Item | undefined => ITEMS.find((i) => i.id === id);

/** Sold for real money in Phase 6. Prices are decided then. */
export const COIN_PACKS = [
  { name: 'Pouch of coins', coins: 500 }, { name: 'Box of coins', coins: 1500 }, { name: 'Chest of coins', coins: 5000 },
];

const worldIndex = (level: number) => Math.floor((level - 1) / WORLD_SIZE);
export const hintPrice = (level: number): number => HINT.price + HINT.perWorld * worldIndex(level);

/** What a win pays. `before` is the best star count so far (0 = never finished). */
export function rewardFor(level: number, stars: number, before: number): Money {
  const newStars = Math.max(0, stars - before);
  let coins = newStars * REWARDS.perStar;
  let diamonds = stars === 3 && before < 3 ? REWARDS.threeStars : 0;
  if (before > 0) return { coins: coins + REWARDS.replay, diamonds };
  coins += REWARDS.finish + REWARDS.perWorld * worldIndex(level);
  if (level % WORLD_SIZE === 0) { coins += REWARDS.boss.coins; diamonds += REWARDS.boss.diamonds; }
  return { coins, diamonds };
}
