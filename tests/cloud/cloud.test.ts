// Runs against practice Firebase servers: npm run test:cloud
import { GoogleAuthProvider, signInWithCredential } from 'firebase/auth';
import { collection, deleteDoc, doc, getDoc, getDocs, getFirestore, setDoc, updateDoc } from 'firebase/firestore/lite';
import { describe, expect, it } from 'vitest';
import { Cloud, type PublicProfile } from '../../src/cloud';
import type { SaveData } from '../../src/save';

const OPTIONS = { apiKey: 'demo', projectId: 'demo-memory-quest' };
let count = 0;
const run = Date.now();
async function player(sub = `p${run}-${++count}`) {
  const cloud = new Cloud(OPTIONS, true, `app${++count}`);
  await signInWithCredential(cloud.auth, GoogleAuthProvider.credential(JSON.stringify({ sub, email: `${sub}@example.com`, email_verified: true })));
  return { cloud, sub, uid: cloud.user!.uid, db: getFirestore(cloud.auth.app) };
}
const PUBLIC: PublicProfile = { name: 'Asha', avatar: 3, level: 7, stars: 12, moves: '3,4,5' };
const save = (device: string, coinsIn: number, best = {}): SaveData => ({
  best, profile: { name: 'Asha', avatar: 3, at: 1 },
  wallet: { ledger: { [device]: { coinsIn, coinsOut: 0, diamondsIn: 0, diamondsOut: 0 } }, owned: [], bonuses: [], daily: { day: '', streak: 0 }, inUse: {}, inUseAt: 0 },
});
const clean = (raw: unknown) => raw as SaveData;
const refused = (p: Promise<unknown>) => expect(p).rejects.toMatchObject({ code: 'permission-denied' });

describe('cloud saves', () => {
  it('joins two devices of the same player', async () => {
    const a = await player(), b = await player(a.sub);
    expect(b.uid).toBe(a.uid);
    await a.cloud.sync(save('a', 100, { 1: { stars: 1, moves: 9 } }), clean);
    const joined = await b.cloud.sync(save('b', 30, { 1: { stars: 3, moves: 11 } }), clean);
    expect(Object.keys(joined.wallet.ledger).sort()).toEqual(['a', 'b']);
    expect(joined.best).toEqual({ 1: { stars: 3, moves: 9 } });
  });
  it('loses nothing when two devices save at the same moment', async () => {
    const a = await player(), b = await player(a.sub);
    await Promise.all([a.cloud.sync(save('a', 1), clean), b.cloud.sync(save('b', 1), clean)]);
    expect(Object.keys((await a.cloud.sync(save('a', 1), clean)).wallet.ledger).sort()).toEqual(['a', 'b']);
  });
  it('keeps saves private', async () => {
    const a = await player(), b = await player();
    await a.cloud.sync(save('a', 1), clean);
    await refused(getDoc(doc(b.db, 'saves', a.uid)));
    await refused(setDoc(doc(b.db, 'saves', a.uid), { data: '{}' }));
    await refused(setDoc(doc(a.db, 'saves', a.uid), { data: 'x'.repeat(200001) }));
  });
});

