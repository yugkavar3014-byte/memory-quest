import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import { challengeHash, readLink, type Challenge } from './challenge';
import { SITE_URL } from './cloud-config';
import { $, money, plural, price } from './dom';
import { DAILY, DAILY_AFTER_LEVEL, hintPrice, rewardFor, type Item, type Money } from './economy';
import { burst, burstFrom, clearEffects } from './effects';
import { Game, type Card } from './game';
import { LAST_FIXED_LEVEL, LEVEL_COUNT, MOVE_LIMIT_START, TWIST_STARTS, WORLD_SIZE, dealLevel, levelConfig, starsFor, type Twist } from './levels';
import { LOOKS, applyLook, thumb } from './looks';
import { onBack } from './native';
import { Online } from './online';
import { Profile } from './profile';
import { Progress } from './progress';
import { seededRandom } from './rng';
import { openShare } from './share';
import { Shop, fullName } from './shop';
import { play, startMusic, stopMusic } from './sound';
import { HOURGLASS, KEY, symbolOf, symbolSvg } from './symbols';
import { TWISTS } from './twists';
import { Wallet } from './wallet';
import { WORLDS, firstLevel, lastLevel, worldOf } from './worlds';

// Testing tools: the "open every level" switch and the free-money button. On the
// public address they only show when "?test" is added to it.
// Builds for the app stores never have them.
const TESTING = import.meta.env.VITE_STORE !== '1' && (location.host !== new URL(SITE_URL).host || location.search === '?test');
const MISS_MS = 800;        // how long a wrong set stays visible
const TUTORIAL_LEVEL = 1;   // the hand shows how to make the first pair here, and nowhere else
const HINT_AFTER = 3;       // losses in a row before a free hint is offered
const BONUS_MS = 10_000;    // time won with the hourglass
const BOMB_MS = 5_000;      // time lost to a bomb
const TIMER_START = 11;
const REVEAL_MS = 1500;     // how long a paid hint shows a card

const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const STAR = 'm12 1.5 3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18.2l-6.6 3.7 1.4-7.4L1.3 9.3l7.5-.9z';
const stars = (got: number) =>
  [1, 2, 3].map((n) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${n <= got ? 'got' : ''}" style="--i:${n}"><path d="${STAR}"/></svg>`).join('');
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm3 0h4V7a2 2 0 0 0-4 0z"/></svg>';
const HAND = '<path d="M20 5q5 0 5 5v15l13 3q7 2 6 9l-2 13q-1 8-9 8H23q-5 0-8-4L5 40q-3-4 1-6t9 3V10q0-5 5-5z" fill="#fff" stroke="#231942" stroke-width="3.5" stroke-linejoin="round"/>';
const ICE = '<span class="ice"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l-2 6 4 4-3 4 2 6M10 8L4 6M14 12l6-3M11 16l-6 3"/></svg></span>';
const BOLT = `<span class="bolt">${LOCK}</span>`;

// Reading localStorage itself can throw when a browser blocks it.
const storage = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; } })();
const progress = new Progress(storage);
const wallet = new Wallet(storage, Array.from({ length: LEVEL_COUNT }, (_, i) => ({ level: i + 1, stars: progress.best(i + 1)?.stars ?? 0 })).filter((f) => f.stars > 0));
const sound = (name: Parameters<typeof play>[0]) => play(name, progress.muted);
const buzz = (pattern: number | number[]) => { try { navigator.vibrate?.(pattern); } catch { /* not supported */ } };
const say = (text: string) => { $('say').textContent = text; };

let challenge: Challenge | null = null; // set while playing against a friend's result
let level = 1;
let game = new Game([]);
let cardEls: HTMLElement[] = []; // by card id, because cards can change place
let elapsedMs = 0;
let bonusMs = 0;      // time won (or lost, when negative)
let running = false;  // the clock starts on the first tap
let ready = false;    // false while cards are being shown or a message is open
let peeking = false;
let hintUsed = false;
let choosing = false;                 // the player tapped the bulb and must choose a card
let revealed: number | null = null;   // the card a paid hint is showing
let lastTick = 0;
let over = true;
let timeouts: number[] = [];
const later = (fn: () => void, ms: number) => timeouts.push(window.setTimeout(fn, ms));
const clearTimeouts = () => { timeouts.forEach(clearTimeout); timeouts = []; };

