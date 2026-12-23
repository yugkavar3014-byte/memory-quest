# Memory Quest

A card-matching memory game. Phase 1: levels 1 to 20.

- `npm install`: download the tools (first time only)
- `npm run dev`: play it on your computer while you change it
- `npm test`: check the rules and levels
- `npm run build`: make the finished game, one file at `dist/index.html`

Where things are, in `src/`:

- `levels.ts`: grid sizes, timers and star goals. **Tune difficulty here.**
- `game.ts`: the matching rules
- `symbols.ts`: the card pictures
- `progress.ts`: saving stars and unlocked levels on the device
- `sound.ts`: sound effects
- `main.ts` and `style.css`: what you see on screen

Every player gets the same cards on the same level. A test guards this: if
"keeps released layouts frozen" fails, undo the change that caused it.
