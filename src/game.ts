import { seededRandom, shuffle } from './rng';
import { BOMB, KEY } from './symbols';
import type { CardSpec } from './levels';

// The rules of the game, with no drawing code, so they are easy to test.
export interface Card extends CardSpec {
  id: number;
  state: 'down' | 'up' | 'matched';
  /** True once a bomb has been turned over: the next tap on it costs time. */
  armed: boolean;
}
/**
 * pick: a card was turned over and the set isn't complete yet.
 * crack: ice broke. locked: needs the key. bomb: a bomb was found. boom: it went off.
 */
export type FlipResult = 'ignored' | 'pick' | 'match' | 'miss' | 'win' | 'crack' | 'locked' | 'bomb' | 'boom';
export interface Rules { group: 2 | 3; cols: number; swap: boolean; slide: boolean; random: () => number }

const SWAP_EVERY = 3;  // mistakes
const SLIDE_EVERY = 4; // moves

export class Game {
  readonly cards: Card[];
  readonly rules: Rules;
  /** One move = one try at a set. Bombs, ice and locks don't count. */
  moves = 0;
  misses = 0;
  /** True while a mistake is showing or cards are about to move: taps are ignored until settle(). */
  busy = false;
  private picks: Card[] = [];
  private cover: Card[] = [];
  private due: 'swap' | 'slide' | null = null;

  constructor(deck: CardSpec[], rules: Partial<Rules> = {}) {
    this.cards = deck.map((c, id) => ({ ...c, id, state: 'down', armed: false }));
    this.rules = { group: 2, cols: 2, swap: false, slide: false, random: seededRandom(1), ...rules };
  }

  get won(): boolean {
    return this.cards.every((c) => c.state === 'matched' || c.symbol === BOMB);
  }
  get setsLeft(): number {
    return this.cards.filter((c) => c.state !== 'matched' && c.symbol !== BOMB).length / this.rules.group;
  }

  flip(i: number): FlipResult {
    const card = this.cards[i];
    if (!card || card.state !== 'down' || this.busy) return 'ignored';
    if (card.locked) return 'locked';
    if (card.ice) { card.ice = false; return 'crack'; }

    card.state = 'up';
    if (card.symbol === BOMB) {
      this.cover = [card];
      this.busy = true;
      if (card.armed) return 'boom';
      card.armed = true;
      return 'bomb';
    }

    this.picks.push(card);
    if (card.symbol !== this.picks[0].symbol) return this.endMove('miss');
    if (this.picks.length < this.rules.group) return 'pick';
    for (const c of this.picks) c.state = 'matched';
    if (card.symbol === KEY) for (const c of this.cards) c.locked = false;
    return this.endMove(this.won ? 'win' : 'match');
  }

  private endMove(result: 'match' | 'miss' | 'win'): FlipResult {
    this.moves++;
    if (result === 'miss') { this.misses++; this.cover = this.picks; this.busy = true; }
    this.picks = [];
    if (result === 'win') return result;
    if (this.rules.swap && result === 'miss' && this.misses % SWAP_EVERY === 0) this.due = 'swap';
    if (this.rules.slide && this.moves % SLIDE_EVERY === 0) this.due = 'slide';
    if (this.due) this.busy = true;
    return result;
  }

  /** Turns a mistake face-down again and makes any move that is due. Returns the cards that changed place. */
  settle(): Card[] {
    for (const c of this.cover) c.state = 'down';
    this.cover = [];
    this.busy = false;
    const due = this.due;
    this.due = null;
    return due === 'swap' ? this.swapTwo() : due === 'slide' ? this.slideRow() : [];
  }

  private swapTwo(): Card[] {
    const down = this.cards.filter((c) => c.state === 'down');
    if (down.length < 3) return [];
    const [a, b] = shuffle(down, this.rules.random);
    const i = this.cards.indexOf(a), j = this.cards.indexOf(b);
    this.cards[i] = b;
    this.cards[j] = a;
    return [a, b];
  }

  /** Moves one row a step to the right; the last card goes round to the front. */
  private slideRow(): Card[] {
    const { cols, random } = this.rules;
    const starts = this.cards.map((_, i) => i).filter((i) => i % cols === 0 && this.cards.slice(i, i + cols).some((c) => c.state === 'down'));
    if (!starts.length) return [];
    const start = starts[Math.floor(random() * starts.length)];
    const row = this.cards.slice(start, start + cols);
    this.cards.splice(start, cols, row[cols - 1], ...row.slice(0, -1));
    return row;
  }

  /** The card the tutorial hand should point at, or -1 if there is none. */
  guide(): number {
    if (this.busy) return -1;
    if (!this.picks.length) return this.cards.findIndex((c) => c.state === 'down');
    return this.cards.findIndex((c) => c.state === 'down' && c.symbol === this.picks[0].symbol);
  }
}