// ---------- Money and looks ----------
const dress = (w: number) => applyLook(w, { theme: wallet.using('theme'), back: wallet.using('back'), flip: wallet.using('flip') });
const online = new Online(storage, progress, wallet, new Profile(storage), () => { if (!$('home').hidden) drawHome(); });
function drawFunds() {
  for (const el of document.querySelectorAll('.funds')) el.innerHTML = price(wallet.coins, 'coins') + price(wallet.diamonds, 'diamonds');
}
const shop = new Shop(wallet, drawFunds, sound);
function openShop(itemId?: string) {
  stopLevel();
  $('home').hidden = $('game').hidden = $('me').hidden = true;
  $('shop').hidden = false;
  window.scrollTo(0, 0);
  shop.open(world, itemId);
}

function openMe() {
  $('home').hidden = true;
  $('me').hidden = false;
  window.scrollTo(0, 0);
  online.open();
}

function drawGift() {
  $('gift').hidden = progress.nextLevel() <= DAILY_AFTER_LEVEL;
  const waiting = wallet.dailyDay() !== null;
  $('gift').classList.toggle('waiting', waiting);
  $('gift').setAttribute('aria-label', waiting ? 'Daily reward, ready to collect' : 'Daily reward, collected today');
}
function showDaily() {
  const today = wallet.dailyDay();
  $('daily-text').textContent = today === null ? 'You have collected today\'s reward. Come back tomorrow for the next one.' : 'Come back daily. Day 7 pays the most.';
  $('days').hidden = today === null;
  $('days').innerHTML = DAILY.map((m, i) => `<li class="${i === today ? 'today' : i < (today ?? 0) ? 'past' : ''}"><strong>Day ${i + 1}</strong>${money(m)}</li>`).join('');
  $('daily-ok').textContent = today === null ? 'OK' : 'Collect';
  $<HTMLDialogElement>('daily').showModal();
}

// ---------- Home and map ----------
let world = 0; // the world on the map

function showHome() {
  stopLevel();
  world = worldOf(progress.openAll ? level : progress.nextLevel());
  challenge = null;
  $('game').hidden = $('shop').hidden = $('me').hidden = true;
  $('home').hidden = false;
  drawHome();
  window.scrollTo(0, 0);
}

/** Back from a level: show where the player is on the map. */
function showMap() {
  const from = level;
  showHome();
  const el = document.querySelector<HTMLElement>('#level-list .current') ?? document.querySelector<HTMLElement>(`[data-level="${from}"]`);
  el?.scrollIntoView({ block: 'center' });
  el?.focus({ preventScroll: true });
}

function drawHome() {
  const next = progress.nextLevel();
  $('play').textContent = `Play level ${next}`;
  $('play').dataset.level = String(next);
  dress(world);
  drawFunds();
  drawGift();
  const first = firstLevel(world), last = lastLevel(world);
  const { name, emblem } = WORLDS[world];
  $('world-name').textContent = name;
  $('world-info').textContent = `Levels ${first}–${last}\n${progress.totalStars(first, last)} of ${WORLD_SIZE * 3} stars`;
  $('world-emblem').innerHTML = symbolSvg(emblem);
  $('world-emblem').style.background = symbolOf(emblem).bg;
  $<HTMLButtonElement>('world-prev').disabled = world === 0;
  $<HTMLButtonElement>('world-next').disabled = world === WORLDS.length - 1;
  $('total').textContent = `${progress.totalStars()} stars in total`;

  // The path winds left to right, then right to left, five levels per row.
  const spot = (i: number) => { const row = Math.floor(i / 5); return { row, col: row % 2 ? 4 - (i % 5) : i % 5 }; };
  const line = (count: number) => Array.from({ length: count }, (_, i) => { const { row, col } = spot(i); return `${i ? 'L' : 'M'}${10 + col * 20} ${10 + row * 20}`; }).join('');
  const reached = Math.max(0, Math.min(WORLD_SIZE, next - first + 1));
  $('trail').innerHTML = `<path d="${line(WORLD_SIZE)}"/><path class="done" d="${line(reached)}"/>`;

  $('level-list').innerHTML = Array.from({ length: last - first + 1 }, (_, i) => {
    const n = first + i;
    const { row, col } = spot(i);
    const got = progress.best(n)?.stars ?? 0;
    const open = progress.isOpen(n);
    const boss = levelConfig(n).boss;
    const label = `Level ${n}${boss ? ', boss' : ''}, ${!open ? 'locked' : got ? plural(got, 'star') : 'not finished'}`;
    const look = [n === next && !got ? 'current' : '', boss ? 'boss' : '', n > 999 ? 'long' : ''].join(' ');
    return `<li style="grid-area:${row + 1}/${col + 1}"><button type="button" data-level="${n}" aria-label="${label}" class="${look}" ${open ? '' : 'disabled'}>${boss ? `<span class="crown">${symbolSvg(21)}</span>` : ''}${n}${open ? `<span class="stars">${stars(got)}</span>` : boss ? '' : LOCK}</button></li>`;
  }).join('');
}

