# Memory Quest

A card-matching memory game with 1000 levels in 20 worlds.
Phases 1 to 4 of `PLAN.md` are done, and the Android app is being prepared
(see [STORE.md](STORE.md)). Login and cloud saves are built, and
switch on after the steps in [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

- `npm install`: download the tools (first time only)
- `npm run dev`: play it on your computer while you change it
- `npm test`: check the rules and levels
- `npm run test:cloud`: check saves, friends and the safety rules on practice
  servers (needs Java 21 or newer)
- `npm run build`: make the finished game, one file at `dist/index.html`

Where things are, in `src/`:

- `economy.ts`: **every price and reward. Change the numbers here.**
- `wallet.ts`: saves coins, diamonds, bought items and daily rewards
- `shop.ts`, `looks.ts`, `effects.ts`: the shop, and how its items look
- `cloud-config.ts`: online settings
- `cloud.ts`: everything that talks to Firebase. `online.ts`: the profile screen
- `save.ts`: joins saves from two devices without losing or doubling anything
- `challenge.ts`, `share.ts`: links and pictures for friends
- `native.ts`: what works differently in the phone app
- `levels.ts`: the rules that make all 1000 levels. **Tune difficulty here.**
- `game.ts`: the matching rules, and twists such as ice and bombs
- `twists.ts`: what players read about each twist
- `worlds.ts`: the name, colours and card backs of each world
- `symbols.ts`: the card pictures
- `progress.ts`: saving stars and unlocked levels on the device
- `sound.ts`: sound effects
- `main.ts` and `style.css`: what you see on screen

Every player gets the same cards on levels 1 to 500. Tests guard this: once
the game is released, if a "frozen" test fails, undo the change that caused it.
`tests/fair.test.ts` has a simulated player that plays every level, so no level
is impossible.

**Before release:** set `TESTING` to `false` in `src/main.ts`. On the public
address it only works with `?test` at the end. It shows the
switch that opens every level and the button that gives free coins.
