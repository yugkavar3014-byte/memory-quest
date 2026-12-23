# Build Prompt: "Memory Quest" (working name), a 2D card-matching game with 1000 levels

> Copy everything below this line into Claude Code to start the build.

---

## Role and approach

You are building my first mobile game. I am a beginner, so explain each step briefly in plain words.

Work in phases. **Finish and show me each phase before you start the next one.**

Use these skills:
- `superpowers:brainstorming` to confirm the design with me first.
- `superpowers:writing-plans` to write a phase-by-phase plan.
- `superpowers:test-driven-development` for the game logic: level generator, matching rules and economy math.
- `frontend-design` for a polished, colourful, playful UI.
- The Playwright browser tools to play-test every phase in a phone-sized browser (390×844) and send me screenshots.
- Context7 to look up current docs before writing code for any library (Phaser or plain Canvas, Capacitor, Firebase).
- After each phase, publish a playable web preview with claude-artifacts so I can try it on my phone.

## Tech stack

All of these are free to start with:
- **Game:** HTML5 + TypeScript + Vite. Use plain DOM/CSS animations, or Phaser if you think it's better; tell me which and why.
- **Mobile apps:** wrap the web game with **Capacitor** to build an Android (Play Store) and an iOS (App Store) app from one codebase.
- **Login and cloud save:** Firebase Authentication (Google, Facebook, Guest/anonymous) and Firestore, on the free Spark plan.
- **Offline first:** the game must be fully playable offline. Save progress locally and sync to the cloud when logged in.
- **Payments:** none until the final phase (see Phase 6).

## The core game

- Cards lie face-down in a grid. Each pair shares a symbol.
- The player taps card 1 (it flips open), then taps card 2:
  - **Match:** both cards stay open for the rest of the level, with a small "pop" effect and a sound.
  - **No match:** both cards are shown for about 0.8 s, then flip back face-down.
- The level is complete when every pair is matched.
- **Fixed layouts for levels 1–500:** use a **seeded random shuffle** (seed = level number), so every player in the world sees exactly the same layout for a given level. Friends can then compare and challenge each other on the same level.
- **Levels 501–1000** are shuffled randomly on every attempt (the "master" tier).
- **Stars per level (1–3)** based on moves used and time taken. Stars encourage replaying levels.

## 1000 levels: the difficulty curve

Generate levels **from rules (procedurally)**, not by hand. A `levelConfig(level)` function returns the grid size, symbol set, timer, move limit and special mechanics. The game should get harder in small steps and introduce something new about every 25 levels:

| Levels | Grid / pairs | What's new |
|---|---|---|
| 1–10 | 2×2 → 3×4 | Tutorial, no timer, big friendly symbols |
| 11–50 | up to 4×4 | Relaxed timer appears |
| 51–100 | 4×5 | Move limit; **similar-looking symbols** (e.g. shades of one colour) |
| 101–200 | 4×6 | **Peek-start:** all cards shown for 2 s at the start, then hidden |
| 201–300 | 5×6 | **Shuffle-on-miss:** two unmatched cards swap places after every 3rd mistake |
| 301–400 | 6×6 | **Triples:** match 3 cards instead of 2 on some levels |
| 401–500 | 6×6+ | **Bomb card** (tapping it twice costs time); **Ice card** (needs two taps to flip) |
| 501–750 | mixed | Random layout every attempt; mechanics combined |
| 751–1000 | up to 6×8 | Fast timers, moving cards, combinations of all mechanics |

- **Boss level every 50 levels**, with a special background, music and a big reward.
- **Never a wall:** if a player fails the same level 3 times, offer a free hint.
- Group levels into **worlds of 50 levels**, each with its own theme (Ocean, Space, Candy, Jungle…). Show a scrolling level map.

## Rewards and economy

There are two currencies:

- **Coins** (common): earned on every completed level (more coins for more stars), from daily login and from boss levels. Coins buy:
  - **Tap animations** (sparkle, ripple, fire, hearts, lightning…), 200–2000 coins each
  - **Hints** (see below)
- **Diamonds** (rare): earned by getting 3 stars, finishing a world, boss levels, 7-day streaks and referrals. Diamonds unlock:
  - **Themes / app skins** (backgrounds, colour palettes)
  - **Card back designs** and **card flip animations**
  - **Match celebration effects**

The **Hint ("Card Info")** feature works like this: the player taps the bulb icon, then taps any face-down card, and it reveals that card's symbol for 1.5 s (or highlights its partner). Cost: 30 coins, rising slowly in later worlds.

Rules:
- Put all prices and reward numbers in **one config file** so I can tune them later.
- Make sure a normal player can earn enough coins to buy a hint every few levels without paying.

## The shop and suggestions after a level

- **Shop screen:** tabs for Tap Animations, Themes, Card Backs, Effects and Coin Packs. Coin Packs show "Coming soon" until Phase 6.
- After a level, show **at most one** friendly suggestion, and not after every level (e.g. every 3rd level, or when the player can afford something new): "You can now unlock ✨ Sparkle Tap for 300 coins!" Include a **Preview** button and an easy **No thanks**.
- Never block the "Next level" button.

## Making players stay and share

Retention features:
- Daily reward calendar (7-day streak, day 7 gives diamonds)
- Daily Challenge level (same for everyone, every day)
- Achievements (e.g. "100 matches", "No-mistake level")
- A gentle push notification for the daily reward (opt-in)

Sharing features:
- **"Challenge a friend":** share a link or image saying "I beat Level 137 in 22 moves ⭐⭐⭐ — can you?" This works because levels 1–500 have the same layout for everyone.
- **Referral code:** both players get 50 diamonds when a friend installs and finishes level 5.
- **Friends leaderboard** per level (fewest moves), for logged-in users.
- A beautiful **share card image** generated after boss levels.

## Login

- Login options: **Guest** (default, one tap, no friction), **Google** and **Facebook**.
- A guest can later link Google or Facebook **without losing progress**.
- **Sign in with Apple** on the iOS version: Apple generally requires a privacy-friendly login option when you offer Google or Facebook. Check the current App Store rules.
- Profile screen shows avatar, name, level reached, total stars and a "Delete account" button (required by both stores).

## Polish

- Smooth flip animations, haptic vibration on match and miss, satisfying sounds, background music per world, and a mute toggle.
- Tutorial for the first 3 levels using pointing hands, no long text.
- Settings: sound, music, vibration, language (English + Hindi to start), privacy policy link.
- Performance target: 60 fps on a cheap Android phone.

## Build phases (show me after each one)

1. **Core game:** grid, flip/match/mismatch, levels 1–20, seeded shuffle, stars, local save.
2. **All 1000 levels:** level generator, difficulty mechanics, world map, boss levels, with unit tests for the generator.
3. **Economy:** coins, diamonds, shop, tap animations, themes, hints, suggestions after a level.
4. **Login and cloud:** Firebase Guest/Google/Facebook, cloud save, leaderboard, referrals, sharing.
5. **Mobile build:** Capacitor Android and iOS builds, app icon, splash screen, store screenshots and store listing text.
6. **Payments (LAST):** stop and ask me before building anything here. For selling coins/diamonds inside the app, use **Google Play Billing** (Android) and **Apple In-App Purchase** (iOS), as the stores require for digital items, probably through a library like RevenueCat. Explain the options, fees and setup to me first.

## Rules for you

- Ask me before adding any paid service.
- Keep the code simple and well commented. I'm learning.
- Don't use copyrighted characters or art. All symbols must be original, emoji-based or free-licensed.
- Show me a playable preview at the end of every phase.