function turnWorld(step: number) {
  world = Math.max(0, Math.min(WORLDS.length - 1, world + step));
  drawHome();
}

// ---------- Starting a level ----------
function stopLevel() {
  over = true;
  running = ready = peeking = choosing = false;
  revealed = null;
  clearTimeouts();
  clearEffects();
  stopMusic();
  afterInfo = () => {};
  $<HTMLDialogElement>('info').close();
  $<HTMLDialogElement>('result').close();
}

/** Starts a level normally, not as a challenge. */
function playLevel(n: number) { challenge = null; startLevel(n); }

function startLevel(n: number, again = false) {
  stopLevel();
  level = n;
  const { cols, rows, group, twists, boss } = levelConfig(n);
  // Up to level 500 even the card moves are the same for everyone.
  const random = n <= LAST_FIXED_LEVEL ? seededRandom(n + 1_000_000) : Math.random;
  game = new Game(dealLevel(n), { group, cols, swap: twists.includes('swap'), slide: twists.includes('slide'), random });
  elapsedMs = bonusMs = 0;
  over = hintUsed = false;
  world = worldOf(n);
  dress(world);

  const board = $('board');
  board.className = cols >= 5 || rows >= 6 ? 'big' : '';
  board.style.setProperty('--cols', String(cols));
  board.style.setProperty('--rows', String(rows));
  // Face-down cards hold no picture, so the answer isn't hidden in the page.
  board.innerHTML = game.cards.map((c) =>
    `<button type="button" class="card" data-id="${c.id}" style="--i:${c.id}"><span class="inner"><span class="back"></span><span class="face"></span></span>${c.ice ? ICE : ''}${c.locked ? BOLT : ''}</button>`).join('');
  cardEls = [...board.children] as HTMLElement[];
  drawCards();

  $('game').classList.toggle('boss', boss);
  $('level-name').textContent = boss ? `Boss ${n}` : `Level ${n}`;
  $('tip').textContent = n !== TUTORIAL_LEVEL ? '' : progress.best(n) ? 'Find every pair.' : 'Tap the card the hand points to.';
  $('note').textContent = '';
  $('twists').hidden = !twists.length;
  $('twists').textContent = `Twists: ${twists.map((t) => TWISTS[t].short).join(', ')}`;
  $('home').hidden = $('shop').hidden = $('me').hidden = true;
  $('game').hidden = false;
  window.scrollTo(0, 0);
  drawStatus();

  const begin = () => {
    if (boss) startMusic(() => progress.muted || document.hidden);
    if (twists.includes('peek')) showAllCards(); else letPlay();
  };
  const news = again ? null : challenge && !progress.isOpen(n) && twists.length
    ? { title: 'Twists in this level', items: twists.map((t) => TWISTS[t]) } // the player may not know them yet
    : progress.best(n) ? null : newsFor(n);
  if (news) showInfo(news.title, news.items, 'Start', begin); else begin();
}

function letPlay() {
  ready = true;
  drawHint();
  drawHand();
}

/** Shows every card for a moment, longer on bigger boards. */
function showAllCards() {
  ready = choosing = false;
  peeking = true;
  drawHint();
  drawCards();
  later(() => { peeking = false; drawCards(); letPlay(); }, 1200 + game.cards.length * 45);
}

