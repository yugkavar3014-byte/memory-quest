import { initializeApp, type FirebaseOptions } from 'firebase/app';
import {
  FacebookAuthProvider, GoogleAuthProvider, browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, deleteUser,
  inMemoryPersistence, indexedDBLocalPersistence, initializeAuth, onAuthStateChanged, reauthenticateWithCredential, reauthenticateWithPopup, signInWithCredential, signInWithPopup, signOut,
  type Auth, type User,
} from 'firebase/auth';
import {
  collection, connectFirestoreEmulator, deleteDoc, doc, getDoc, getDocs, getFirestore, query, runTransaction, setDoc, updateDoc, where, writeBatch,
  type Firestore,
} from 'firebase/firestore/lite';
import { IS_APP, forgetGoogle, googleToken } from './native';
import { mergeSaves, type SaveData } from './save';

// All talking to Firebase happens here. The rest of the game doesn't know about it.

export type LoginWith = 'google' | 'facebook';
export interface PublicProfile { name: string; avatar: number; level: number; stars: number; /** best moves on levels 1, 2, 3...; 0 = not finished */ moves: string }
export interface Friend extends PublicProfile { uid: string }

export const CODE_PATTERN = /^[A-HJKMNP-Z2-9]{8}$/;
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O or 1/I/L, which look alike
const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(8)), (n) => LETTERS[n % LETTERS.length]).join('');
const pairId = (a: string, b: string) => (a < b ? `${a}_${b}` : `${b}_${a}`);
const provider = (w: LoginWith) => (w === 'google' ? new GoogleAuthProvider() : new FacebookAuthProvider());

export class Cloud {
  readonly auth: Auth;
  private db: Firestore;
  private code = '';

  constructor(options: FirebaseOptions, emulator = false, name?: string) {
    const app = initializeApp(options, name);
    this.auth = initializeAuth(app, { persistence: typeof window === 'undefined' ? inMemoryPersistence : [indexedDBLocalPersistence, browserLocalPersistence] });
    this.db = getFirestore(app);
    if (emulator) {
      connectAuthEmulator(this.auth, 'http://127.0.0.1:9099', { disableWarnings: true });
      connectFirestoreEmulator(this.db, '127.0.0.1', 8080);
    }
  }

  // ---------- Login ----------
  get user(): User | null { return this.auth.currentUser; }
  private get uid(): string {
    if (!this.user) throw new Error('Not logged in');
    return this.user.uid;
  }
  onUser(fn: (user: User | null) => void): void {
    onAuthStateChanged(this.auth, (u) => { this.code = ''; fn(u); });
  }
  async logIn(w: LoginWith): Promise<void> {
    // Google doesn't allow its login page inside apps, so the app uses the phone's own login.
    if (IS_APP) await signInWithCredential(this.auth, GoogleAuthProvider.credential(await googleToken()));
    else await signInWithPopup(this.auth, provider(w), browserPopupRedirectResolver);
  }
  /** Only works with the practice servers, which accept made-up players. */
  async testLogin(sub: string): Promise<void> {
    await signInWithCredential(this.auth, GoogleAuthProvider.credential(JSON.stringify({ sub, email: `${sub}@example.com`, email_verified: true })));
  }
  async logOut(): Promise<void> {
    await signOut(this.auth);
    await forgetGoogle().catch(() => {}); // so the next login can choose another account
  }

  // ---------- Saves ----------
  /** Joins this device's save with the one in the cloud, stores the result and returns it. */
  async sync(local: SaveData, clean: (raw: unknown) => SaveData): Promise<SaveData> {
    const ref = doc(this.db, 'saves', this.uid);
    return runTransaction(this.db, async (t) => {
      const before = (await t.get(ref)).data()?.data as string | undefined;
      let remote: SaveData | null = null;
      if (before) try { remote = clean(JSON.parse(before)); } catch { /* damaged copy: replace it */ }
      const joined = remote ? mergeSaves(local, remote) : local;
      const after = JSON.stringify(joined);
      if (after !== before) t.set(ref, { data: after });
      return joined;
    });
  }

  /** Publishes what friends may see. Makes a friend code the first time. Returns the code. */
  async publish(p: PublicProfile): Promise<string> {
    const ref = doc(this.db, 'profiles', this.uid);
    this.code ||= (await getDoc(ref)).data()?.code ?? '';
    if (this.code) await setDoc(ref, { ...p, code: this.code });
    else {
      const code = newCode();
      const batch = writeBatch(this.db);
      batch.set(doc(this.db, 'codes', code), { uid: this.uid });
      batch.set(ref, { ...p, code });
      await batch.commit();
      this.code = code;
    }
    return this.code;
  }

