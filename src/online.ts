import { CLOUD, EMULATOR, FACEBOOK_LOGIN, SITE_URL } from './cloud-config';
import { CODE_PATTERN, Cloud, explain, type Friend, type LoginWith } from './cloud';
import { inviteHash } from './challenge';
import { $, plural } from './dom';
import { REFERRAL } from './economy';
import { LAST_FIXED_LEVEL } from './levels';
import { CAN_LOG_IN, share } from './native';
import { AVATARS, PROFILE_KEY, Profile } from './profile';
import { PROGRESS_KEY, Progress } from './progress';
import { mergeSaves, type SaveData } from './save';
import { symbolOf, symbolSvg } from './symbols';
import { WALLET_KEY, Wallet } from './wallet';

const SYNC_AFTER = 15_000;                        // wait a little, so several wins are saved together
const OWNER_KEY = 'memory-quest:owner';           // whose account this device's save belongs to
const INVITE_KEY = 'memory-quest:invite';         // a friend code waiting for the player to log in

const escape = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const face = (avatar: number) => {
  const n = Number.isInteger(avatar) && avatar >= 0 && avatar < AVATARS ? avatar : 0; // comes from other players
  return `<span class="face-pic" style="background:${symbolOf(n).bg}">${symbolSvg(n)}</span>`;
};

/** Profile, login, cloud saves and friends. Without a Firebase project, only the profile works. */
export class Online {
  private cloud: Cloud | null = null;
  private code = '';
  private friends: Friend[] = [];
  private busy: Promise<void> | null = null;
  private again = false;
  private timer = 0;
  private status = '';

  constructor(private store: Storage | Pick<Storage, 'getItem' | 'setItem'>, private progress: Progress, private wallet: Wallet, private profile: Profile, private onChange: () => void) {
    this.wire();
    this.fill();
    this.draw();
    if (!CLOUD || !CAN_LOG_IN) return;
    this.cloud = new Cloud(CLOUD, EMULATOR);
    if (EMULATOR) (window as any).testLogin = (sub: string) => this.cloud!.testLogin(sub);
    this.cloud.onUser((user) => { this.code = ''; this.friends = []; this.draw(); if (user) void this.welcome(user.uid); });
    window.addEventListener('online', () => this.changed(0));
    document.addEventListener('visibilitychange', () => { if (document.hidden && this.timer) this.changed(0); });
  }

  get loggedIn(): boolean { return !!this.cloud?.user; }
  get myCode(): string | null { return this.code || null; }

  // ---------- Small saved notes ----------
  private get(key: string) { try { return this.store.getItem(key); } catch { return null; } }
  private set(key: string, value: string) { try { this.store.setItem(key, value); } catch { /* blocked */ } }

  /** A friend's code arrived by link or was typed in. It's used now, or after login. */
  async remember(code: string): Promise<void> {
    if (!CODE_PATTERN.test(code)) return;
    this.set(INVITE_KEY, JSON.stringify({ code, isNew: this.progress.nextLevel() <= REFERRAL.level }));
    if (this.loggedIn) await this.useInvite();
  }
  private async useInvite(): Promise<string> {
    let invite: { code: string; isNew: boolean };
    try { invite = JSON.parse(this.get(INVITE_KEY) || 'null'); } catch { return ''; }
    if (!invite || !this.cloud) return '';
    const result = await this.cloud.addFriend(invite.code);
    if (invite.isNew && result === 'added') await this.cloud.invitedBy(invite.code);
    this.set(INVITE_KEY, '');
    return { added: 'You have a new friend.', already: 'You are friends already.', yourself: "That's your own code. Send it to a friend.", unknown: 'No player has that code. Check the letters.' }[result];
  }

  // ---------- Saving ----------
  private collect(): SaveData { return { best: this.progress.export(), wallet: this.wallet.export(), profile: this.profile.export() }; }
  /** Checks a copy from the cloud by loading it the same way as a save on this device. */
  private clean = (raw: any): SaveData => {
    const nowhere = { getItem: () => null, setItem: () => {} };
    const p = new Progress(nowhere), w = new Wallet(nowhere), f = new Profile(nowhere);
    p.adopt(raw?.best); w.adopt(raw?.wallet); f.adopt(raw?.profile);
    return { best: p.export(), wallet: w.export(), profile: f.export() };
  };
  private adopt(s: SaveData) {
    this.progress.adopt(s.best);
    this.wallet.adopt(s.wallet);
    this.profile.adopt(s.profile);
    if (!this.edited) this.fill(); // show the name from the cloud, unless the player is changing it
  }