// ---------- Messages about new things ----------
interface InfoItem { name: string; text: string; pictures: number[] }
let afterInfo = () => {};

function newsFor(n: number): { title: string; items: InfoItem[] } | null {
  const started = TWIST_STARTS.find(([start]) => start === n);
  if (started) return { title: 'Something new', items: [TWISTS[started[1]]] };
  if (n === TIMER_START) return { title: 'Beat the clock', items: [{ name: 'Timer', text: 'Find every pair before the time runs out. It starts on your first tap.', pictures: [HOURGLASS] }] };
  if (n === MOVE_LIMIT_START) return { title: 'Count your moves', items: [{ name: 'Move limit', text: 'From now on you have a set number of moves. The number is at the top left.', pictures: [0, 1] }] };
  if (n === WORLD_SIZE) return { title: 'Boss level', items: [{ name: 'The last level of this world', text: 'Boss levels have a bigger board. Beat this one to open the next world.', pictures: [21] }] };
  if (n === LAST_FIXED_LEVEL + 1) return { title: 'Master levels', items: [{ name: 'New cards every time', text: 'Until now a level always had the same cards. From here they are dealt again on every try.', pictures: [2, 7, 8] }] };
  return null;
}

function showInfo(title: string, items: InfoItem[], button: string, then: () => void) {
  $('info-title').textContent = title;
  $('info-ok').textContent = button;
  $('info-list').innerHTML = items.map((t) =>
    `<div class="item"><div class="pics">${t.pictures.map((p) => `<span style="background:${symbolOf(p).bg}">${symbolSvg(p)}</span>`).join('')}</div><div><h3>${t.name}</h3><p>${t.text}</p></div></div>`).join('');
  afterInfo = then;
  $<HTMLDialogElement>('info').showModal();
}

// ---------- Drawing ----------
const drawCards = () => game.cards.forEach(drawCard);

function drawCard(card: Card, place: number) {
  const el = cardEls[card.id];
  const face = el.querySelector<HTMLElement>('.face')!;
  const shown = peeking || revealed === card.id;
  const open = card.state !== 'down' || shown;
  const { name, bg } = symbolOf(card.symbol);
  if (open && !face.firstChild) {
    face.style.background = bg;
    face.innerHTML = symbolSvg(card.symbol);
  }
  if (!card.ice) el.querySelector('.ice')?.remove();
  if (!card.locked) el.querySelector('.bolt')?.remove();
  el.classList.toggle('open', open);
  el.classList.toggle('peeking', shown);
  el.classList.toggle('matched', card.state === 'matched');
  const hidden = card.locked ? 'locked' : card.ice ? 'frozen' : 'face down';
  el.setAttribute('aria-label', `Card ${place + 1}, ${open ? name + (card.state === 'matched' ? ', matched' : '') : hidden}`);
}

function drawStatus() {
  const { timeLimit, moveLimit } = levelConfig(level);
  const shown = moveLimit === null ? game.moves : moveLimit - game.moves;
  $('moves').textContent = String(shown);
  $('moves-word').textContent = `${shown === 1 ? 'move' : 'moves'}${moveLimit === null ? '' : ' left'}`;
  $('moves-box').classList.toggle('low', moveLimit !== null && shown <= 5);
  const left = timeLimit === null ? 0 : Math.max(0, Math.ceil(timeLimit + (bonusMs - elapsedMs) / 1000));
  $('timer').textContent = timeLimit === null ? '' : clock(left);
  $('timer').classList.toggle('low', timeLimit !== null && left <= 10);
}

function drawHand() {
  document.querySelector('.hand')?.remove();
  const started = game.cards.some((c) => c.state === 'matched');
  if (level !== TUTORIAL_LEVEL || started || over || progress.best(level)) return;
  const i = game.guide();
  if (i < 0) return;
  cardEls[game.cards[i].id].insertAdjacentHTML('beforeend', `<svg class="hand" viewBox="0 0 48 62" aria-hidden="true">${HAND}</svg>`);
}

