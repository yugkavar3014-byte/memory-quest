# Putting Memory Quest on Google Play

## Decide before the first upload

- **Package name:** `com.yugkavar.memoryquest`. Players see it in the Play Store
  link. It can **never** be changed after the first upload. To change it before
  then, change it in `capacitor.config.ts` and `android/`.
- **Game name:** search the Play Store and a trademark register for "Memory
  Quest" first. The name can be changed later, but a clash can get a game removed.

## Store listing text

**App name** (up to 30 letters)

> Memory Quest: Card Match

**Short description** (up to 80 letters)

> Flip cards, find pairs and train your memory across 1000 colourful levels.

**Full description**

> How good is your memory? Turn over two cards, find every pair, and travel
> through 20 colourful worlds and 1000 levels.
>
> It starts simple. Then the cards freeze, hide behind locks, swap places and
> slide away.
>
> • 1000 levels in 20 worlds, from Mango Grove to Star Summit
> • New twists along the way: ice cards, bombs, locks, triples and more
> • A boss level at the end of every world
> • Up to three stars on every level
> • Collect coins and diamonds as you play
> • Unlock themes, card backs, tap animations and celebrations
> • A new daily reward every day
> • Send a friend a challenge: they get exactly the same cards as you
> • Play offline, as a guest, with no ads

Add this line once Google login works in the app:

> • Log in with Google to keep your progress safe on every phone

**Pictures**, in the `store` folder: `icon-512.png`, `feature-1024x500.png` and
`phone-1` to `phone-8`.

**Category:** Game, Puzzle. **Privacy policy:** <https://memory-quest-df472.web.app/privacy.html>

## Answers for the Play Console forms

Read each question yourself too: you are the one confirming the answers.

| Form | Answer |
|---|---|
| Ads | No ads |
| App access | All of it works without logging in |
| Target age | 13 and over. The bright pictures may lead Google to ask whether the game is for children. Choosing younger ages adds stricter rules |
| Content rating | No violence, no gambling, no user chat. Players choose a nickname that friends can see |
| News, health, finance, government | No |
| Account deletion address | <https://memory-quest-df472.web.app/delete-account.html> |
| Advertising ID | Not used |

**Data safety**, once Google login works in the app:

| Data | Collected | Shared | Needed? | Why |
|---|---|---|---|---|
| Name, email address, user ID | Yes | No | Optional | Account management |
| Photos (profile picture address from Google) | No: only an address, not a photo | No | | |
| Game progress ("Other actions" or "Other user-generated content") | Yes | No | Optional | App functionality |

Data is encrypted while it travels, and players can ask for it to be deleted.

## The signing key

`android/keystore.properties` and the `.jks` file prove that an update comes
from you. They are deliberately **not** in this project. Keep both in two safe,
private places. Never share or publish them.

## Google login inside the app

1. In Firebase: **gear, Project settings, General, Your apps, Add app, Android**.
2. Package name: `com.yugkavar.memoryquest`. Nickname: `Memory Quest`.
3. SHA-1, if it asks: `4A:05:B6:4B:5F:44:1A:68:44:17:C2:8C:FE:19:76:80:88:C9:E2:81`
4. Download `google-services.json`. It goes in `android/app/`.
5. After the first upload to Google Play, copy the **app signing key** SHA-1 from
   the Play Console's App signing page, and add it to the same Android app in
   Firebase. Without it, login fails in the version people download.

## Make a new version

1. In `android/app/build.gradle` raise `versionCode` by 1, and change `versionName`.
2. Put the two signing files in `android/`.
3. Run `npm run android` (needs Node 24, Java 21 and the Android tools).
4. Upload `android/app/build/outputs/bundle/release/app-release.aab`.
