import { LAST_FIXED_LEVEL } from './levels';

/** A result a friend shared. `code` is their friend code, if they are logged in. */
export interface Challenge { code: string | null; level: number; moves: number; stars: number }

// Links end in #c-CODE-137-22-3 (challenge) or #i-CODE (invitation).
export const challengeHash = (c: Challenge): string => `#c-${c.code ?? '0'}-${c.level}-${c.moves}-${c.stars}`;
export const inviteHash = (code: string): string => `#i-${code}`;

/** Reads a link. Links can be written by anyone, so everything is checked. */
export function readLink(hash: string): { challenge: Challenge | null; code: string | null } {
  const code = '[A-HJKMNP-Z2-9]{8}';
  const invite = new RegExp(`^#i-(${code})$`).exec(hash);
  if (invite) return { challenge: null, code: invite[1] };
  const m = new RegExp(`^#c-(0|${code})-(\\d{1,3})-(\\d{1,3})-([123])$`).exec(hash);
  if (!m) return { challenge: null, code: null };
  const friend = m[1] === '0' ? null : m[1];
  const [level, moves, stars] = m.slice(2).map(Number);
  // Only fixed levels are fair to compare. Nobody can finish in no moves.
  const fair = level >= 1 && level <= LAST_FIXED_LEVEL && moves >= 1;
  return { challenge: fair ? { code: friend, level, moves, stars } : null, code: friend };
}