function drawHint() {
  const free = !hintUsed && progress.losses(level) >= HINT_AFTER;
  $('hint').hidden = over || !ready || !free;
  // The paid hint: tap the bulb, then a card. Not needed while a free one is waiting.
  $('reveal').hidden = over || (!ready && revealed === null) || free || level === TUTORIAL_LEVEL;
  $('reveal').classList.toggle('choosing', choosing);
  const cost = hintPrice(level);
  $('reveal-text').innerHTML = choosing ? 'Cancel' : price(cost, 'coins');
  $('reveal').setAttribute('aria-label', choosing ? 'Cancel hint' : `Hint: see one card for ${cost} coins. You have ${wallet.coins}.`);
  $('board').classList.toggle('choosing', choosing);
  $('twists').hidden = choosing || !levelConfig(level).twists.length;
  if (level !== TUTORIAL_LEVEL) $('tip').textContent = choosing ? 'Tap a card to see it' : challenge ? `Beat ${plural(challenge.moves, 'move')}` : '';
}

function tapBulb() {
  if (over || !ready || game.busy) return;
  const missing = hintPrice(level) - wallet.coins;
  if (!choosing && missing > 0) {
    sound('locked');
    note(`${plural(missing, 'more coin')} needed`);
    say(`You need ${plural(missing, 'more coin')} for a hint.`);
    return;
  }
  choosing = !choosing;
  drawHint();
}

/** Paid hint: shows one card without using a move. The clock waits. */
function reveal(card: Card) {
  if (game.busy || card.state !== 'down' || !wallet.spendCoins(hintPrice(level))) return;
  choosing = ready = false;
  revealed = card.id;
  sound('bonus');
  say(symbolOf(card.symbol).name);
  drawCards();
  drawHint();
  later(() => { revealed = null; drawCards(); letPlay(); }, REVEAL_MS);
}

function note(text: string) {
  const el = $('note');
  el.textContent = text;
  el.classList.remove('show');
  void el.offsetWidth; // restarts the animation
  el.classList.add('show');
  later(() => { el.textContent = ''; }, 1600);
}

/** Puts cards in their new places and lets the player see them travel. */
function moveCards(moved: Card[]) {
  const before = moved.map((c) => cardEls[c.id].getBoundingClientRect());
  const focused = document.activeElement as HTMLElement | null;
  $('board').append(...game.cards.map((c) => cardEls[c.id]));
  focused?.focus({ preventScroll: true }); // moving an element drops its focus
  moved.forEach((c, i) => {
    const el = cardEls[c.id];
    const now = el.getBoundingClientRect();
    const from = `translate(${before[i].left - now.left}px, ${before[i].top - now.top}px)`;
    el.animate([
      { transform: from, zIndex: 3, offset: 0 },
      { transform: `${from} scale(1.1)`, zIndex: 3, offset: 0.25 },
      { transform: 'scale(1.1)', zIndex: 3, offset: 0.85 },
      { transform: 'none', zIndex: 3, offset: 1 },
    ], { duration: 750, easing: 'ease-in-out' });
  });
  sound('move');
  say(moved.length === 2 ? 'Two hidden cards traded places.' : 'A row of cards moved one step to the right.');
}

