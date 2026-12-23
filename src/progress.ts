import { LEVEL_COUNT } from './levels';

export interface Best { stars: number; moves: number }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
const KEY = 'memory-quest:v1';

const isBest = (b: any): b is Best =>
  !!b && [1, 2, 3].includes(b.stars) && Number.isInteger(b.moves) && b.moves > 0;

/** Remembers finished levels and settings on this device. */
export class Progress {
  private results: Record<number, Best> = {};
  private isMuted = false;

  constructor(private store: Store) {
    try {
      const data = JSON.parse(store.getItem(KEY) ?? 'null');
      this.isMuted = data?.muted === true;
      for (let n = 1; n <= LEVEL_COUNT; n++) {
        const b = data?.best?.[n];
        if (isBest(b)) this.results[n] = { stars: b.stars, moves: b.moves };
      }
    } catch { /* Nothing saved, or it can't be read: start fresh. */ }
  }

  best(level: number): Best | undefined { return this.results[level]; }
  isOpen(level: number): boolean { return level === 1 || !!this.results[level - 1]; }
  totalStars(): number { return Object.values(this.results).reduce((sum, b) => sum + b.stars, 0); }

  /** The first unfinished level (or the last level when all are done). */
  nextLevel(): number {
    for (let n = 1; n <= LEVEL_COUNT; n++) if (!this.results[n]) return n;
    return LEVEL_COUNT;
  }

  record(level: number, stars: number, moves: number): void {
    const old = this.results[level];
    this.results[level] = {
      stars: Math.max(stars, old?.stars ?? 0),
      moves: Math.min(moves, old?.moves ?? Infinity),
    };
    this.save();
  }

  get muted(): boolean { return this.isMuted; }
  set muted(value: boolean) { this.isMuted = value; this.save(); }

  private save(): void {
    try {
      this.store.setItem(KEY, JSON.stringify({ best: this.results, muted: this.isMuted }));
    } catch { /* Storage is blocked: progress lasts until the game closes. */ }
  }
}
