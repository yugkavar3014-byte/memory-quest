import { Capacitor } from '@capacitor/core';

// Things that work differently in the phone app than on the website.

export const IS_APP = Capacitor.isNativePlatform();
/** False in app builds made without google-services.json. */
export const CAN_LOG_IN = !IS_APP || Capacitor.isPluginAvailable('FirebaseAuthentication');

/** Google's own login sheet on the phone. Returns the token for Firebase. */
export async function googleToken(): Promise<string> {
  const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
  const { credential } = await FirebaseAuthentication.signInWithGoogle();
  if (!credential?.idToken) throw new Error('No token from Google');
  return credential.idToken;
}
export async function forgetGoogle(): Promise<void> {
  if (!IS_APP || !CAN_LOG_IN) return;
  const { FirebaseAuthentication } = await import('@capacitor-firebase/authentication');
  await FirebaseAuthentication.signOut();
}

const base64 = (file: File) => new Promise<string>((done, fail) => {
  const r = new FileReader();
  r.onload = () => done(String(r.result).split(',')[1]);
  r.onerror = () => fail(r.error);
  r.readAsDataURL(file);
});

export const canShare = IS_APP || !!navigator.share;

/** Opens the phone's share menu. Throws when sharing isn't possible; returns quietly if the player closes it. */
export async function share(text: string, file: File | null = null): Promise<void> {
  try {
    if (!IS_APP) {
      await navigator.share(file && navigator.canShare?.({ files: [file] }) ? { text, files: [file] } : { text });
      return;
    }
    const { Share } = await import('@capacitor/share');
    let files: string[] | undefined;
    if (file) {
      const { Directory, Filesystem } = await import('@capacitor/filesystem');
      files = [(await Filesystem.writeFile({ path: file.name, data: await base64(file), directory: Directory.Cache })).uri];
    }
    await Share.share({ text, files });
  } catch (e) {
    const { name, message } = e as Error;
    if (name === 'AbortError' || /cancel/i.test(message ?? '')) return;
    throw e;
  }
}

/** The phone's back button or gesture. `goBack` returns false when there is nowhere left to go. */
export async function onBack(goBack: () => boolean): Promise<void> {
  if (!IS_APP) return;
  const { App } = await import('@capacitor/app');
  await App.addListener('backButton', () => { if (!goBack()) void App.minimizeApp(); });
}