// ---------- Playing ----------
function tapCard(id: number, x: number, y: number) {
  if (over || !ready) return;
  const place = game.cards.findIndex((c) => c.id === id);
  if (choosing) { reveal(game.cards[place]); return; }
  const result = game.flip(place);
  if (result === 'ignored') return;
  const card = game.cards[place];
  const el = cardEls[id];
  const { name } = symbolOf(card.symbol);
  burst(LOOKS.tap[wallet.using('tap') ?? ''], x, y);
  if (!running) { running = true; lastTick = performance.now(); }
  drawCards();
  drawStatus();
  drawHand();

  switch (result) {
    case 'locked':
      sound('locked');
      say('Locked. Match the keys first.');
      el.classList.remove('miss');
      void el.offsetWidth;
      el.classList.add('miss');
      return;
    case 'crack':
      sound('crack');
      say('The ice broke. Tap again to turn the card.');
      return;
    case 'pick':
      sound('flip');
      say(name);
      if (level === TUTORIAL_LEVEL && !game.moves && !progress.best(level)) $('tip').textContent = 'Now find the card with the same picture.';
      return;
    case 'bomb':
      sound('miss');
      note('Bomb! Remember it');
      say('A bomb. Remember where it is.');
      settleAfter(MISS_MS);
      return;
    case 'boom':
      sound('boom');
      buzz([80, 40, 120]);
      el.classList.add('boom');
      bonusMs -= BOMB_MS;
      drawStatus();
      note('−5 seconds');
      say('The bomb went off. You lost 5 seconds.');
      settleAfter(MISS_MS);
      return;
    case 'miss':
      sound('miss');
      buzz([30, 40, 30]);
      say(`${name}. Not a match.`);
      for (const c of game.cards) if (c.state === 'up') cardEls[c.id].classList.add('miss');
      settleAfter(MISS_MS);
      break;
    case 'match':
    case 'win':
      sound('match');
      buzz(25);
      for (const c of game.cards) if (c.symbol === card.symbol) burstFrom(LOOKS.party[wallet.using('party') ?? ''], cardEls[c.id]);
      say(`${name}. Match found.`);
      if (level === TUTORIAL_LEVEL) $('tip').textContent = 'A pair! Matched cards stay open. Now find the rest.';
      if (card.symbol === HOURGLASS && levelConfig(level).timeLimit !== null) {
        bonusMs += BONUS_MS;
        drawStatus();
        sound('bonus');
        note('+10 seconds');
      }
      if (card.symbol === KEY) { sound('bonus'); note('Locks open'); }
      if (result === 'win') { win(); return; }
      if (game.busy) settleAfter(450);
  }
  const { moveLimit } = levelConfig(level);
  if (moveLimit !== null && game.moves >= moveLimit) {
    over = true; // no more taps, but let the player see the last cards
    running = choosing = false;
    drawHint();
    clearTimeouts();
    later(() => lose('Out of moves'), MISS_MS);
  }
}

function settleAfter(ms: number) {
  later(() => {
    const moved = game.settle();
    for (const el of cardEls) el.classList.remove('miss', 'boom');
    drawCards();
    if (moved.length) moveCards(moved);
    drawHand();
  }, ms);
}

// ---------- Winning and losing ----------
function win() {
  over = true;
  running = false;
  clearTimeouts();
  stopMusic();
  drawHint();
  const seconds = Math.ceil(elapsedMs / 1000);
  const { goals: { three }, boss } = levelConfig(level);
  const got = starsFor(level, game.moves, Math.max(0, Math.ceil((elapsedMs - bonusMs) / 1000)));
  // Nothing is saved or paid while the testing switch is on.
  // A challenge on a level the player hasn't reached is just for fun.
  const counts = !progress.openAll && progress.isOpen(level);
  const pay = !counts ? null : rewardFor(level, got, progress.best(level)?.stars ?? 0);
  if (counts || progress.openAll) progress.record(level, got, game.moves);
  if (pay) { wallet.add(pay); online.changed(); }
  const offer = !counts || challenge ? null : wallet.offerAfterWin();
  $('board').classList.add('won');
  const time = three.seconds === null ? '' : ` in ${plural(seconds, 'second')}`;
  const goalTime = three.seconds === null ? '' : ` within ${three.seconds} seconds`;
  const here = WORLDS[worldOf(level)].name;
  const last = level === LEVEL_COUNT;
  const next = counts || progress.openAll ? level + 1 : progress.nextLevel();
  const dare = challenge;
  finished = { level, moves: game.moves, stars: got, pictures: [...new Set(game.cards.map((c) => c.symbol))].filter((s) => s < 90).slice(0, 3) };
  later(() => {
    sound('win');
    showResult({
      got,
      title: dare ? (game.moves < dare.moves ? 'You beat your friend!' : game.moves === dare.moves ? "It's a tie!" : 'So close!') : last ? 'You finished them all!' : boss ? `${here} complete!` : got === 3 ? 'Perfect memory!' : got === 2 ? 'Well played!' : 'Level complete!',
      text: dare ? `You needed ${plural(game.moves, 'move')}. Your friend needed ${dare.moves}.` : `You found every match with ${plural(game.moves, 'move')}${time}.${boss && !last ? ` Next stop: ${WORLDS[worldOf(level + 1)].name}.` : ''}`,
      pay, offer,
      goal: dare || got === 3 ? '' : `For 3 stars: ${three.moves} moves or fewer${goalTime}.`,
      main: last ? 'See the map' : `Play level ${next}`,
      go: () => (last ? showMap() : playLevel(next)),
    });
  }, 1300);
}

