import type { FirebaseOptions } from 'firebase/app';

// ==========================================================================
//  Online settings. See FIREBASE_SETUP.md for how to get them.
//  These values are not secret: they only say which project to talk to.
//  firestore.rules is what keeps players' data safe.
// ==========================================================================

/** Paste your Firebase project's settings here. Until then, online features stay off. */
const PROJECT: FirebaseOptions | null = null;

/** Turn on after setting up the Facebook app. */
export const FACEBOOK_LOGIN = false;

/** The game's public web address, such as "https://example.web.app/". Used in shared links. */
export const SITE_URL = '';

/** True only in test builds, which talk to practice servers on this computer. */
export const EMULATOR = import.meta.env.VITE_EMULATOR === '1';
export const CLOUD: FirebaseOptions | null = EMULATOR ? { apiKey: 'demo', projectId: 'demo-memory-quest', authDomain: 'localhost' } : PROJECT;