  // ---------- Friends ----------
  private async ownerOf(code: string): Promise<string | null> {
    if (!CODE_PATTERN.test(code)) return null;
    return (await getDoc(doc(this.db, 'codes', code))).data()?.uid ?? null;
  }
  private async friendIds(): Promise<string[]> {
    const found = await getDocs(query(collection(this.db, 'friendships'), where('uids', 'array-contains', this.uid)));
    return found.docs.map((d) => (d.data().uids as string[]).find((u) => u !== this.uid)!);
  }
  async addFriend(code: string): Promise<'added' | 'already' | 'yourself' | 'unknown'> {
    const other = await this.ownerOf(code);
    if (!other) return 'unknown';
    if (other === this.uid) return 'yourself';
    if ((await this.friendIds()).includes(other)) return 'already';
    await setDoc(doc(this.db, 'friendships', pairId(this.uid, other)), { uids: [this.uid, other].sort(), code });
    return 'added';
  }
  async removeFriend(uid: string): Promise<void> { await deleteDoc(doc(this.db, 'friendships', pairId(this.uid, uid))); }
  async friends(): Promise<Friend[]> {
    const ids = (await this.friendIds()).slice(0, 50);
    const all = await Promise.all(ids.map(async (uid) => ({ uid, data: (await getDoc(doc(this.db, 'profiles', uid))).data() })));
    return all.filter((f) => f.data).map(({ uid, data }) => ({ uid, name: String(data!.name), avatar: Number(data!.avatar), level: Number(data!.level), stars: Number(data!.stars), moves: String(data!.moves) }));
  }

  // ---------- Invitation rewards ----------
  /** Remembers who invited this new player. Only the first invitation counts. */
  async invitedBy(code: string): Promise<void> {
    const from = await this.ownerOf(code);
    const ref = doc(this.db, 'referrals', this.uid);
    if (!from || from === this.uid || (await getDoc(ref)).exists()) return;
    await setDoc(ref, { from, code, done: false });
  }
  /** Rewards this player has earned: "invited" for joining, and one per friend who joined. */
  async referralRewards(finished: boolean): Promise<string[]> {
    const rewards: string[] = [];
    const ref = doc(this.db, 'referrals', this.uid);
    const mine = (await getDoc(ref)).data();
    if (mine && finished) {
      if (!mine.done) await updateDoc(ref, { done: true });
      rewards.push('invited');
    }
    const joined = await getDocs(query(collection(this.db, 'referrals'), where('from', '==', this.uid)));
    for (const d of joined.docs) if (d.data().done) rewards.push(d.id);
    return rewards;
  }

  // ---------- Deleting the account ----------
  async deleteAccount(): Promise<void> {
    const user = this.user!;
    // Firebase only deletes accounts soon after a login, so ask again if needed.
    const loggedIn = Date.parse(user.metadata.lastSignInTime ?? '');
    if (!(Date.now() - loggedIn < 4 * 60_000)) {
      const used = user.providerData[0]?.providerId === 'facebook.com' ? 'facebook' : 'google';
      if (IS_APP) await reauthenticateWithCredential(user, GoogleAuthProvider.credential(await googleToken()));
      else await reauthenticateWithPopup(user, provider(used), browserPopupRedirectResolver);
    }
    const mine = collection(this.db, 'friendships');
    const [friends, sent, own] = await Promise.all([
      getDocs(query(mine, where('uids', 'array-contains', user.uid))),
      getDocs(query(collection(this.db, 'referrals'), where('from', '==', user.uid))),
      getDoc(doc(this.db, 'profiles', user.uid)),
    ]);
    const code = own.data()?.code;
    const refs = [...friends.docs, ...sent.docs].map((d) => d.ref);
    refs.push(doc(this.db, 'saves', user.uid), doc(this.db, 'profiles', user.uid));
    if ((await getDoc(doc(this.db, 'referrals', user.uid))).exists()) refs.push(doc(this.db, 'referrals', user.uid));
    if (code) refs.push(doc(this.db, 'codes', code));
    for (let i = 0; i < refs.length; i += 400) {
      const batch = writeBatch(this.db);
      refs.slice(i, i + 400).forEach((r) => batch.delete(r));
      await batch.commit();
    }
    await deleteUser(user);
  }
}

/** What to tell the player when something online fails. Empty = they changed their mind. */
export function explain(error: unknown): string {
  const code = String((error as { code?: string })?.code ?? '');
  if (/popup-closed|cancelled-popup|user-cancelled/.test(code) || /cancel/i.test(String((error as Error)?.message ?? ''))) return '';
  if (/popup-blocked/.test(code)) return 'Your browser blocked the login window. Allow pop-ups for this game, then try again.';
  if (/different-credential/.test(code)) return 'You already have an account with this email. Log in the way you did before.';
  if (/unauthorized-domain|operation-not-allowed|configuration-not-found/.test(code)) return 'Login is not set up for this address yet.';
  if (/network|unavailable|offline/.test(code) || (typeof navigator !== 'undefined' && navigator.onLine === false)) return 'No internet connection. Your progress is safe on this device.';
  return 'That did not work. Try again in a moment.';
}
