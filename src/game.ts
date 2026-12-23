// The rules of the game, with no drawing code, so they are easy to test.
export interface Card { symbol: number; state: 'down' | 'up' | 'matched' }
export type FlipResult = 'ignored' | 'first' | 'match' | 'miss' | 'win';

export class Game {
  readonly cards: Card[];
  /** One move = turning over two cards. */
  moves = 0;
  private first: number | null = null;
  private miss: [number, number] | null = null;

  constructor(symbols: number[]) {
    this.cards = symbols.map((symbol) => ({ symbol, state: 'down' }));
  }

  get won(): boolean {
    return this.cards.every((c) => c.state === 'matched');
  }

  flip(i: number): FlipResult {
    const card = this.cards[i];
    if (!card || card.state !== 'down' || this.miss) return 'ignored';
    card.state = 'up';
    if (this.first === null) {
      this.first = i;
      return 'first';
    }
    const other = this.cards[this.first];
    this.moves++;
    if (other.symbol === card.symbol) {
      other.state = card.state = 'matched';
      this.first = null;
      return this.won ? 'win' : 'match';
    }
    this.miss = [this.first, i];
    this.first = null;
    return 'miss';
  }

  /** Turns a wrong pair face-down again. Returns the cards that changed. */
  coverMiss(): number[] {
    const pair = this.miss ?? [];
    for (const i of pair) this.cards[i].state = 'down';
    this.miss = null;
    return [...pair];
  }

  /** The card the tutorial hand should point at, or -1 if there is none. */
  guide(): number {
    if (this.miss) return -1;
    if (this.first === null) return this.cards.findIndex((c) => c.state === 'down');
    const { symbol } = this.cards[this.first];
    return this.cards.findIndex((c, i) => i !== this.first && c.symbol === symbol);
  }
}
