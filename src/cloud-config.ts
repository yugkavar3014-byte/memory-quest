import type { FirebaseOptions } from 'firebase/app';

// ==========================================================================
//  Online settings. See FIREBASE_SETUP.md for how to get them.
//  These values are not secret: they only say which project to talk to.
//  firestore.rules is what keeps players' data safe.
// ==========================================================================

/** The game's Firebase project. Set to null to switch all online features off. */
const PROJECT: FirebaseOptions | null = {
  apiKey: 'AIzaSyAmNCrYVeDgIyEcVIVirtoq1RM0oNHIJNI',
  authDomain: 'memory-quest-df472.firebaseapp.com',
  projectId: 'memory-quest-df472',
  storageBucket: 'memory-quest-df472.firebasestorage.app',
  messagingSenderId: '909312662569',
  appId: '1:909312662569:web:8641652fb88cf23eb71038',
};

/** Turn on after setting up the Facebook app. */
export const FACEBOOK_LOGIN = false;

/** The game's public web address, such as "https://example.web.app/". Used in shared links. */
export const SITE_URL = '';

/** True only in test builds, which talk to practice servers on this computer. */
export const EMULATOR = import.meta.env.VITE_EMULATOR === '1';
export const CLOUD: FirebaseOptions | null = EMULATOR ? { apiKey: 'demo', projectId: 'demo-memory-quest', authDomain: 'localhost' } : PROJECT;
