import type { Twist } from './levels';
import { BOMB, HOURGLASS, KEY, familySymbol } from './symbols';

/** What players read about each twist. `pictures` are symbol numbers. */
export const TWISTS: Record<Twist, { name: string; short: string; text: string; pictures: number[] }> = {
  lookalikes: { name: 'Lookalikes', short: 'lookalikes', text: 'Some cards look almost the same. Check the details before you choose.', pictures: [familySymbol(0, 0), familySymbol(0, 1)] },
  hourglass: { name: 'Hourglass', short: 'hourglass', text: 'Match the hourglass cards to win 10 extra seconds.', pictures: [HOURGLASS] },
  peek: { name: 'First look', short: 'first look', text: 'All the cards show for a moment at the start. Remember as many as you can.', pictures: [0, 1, 2] },
  key: { name: 'Lock and key', short: 'locks', text: 'Cards with a lock stay shut. Match the key cards to open them all.', pictures: [KEY] },
  swap: { name: 'Swapping cards', short: 'swapping', text: 'After every third mistake, two hidden cards trade places. Watch where they go.', pictures: [8, 4] },
  triples: { name: 'Triples', short: 'triples', text: 'Find three of the same card, not two.', pictures: [21, 21, 21] },
  ice: { name: 'Ice cards', short: 'ice', text: 'Tap once to break the ice, then again to turn the card over.', pictures: [19] },
  bomb: { name: 'Bombs', short: 'bombs', text: 'The first time you find a bomb is only a warning. Turn the same one over again and you lose 5 seconds.', pictures: [BOMB] },
  slide: { name: 'Sliding rows', short: 'sliding rows', text: 'After every fourth move, one row slides a step to the right.', pictures: [22, 23, 24] },
};