  private async welcome(uid: string) {
    const owner = this.get(OWNER_KEY);
    if (owner && owner !== uid) { // another player's save: never mix the two
      this.progress.adopt({});
      this.wallet.adopt({});
      this.profile.adopt({ name: 'Player', avatar: 0, at: 0 });
    }
    this.set(OWNER_KEY, uid);
    await this.sync().catch(() => {});
  }

  /** Call after anything worth saving. */
  changed(after = SYNC_AFTER): void {
    if (!this.loggedIn) return;
    clearTimeout(this.timer);
    this.timer = window.setTimeout(() => { this.timer = 0; this.sync().catch(() => {}); }, after);
  }

  private sync(): Promise<void> {
    if (this.busy) { this.again = true; return this.busy; }
    this.busy = (async () => {
      try {
        do { this.again = false; await this.syncOnce(); } while (this.again);
        this.status = 'Your progress is saved to your account.';
      } catch (e) {
        this.status = explain(e);
        throw e;
      } finally {
        this.busy = null;
        this.draw();
        this.onChange();
      }
    })();
    return this.busy;
  }
  private async syncOnce() {
    const cloud = this.cloud!;
    this.adopt(mergeSaves(await cloud.sync(this.collect(), this.clean), this.collect())); // the player may have won meanwhile
    const moves = Array.from({ length: LAST_FIXED_LEVEL }, (_, i) => this.progress.best(i + 1)?.moves ?? 0).join(',').replace(/(,0)+$/, '');
    this.code = await cloud.publish({ name: this.profile.name, avatar: this.profile.avatar, level: this.progress.nextLevel(), stars: this.progress.totalStars(), moves });
    await this.useInvite();
    const rewards = await cloud.referralRewards(!!this.progress.best(REFERRAL.level));
    const fresh = rewards.filter((id) => this.wallet.addBonus(id)).length;
    if (fresh) {
      this.again = true; // save the new diamonds too
      this.news(`You got ${fresh * REFERRAL.diamonds} diamonds for playing with friends!`);
    }
    this.friends = await cloud.friends();
  }

  // ---------- Profile screen ----------
  private picked = 0;                    // the picture chosen on this screen
  private shown = { name: '', avatar: 0 }; // what the screen started from
  open(): void {
    this.fill();
    this.news('');
    this.draw();
    if (this.loggedIn) this.sync().catch(() => {});
  }
  private fill() {
    this.shown = { name: this.profile.name, avatar: this.profile.avatar };
    this.picked = this.shown.avatar;
    $<HTMLInputElement>('me-name').value = this.shown.name;
  }
  private get edited(): boolean { return $<HTMLInputElement>('me-name').value !== this.shown.name || this.picked !== this.shown.avatar; }
  close(): void {
    if (this.edited) { this.profile.change($<HTMLInputElement>('me-name').value, this.picked); this.changed(0); }
    this.fill();
    this.draw();
  }
  private news(text: string) { $('me-news').textContent = text; }

  private draw() {
    $('me-pic').innerHTML = face(this.picked);
    $('open-me').innerHTML = face(this.profile.avatar);
    $('me-stats').textContent = `Level ${this.progress.nextLevel()}, ${plural(this.progress.totalStars(), 'star')}`;
    const { loggedIn } = this;
    $('me-soon').hidden = !!this.cloud;
    $('me-login').hidden = !this.cloud || loggedIn;
    $('me-account').hidden = $('me-friends').hidden = !loggedIn;
    $('login-facebook').hidden = !FACEBOOK_LOGIN && !EMULATOR;
    if (!loggedIn) return;
    $('me-status').textContent = this.status || 'Saving your progress…';
    $('me-code').textContent = this.code || '…';
    $('friend-list').innerHTML = this.friends.map((f) =>
      `<li>${face(f.avatar)}<span><strong>${escape(f.name)}</strong>Level ${f.level | 0}, ${plural(f.stars | 0, 'star')}</span><button type="button" class="chip" data-friend="${escape(f.uid)}">Remove</button></li>`).join('')
      || '<li class="none">No friends yet. Share your code to add the first one.</li>';
  }

  private async attempt(button: HTMLElement, work: () => Promise<string | void>) {
    (button as HTMLButtonElement).disabled = true;
    this.news('');
    try { this.news((await work()) || ''); } catch (e) { this.news(explain(e)); }
    (button as HTMLButtonElement).disabled = false;
  }

