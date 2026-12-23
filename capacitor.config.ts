import { existsSync } from 'node:fs';
import type { CapacitorConfig } from '@capacitor/cli';

// Google login needs android/app/google-services.json from Firebase. Without
// that file the login plugin would crash the app, so it's left out.
const login = existsSync('android/app/google-services.json') ? ['@capacitor-firebase/authentication'] : [];

const config: CapacitorConfig = {
  appId: 'com.yugkavar.memoryquest', // can't be changed after the first upload to Google Play
  appName: 'Memory Quest',
  webDir: 'dist',
  includePlugins: ['@capacitor/app', '@capacitor/share', '@capacitor/filesystem', ...login],
  plugins: {
    SystemBars: { style: 'DARK' },
    FirebaseAuthentication: { skipNativeAuth: true, providers: ['google.com'] },
  },
};
export default config;