function lose(title: string) {
  over = true;
  running = false;
  clearTimeouts();
  stopMusic();
  sound('lose');
  progress.recordLoss(level);
  drawHint();
  const same = level <= LAST_FIXED_LEVEL ? 'The cards stay in the same places, so you can use what you remember.' : 'The cards will be dealt again.';
  const hint = progress.losses(level) >= HINT_AFTER ? ' You also get a free hint next time: it shows all the cards for a moment.' : '';
  showResult({ got: 0, title, text: `${plural(game.setsLeft, 'match').replace('matchs', 'matches')} left to find. ${same}${hint}`, goal: '', main: 'Try again', go: () => startLevel(level, true) });
}

let mainAction = () => {};
let finished = { level: 1, moves: 1, stars: 1, pictures: [0] }; // the last win, for sharing
function showResult(r: { got: number; title: string; text: string; goal: string; main: string; go: () => void; pay?: Money | null; offer?: Item | null }) {
  $('result-stars').innerHTML = stars(r.got);
  $('result-stars').setAttribute('aria-label', `${r.got} of 3 stars`);
  $('result-title').textContent = r.title;
  $('result-text').textContent = r.text;
  $('result-goal').textContent = r.goal;
  $('result-main').textContent = r.main;
  $('result-share').hidden = r.got === 0;
  $('result-share').textContent = level <= LAST_FIXED_LEVEL ? 'Send a challenge' : 'Share';
  $('result-ranks').hidden = r.got === 0 || level > LAST_FIXED_LEVEL || !online.hasFriends;
  $('result-again').hidden = r.got === 0; // "Try again" is already the main button
  $('result-pay').innerHTML = r.pay ? money(r.pay, '+') : '';
  const { offer } = r;
  $('offer').hidden = !offer;
  if (offer) {
    $('offer-pic').innerHTML = thumb(offer.slot, offer.id, world);
    $('offer-text').innerHTML = `You can now unlock the ${fullName(offer)} for ${price(offer.price, offer.currency)}`;
    $('offer-see').dataset.item = offer.id;
  }
  mainAction = r.go;
  $<HTMLDialogElement>('result').showModal();
}

// ---------- Clock (stops in the background and while a message is open) ----------
setInterval(() => {
  const now = performance.now();
  if (running && ready && !document.hidden) {
    elapsedMs += Math.min(now - lastTick, 1000);
    drawStatus();
    const { timeLimit } = levelConfig(level);
    if (timeLimit !== null && elapsedMs >= timeLimit * 1000 + bonusMs) lose("Time's up");
  }
  lastTick = now;
}, 200);