  private wire() {
    $('avatars').innerHTML = Array.from({ length: AVATARS }, (_, i) => `<button type="button" data-avatar="${i}" aria-label="${symbolOf(i).name}">${face(i)}</button>`).join('');
    $('avatars').addEventListener('click', (e) => {
      const n = (e.target as HTMLElement).closest<HTMLElement>('[data-avatar]')?.dataset.avatar;
      if (n === undefined) return;
      this.picked = Number(n);
      $<HTMLDialogElement>('pick-avatar').close();
      this.draw();
    });
    $('me-pic').addEventListener('click', () => $<HTMLDialogElement>('pick-avatar').showModal());
    $('avatar-close').addEventListener('click', () => $<HTMLDialogElement>('pick-avatar').close());
    for (const w of ['google', 'facebook'] as LoginWith[]) $(`login-${w}`).addEventListener('click', (e) => this.attempt(e.currentTarget as HTMLElement, () => this.cloud!.logIn(w)));

    $('friend-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const field = $<HTMLInputElement>('friend-code');
      const code = field.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
      void this.attempt($('friend-add'), async () => {
        if (!CODE_PATTERN.test(code)) return 'A friend code has 8 letters and numbers.';
        this.set(INVITE_KEY, JSON.stringify({ code, isNew: this.progress.nextLevel() <= REFERRAL.level }));
        const answer = await this.useInvite();
        field.value = '';
        await this.sync();
        return answer;
      });
    });
    $('friend-list').addEventListener('click', (e) => {
      const button = (e.target as HTMLElement).closest<HTMLElement>('[data-friend]');
      if (!button) return;
      if (!button.classList.contains('sure')) { button.classList.add('sure'); button.textContent = 'Sure?'; return; }
      void this.attempt(button, async () => { await this.cloud!.removeFriend(button.dataset.friend!); await this.sync(); });
    });
    $('code-copy').addEventListener('click', (e) => this.attempt(e.currentTarget as HTMLElement, async () => {
      const text = `Play Memory Quest with me! My friend code is ${this.code}. We both get ${REFERRAL.diamonds} diamonds when you finish level ${REFERRAL.level}.${SITE_URL ? ` ${SITE_URL}${inviteHash(this.code)}` : ''}`;
      try { await share(text); return ''; } catch { /* no share menu here: copy instead */ }
      try { await navigator.clipboard.writeText(text); return 'Copied. Paste it in a chat with your friend.'; } catch { return `Tell your friend this code: ${this.code}`; }
    }));

    $('log-out').addEventListener('click', (e) => this.attempt(e.currentTarget as HTMLElement, async () => {
      this.close();
      await this.sync(); // if this fails we stay logged in, so nothing is lost
      await this.cloud!.logOut();
      this.forget();
    }));
    $('delete-account').addEventListener('click', () => { $('delete-news').textContent = ''; $<HTMLDialogElement>('delete').showModal(); });
    $('delete-no').addEventListener('click', () => $<HTMLDialogElement>('delete').close());
    $('delete-yes').addEventListener('click', async (e) => {
      const button = e.currentTarget as HTMLButtonElement;
      button.disabled = true;
      $('delete-news').textContent = 'Deleting…';
      clearTimeout(this.timer);
      try {
        await this.busy?.catch(() => {});
        await this.cloud!.deleteAccount();
        this.forget();
      } catch (err) { $('delete-news').textContent = explain(err); }
      button.disabled = false;
    });
  }

  /** Starts this device again as a new guest. */
  private forget() {
    for (const key of [PROGRESS_KEY, WALLET_KEY, PROFILE_KEY, OWNER_KEY, INVITE_KEY]) try { localStorage.removeItem(key); } catch { /* blocked */ }
    location.reload();
  }

  // ---------- Friends' results on one level ----------
  get hasFriends(): boolean { return this.friends.length > 0; }
  showLevel(level: number): void {
    const rows = [
      { name: 'You', avatar: this.profile.avatar, moves: this.progress.best(level)?.moves ?? 0, me: true },
      ...this.friends.map((f) => ({ name: f.name, avatar: f.avatar, moves: Number(f.moves.split(',')[level - 1]) || 0, me: false })),
    ].sort((a, b) => (a.moves || Infinity) - (b.moves || Infinity) || Number(b.me) - Number(a.me));
    $('ranks-title').textContent = `Level ${level}`;
    $('ranks-list').innerHTML = rows.map((r) => `<li class="${r.me ? 'mine' : ''}">${face(r.avatar)}<strong>${escape(r.name)}</strong><span>${r.moves ? plural(r.moves, 'move') : 'Not played yet'}</span></li>`).join('');
    $<HTMLDialogElement>('ranks').showModal();
  }
}