describe('friends', () => {
  it('connects two players with a code, both ways', async () => {
    const a = await player(), b = await player();
    const code = await a.cloud.publish(PUBLIC);
    expect(await a.cloud.publish({ ...PUBLIC, level: 8 })).toBe(code);
    await b.cloud.publish({ ...PUBLIC, name: 'Ravi' });
    expect(await b.cloud.addFriend(code)).toBe('added');
    expect(await b.cloud.addFriend(code)).toBe('already');
    expect(await a.cloud.addFriend(code)).toBe('yourself');
    expect(await b.cloud.addFriend('ZZZZZZZZ')).toBe('unknown');
    expect((await a.cloud.friends()).map((f) => f.name)).toEqual(['Ravi']);
    expect((await b.cloud.friends())[0]).toMatchObject({ uid: a.uid, name: 'Asha', level: 8 });
    await a.cloud.removeFriend(b.uid);
    expect(await b.cloud.friends()).toEqual([]);
    await refused(getDoc(doc(b.db, 'profiles', a.uid)));
  });
  it('hides players from strangers and stops forced friendships', async () => {
    const a = await player(), b = await player();
    const codeA = await a.cloud.publish(PUBLIC), codeB = await b.cloud.publish(PUBLIC);
    const pair = [a.uid, b.uid].sort();
    await refused(getDoc(doc(b.db, 'profiles', a.uid)));
    await refused(getDocs(collection(b.db, 'profiles')));
    await refused(getDocs(collection(b.db, 'codes')));
    await refused(getDocs(collection(b.db, 'friendships')));
    await refused(setDoc(doc(b.db, 'friendships', pair.join('_')), { uids: pair, code: codeB })); // own code proves nothing
    await refused(setDoc(doc(b.db, 'friendships', 'wrong'), { uids: pair, code: codeA }));
    await refused(setDoc(doc(b.db, 'codes', codeA), { uid: b.uid }));
    await refused(setDoc(doc(b.db, 'profiles', b.uid), { ...PUBLIC, code: codeA }));
    await refused(setDoc(doc(b.db, 'profiles', b.uid), { ...PUBLIC, code: codeB, name: 'x'.repeat(17) }));
    await refused(setDoc(doc(b.db, 'profiles', b.uid), { ...PUBLIC, code: codeB, email: 'a@b.c' }));
  });
});

describe('invitations', () => {
  it('reward both players after the new one finishes level 5', async () => {
    const a = await player(), b = await player(), c = await player();
    const code = await a.cloud.publish(PUBLIC);
    await b.cloud.invitedBy(code);
    expect(await b.cloud.referralRewards(false)).toEqual([]);
    expect(await a.cloud.referralRewards(true)).toEqual([]);
    expect(await b.cloud.referralRewards(true)).toEqual(['invited']);
    expect(await a.cloud.referralRewards(true)).toEqual([b.uid]);
    await b.cloud.invitedBy(await c.cloud.publish(PUBLIC)); // a second invitation is ignored
    expect(await c.cloud.referralRewards(true)).toEqual([]);
  });
  it("can't be faked by the inviter", async () => {
    const a = await player(), b = await player();
    const code = await a.cloud.publish(PUBLIC);
    await refused(setDoc(doc(a.db, 'referrals', b.uid), { from: a.uid, code, done: false }));
    await refused(setDoc(doc(a.db, 'referrals', a.uid), { from: a.uid, code, done: false }));
    await refused(setDoc(doc(b.db, 'referrals', b.uid), { from: a.uid, code, done: true }));
    await b.cloud.invitedBy(code);
    await refused(updateDoc(doc(a.db, 'referrals', b.uid), { done: true }));
  });
});

it('deletes everything about a player', async () => {
  const a = await player(), b = await player();
  const code = await a.cloud.publish(PUBLIC);
  await a.cloud.sync(save('a', 1), clean);
  await b.cloud.publish(PUBLIC);
  await b.cloud.addFriend(code);
  await b.cloud.invitedBy(code);
  await a.cloud.deleteAccount();
  expect(a.cloud.user).toBeNull();
  expect(await b.cloud.friends()).toEqual([]);
  expect((await getDoc(doc(b.db, 'codes', code))).exists()).toBe(false);
  expect(await b.cloud.referralRewards(true)).toEqual([]);
  const again = await player(a.sub);
  for (const c of ['saves', 'profiles']) expect((await getDoc(doc(again.db, c, a.uid)).catch(() => ({ exists: () => 'refused' }))).exists()).toBe('refused');
});

it('refuses visitors who are not logged in', async () => {
  const db = getFirestore(new Cloud(OPTIONS, true, `app${++count}`).auth.app);
  for (const c of ['saves', 'profiles', 'codes', 'friendships', 'referrals', 'anything']) {
    await refused(getDoc(doc(db, c, 'x')));
    await refused(setDoc(doc(db, c, 'x'), { a: 1 }));
    await refused(deleteDoc(doc(db, c, 'x')));
  }
});