// ---------- Buttons ----------
$('board').addEventListener('click', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.card');
  if (!card) return;
  const r = card.getBoundingClientRect(); // a keyboard press has no position: use the middle
  tapCard(Number(card.dataset.id), e.clientX || r.left + r.width / 2, e.clientY || r.top + r.height / 2);
});
$('home').addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-level]');
  if (button) playLevel(Number(button.dataset.level));
});
$('world-prev').addEventListener('click', () => turnWorld(-1));
$('world-next').addEventListener('click', () => turnWorld(1));
$('back').addEventListener('click', showMap);
$('restart').addEventListener('click', () => startLevel(level, true));
$('hint').addEventListener('click', () => { if (over || !ready || game.busy) return; hintUsed = true; showAllCards(); });
$('twists').addEventListener('click', () => {
  if (over || !ready) return;
  ready = false;
  showInfo('Twists in this level', levelConfig(level).twists.map((t: Twist) => TWISTS[t]), 'Keep playing', letPlay);
});
$('reveal').addEventListener('click', tapBulb);
$('open-shop').addEventListener('click', () => openShop());
$('shop-back').addEventListener('click', () => { shop.close(); online.changed(); showHome(); });
$('open-me').addEventListener('click', openMe);
$('me-back').addEventListener('click', () => { online.close(); showHome(); });
$('result-share').addEventListener('click', () => {
  const { level: n, moves, stars: got, pictures } = finished;
  void openShare({
    level: n, moves, stars: got, pictures,
    text: `I finished level ${n} of Memory Quest in ${plural(moves, 'move')} with ${plural(got, 'star')}. Can you beat me?`,
    link: SITE_URL && `${SITE_URL}${n <= LAST_FIXED_LEVEL ? challengeHash({ code: online.myCode, level: n, moves, stars: got }) : ''}`,
  });
});
$('result-ranks').addEventListener('click', () => online.showLevel(level));
$('ranks-close').addEventListener('click', () => $<HTMLDialogElement>('ranks').close());
$('offer-see').addEventListener('click', (e) => openShop((e.currentTarget as HTMLElement).dataset.item));
$('offer-no').addEventListener('click', () => { wallet.noThanks(); $('offer').hidden = true; $('result-main').focus(); });
$('gift').addEventListener('click', showDaily);
$('daily-ok').addEventListener('click', () => {
  const got = wallet.collectDaily();
  $<HTMLDialogElement>('daily').close();
  if (!got) return;
  sound('buy');
  say(`Collected ${plural(got.coins, 'coin')}${got.diamonds ? ` and ${plural(got.diamonds, 'diamond')}` : ''}.`);
  online.changed();
  drawFunds();
  drawGift();
  burstFrom(LOOKS.party['party-stars'], document.querySelector('#home .funds')!);
});
$('test-money').hidden = !TESTING;
$('test-money').addEventListener('click', () => { wallet.add({ coins: 1000, diamonds: 100 }); online.changed(); drawFunds(); sound('buy'); });
$('info-ok').addEventListener('click', () => $<HTMLDialogElement>('info').close());
$('info').addEventListener('close', () => { const then = afterInfo; afterInfo = () => {}; then(); });
$('result-main').addEventListener('click', () => mainAction());
$('result-again').addEventListener('click', () => startLevel(level, true));
$('result-home').addEventListener('click', showMap);
$('result').addEventListener('cancel', (e) => { e.preventDefault(); showMap(); });
const drawMute = () => $('mute').setAttribute('aria-pressed', String(!progress.muted));
$('mute').addEventListener('click', () => { progress.muted = !progress.muted; drawMute(); sound('flip'); });
$('testing').hidden = !TESTING;
$('open-all').addEventListener('change', (e) => { progress.openAll = (e.target as HTMLInputElement).checked; drawHome(); });

$('fan').innerHTML = [0, 2, 7].map((s) => `<div class="face" style="background:${symbolOf(s).bg}">${symbolSvg(s)}</div>`).join('');
drawMute();
showHome();
// ---------- The phone's back button ----------
void onBack(() => {
  const open = [...document.querySelectorAll<HTMLDialogElement>('dialog[open]')].at(-1);
  if (open?.id === 'result') showMap();
  else if (open) open.close();
  else if (!$('game').hidden) showMap();
  else if (!$('shop').hidden) $('shop-back').click();
  else if (!$('me').hidden) $('me-back').click();
  else return false;
  return true;
});

// ---------- Links from friends ----------
function openLink(): boolean {
  const { challenge: dare, code } = readLink(location.hash);
  if (!dare && !code) return false;
  try { history.replaceState(null, '', location.pathname + location.search); } catch { /* not allowed here */ }
  if (code) void online.remember(code).catch(() => {});
  if (!dare) { openMe(); return true; }
  $('dare-stars').innerHTML = stars(dare.stars);
  $('dare-text').textContent = `Your friend finished level ${dare.level} in ${plural(dare.moves, 'move')}. You get exactly the same cards. Can you do better?`;
  $('dare-yes').onclick = () => { $<HTMLDialogElement>('dare').close(); challenge = dare; startLevel(dare.level); };
  $<HTMLDialogElement>('dare').showModal();
  return true;
}
$('dare-no').addEventListener('click', () => $<HTMLDialogElement>('dare').close());
window.addEventListener('hashchange', () => { if (readLink(location.hash).code || readLink(location.hash).challenge) { showHome(); openLink(); } });
if (!openLink() && !$('gift').hidden && wallet.dailyDay() !== null) showDaily();
