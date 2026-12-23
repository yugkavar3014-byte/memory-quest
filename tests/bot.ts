import { Game } from '../src/game';
import { LAST_FIXED_LEVEL, dealLevel, levelConfig } from '../src/levels';
import { seededRandom, shuffle } from '../src/rng';
import { BOMB, KEY } from '../src/symbols';

export function newGame(level: number, dealRandom?: () => number): Game {
  const c = levelConfig(level);
  return new Game(dealLevel(level, level > LAST_FIXED_LEVEL ? dealRandom : undefined), {
    group: c.group, cols: c.cols, swap: c.twists.includes('swap'), slide: c.twists.includes('slide'), random: seededRandom(level + 1e6),
  });
}

/**
 * Plays a level like a person: remembers the last `memory` cards it saw and
 * never looks at hidden cards. Returns the moves used and seconds taken.
 */
export function playLevel(level: number, memory: number, random: () => number, secondsPerMove = 2.5) {
  const { group, twists } = levelConfig(level);
  const game = newGame(level, random);
  let seen: number[] = []; // card ids, oldest first
  let extra = 0;
  const see = (id: number) => { seen = [...seen.filter((x) => x !== id), id].slice(-memory); };
  if (twists.includes('peek')) shuffle(game.cards, random).slice(0, Math.min(5, memory)).forEach((c) => see(c.id));
  let taps = 0;
  while (!game.won) {
    if (++taps > 3000) return { moves: Infinity, seconds: Infinity }; // gave up
    const open = game.cards.filter((c) => c.state === 'down' && !c.locked);
    const known = open.filter((c) => seen.includes(c.id) && c.symbol !== BOMB);
    const picks = game.cards.filter((c) => c.state === 'up');
    const bySymbol = (s: number) => known.filter((c) => c.symbol === s);
    let choice;
    if (picks.length) choice = bySymbol(picks[0].symbol)[0];
    else choice = known.filter((c) => bySymbol(c.symbol).length >= group).sort((a, b) => Number(b.symbol === KEY) - Number(a.symbol === KEY))[0];
    const fresh = shuffle(open.filter((c) => !seen.includes(c.id)), random);
    choice ??= fresh[0] ?? open[0];
    const result = game.flip(game.cards.indexOf(choice));
    if (result === 'ignored' || result === 'locked') throw new Error(`Level ${level}: unexpected ${result}`);
    if (result === 'crack') { extra += 0.5; continue; }
    if (result === 'boom') extra += 5;
    if (result === 'bomb' || result === 'boom') extra += 1.5;
    see(choice.id);
    if (game.busy) game.settle();
  }
  return { moves: game.moves, seconds: game.moves * secondsPerMove * (group / 2) + extra };
}
