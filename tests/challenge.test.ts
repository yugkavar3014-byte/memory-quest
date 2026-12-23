import { expect, it } from 'vitest';
import { challengeHash, inviteHash, readLink } from '../src/challenge';

it('reads its own links', () => {
  const c = { code: 'ABCDEFGH', level: 137, moves: 22, stars: 3 };
  expect(readLink(challengeHash(c))).toEqual({ challenge: c, code: 'ABCDEFGH' });
  expect(readLink(challengeHash({ ...c, code: null }))).toEqual({ challenge: { ...c, code: null }, code: null });
  expect(readLink(inviteHash('ABCDEFGH'))).toEqual({ challenge: null, code: 'ABCDEFGH' });
});
it.each(['', '#', '#level-3', '#c-0-501-9-3', '#c-0-0-9-3', '#c-0-5-0-3', '#c-0-5-9-4', '#c-<b>-5-9-3', '#i-abcdefgh', '#i-ABCDEFG1', '#c-0-5-9-3-x'])('ignores odd links: %s', (h) => {
  expect(readLink(h)).toEqual({ challenge: null, code: null });
});
