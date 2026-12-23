import type { ProfileData } from './save';

type Store = Pick<Storage, 'getItem' | 'setItem'>;
export const PROFILE_KEY = 'memory-quest:profile:v1';
export const NAME_MAX = 16;
export const AVATARS = 32; // pictures 0-31 in symbols.ts

/** Letters (any language), numbers and single spaces only. */
export const cleanName = (raw: string): string =>
  raw.normalize('NFC').replace(/[^\p{L}\p{M}\p{N} ]/gu, '').replace(/ +/g, ' ').trim().slice(0, NAME_MAX).trim();

/** The nickname and picture friends see. Never the player's real name or photo. */
export class Profile {
  private data: ProfileData;
  constructor(private store: Store) {
    let raw: any = null;
    try { raw = JSON.parse(store.getItem(PROFILE_KEY) ?? 'null'); } catch { /* start fresh */ }
    this.data = { name: `Player ${1000 + Math.floor(Math.random() * 9000)}`, avatar: Math.floor(Math.random() * AVATARS), at: 0 };
    if (raw) this.adopt(raw); else this.save();
  }
  get name(): string { return this.data.name; }
  get avatar(): number { return this.data.avatar; }
  change(name: string, avatar: number): void {
    this.data = { name: cleanName(name) || this.data.name, avatar, at: Date.now() };
    this.save();
  }
  export(): ProfileData { return { ...this.data }; }
  adopt(raw: any): void {
    const name = typeof raw?.name === 'string' ? cleanName(raw.name) : '';
    if (!name || !Number.isInteger(raw.avatar) || raw.avatar < 0 || raw.avatar >= AVATARS) return;
    this.data = { name, avatar: raw.avatar, at: Number.isSafeInteger(raw.at) && raw.at > 0 ? raw.at : 0 };
    this.save();
  }
  private save() { try { this.store.setItem(PROFILE_KEY, JSON.stringify(this.data)); } catch { /* blocked */ } }
}
