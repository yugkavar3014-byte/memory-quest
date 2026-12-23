import { LEVEL_COUNT } from './levels';

export interface Best { stars: number; moves: number }
type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const PROGRESS_KEY = 'memory-quest:v1';
const KEY = PROGRESS_KEY;

const isBest = (b: any): b is Best =>
  !!b && [1, 2, 3].includes(b.stars) && Number.isInteger(b.moves) && b.moves > 0;

/** Remembers finished levels and settings on this device. */
export class Progress {
  private results: Record<number, Best> = {};
  private isMuted = false;
  /** Losses in a row, for the one level the player is stuck on. */
  private stuck = { level: 0, losses: 0 };
  /** Testing only: opens every level and saves no results. Not remembered. */
  openAll = false;

  constructor(private store: Store) {
    try {
      const data = JSON.parse(store.getItem(KEY) ?? 'null');
      this.isMuted = data?.muted === true;
      this.read(data?.best);
      const s = data?.stuck;
      if (Number.isInteger(s?.level) && Number.isInteger(s?.losses)) this.stuck = { level: s.level, losses: s.losses };
    } catch { /* Nothing saved, or it can't be read: start fresh. */ }
  }

  private read(best: any) {
    this.results = {};
    for (let n = 1; n <= LEVEL_COUNT; n++) {
      const b = best?.[n];
      if (isBest(b)) this.results[n] = { stars: b.stars, moves: b.moves };
    }
  }

  /** For cloud saves. */
  export(): Record<number, Best> { return { ...this.results }; }
  adopt(best: unknown): void { this.read(best); this.save(); }

  best(level: number): Best | undefined { return this.results[level]; }
  isOpen(level: number): boolean { return this.openAll || level === 1 || !!this.results[level - 1]; }
  totalStars(from = 1, to = LEVEL_COUNT): number {
    let sum = 0;
    for (let n = from; n <= to; n++) sum += this.results[n]?.stars ?? 0;
    return sum;
  }

  /** The first unfinished level (or the last level when all are done). */
  nextLevel(): number {
    for (let n = 1; n <= LEVEL_COUNT; n++) if (!this.results[n]) return n;
    return LEVEL_COUNT;
  }

  record(level: number, stars: number, moves: number): void {
    if (this.stuck.level === level) this.stuck = { level: 0, losses: 0 };
    if (this.openAll) return;
    const old = this.results[level];
    this.results[level] = {
      stars: Math.max(stars, old?.stars ?? 0),
      moves: Math.min(moves, old?.moves ?? Infinity),
    };
    this.save();
  }

  recordLoss(level: number): void {
    this.stuck = { level, losses: (this.stuck.level === level ? this.stuck.losses : 0) + 1 };
    this.save();
  }
  losses(level: number): number { return this.stuck.level === level ? this.stuck.losses : 0; }

  get muted(): boolean { return this.isMuted; }
  set muted(value: boolean) { this.isMuted = value; this.save(); }

  private save(): void {
    try {
      this.store.setItem(KEY, JSON.stringify({ best: this.results, muted: this.isMuted, stuck: this.stuck }));
    } catch { /* Storage is blocked: progress lasts until the game closes. */ }
  }
}
