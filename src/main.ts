import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-600.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import './style.css';
import { Game } from './game';
import { LEVEL_COUNT, dealLevel, levelConfig, starsFor } from './levels';
import { Progress } from './progress';
import { play } from './sound';
import { SYMBOLS, symbolSvg } from './symbols';

const MISS_MS = 800;       // how long a wrong pair stays visible
const TUTORIAL_LEVELS = 3; // levels that show the pointing hand

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
const clock = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
const STAR = 'm12 1.5 3.2 6.9 7.5.9-5.5 5.2 1.4 7.4L12 18.2l-6.6 3.7 1.4-7.4L1.3 9.3l7.5-.9z';
const stars = (got: number) =>
  [1, 2, 3].map((n) => `<svg viewBox="0 0 24 24" aria-hidden="true" class="${n <= got ? 'got' : ''}" style="--i:${n}"><path d="${STAR}"/></svg>`).join('');
const LOCK = '<svg class="lock" viewBox="0 0 24 24" aria-hidden="true"><path d="M7 10V7a5 5 0 0 1 10 0v3h2v12H5V10zm3 0h4V7a2 2 0 0 0-4 0z"/></svg>';
const HAND = '<path d="M20 5q5 0 5 5v15l13 3q7 2 6 9l-2 13q-1 8-9 8H23q-5 0-8-4L5 40q-3-4 1-6t9 3V10q0-5 5-5z" fill="#fff" stroke="#231942" stroke-width="3.5" stroke-linejoin="round"/>';

// Reading localStorage itself can throw when a browser blocks it.
const storage = (() => { try { return window.localStorage; } catch { return { getItem: () => null, setItem: () => {} }; } })();
const progress = new Progress(storage);
const sound = (name: Parameters<typeof play>[0]) => play(name, progress.muted);
const buzz = (pattern: number | number[]) => { try { navigator.vibrate?.(pattern); } catch { /* not supported */ } };

let level = 1;
let game = new Game([]);
let elapsedMs = 0;
let running = false;  // the clock starts on the first tap
let lastTick = 0;
let over = true;
let timeouts: number[] = [];
const later = (fn: () => void, ms: number) => timeouts.push(window.setTimeout(fn, ms));

// ---------- Home ----------
function showHome() {
  stopLevel();
  const next = progress.nextLevel();
  const allDone = !!progress.best(LEVEL_COUNT);
  $('play').textContent = `Play level ${next}`;
  $('play').dataset.level = String(next);
  $('total').textContent = `${progress.totalStars()} of ${LEVEL_COUNT * 3} stars`;
  $('level-list').innerHTML = Array.from({ length: LEVEL_COUNT }, (_, i) => {
    const n = i + 1;
    const got = progress.best(n)?.stars ?? 0;
    const open = progress.isOpen(n);
    const label = `Level ${n}, ${!open ? 'locked' : got ? plural(got, 'star') : 'not finished'}`;
    return `<li><button type="button" data-level="${n}" aria-label="${label}" class="${n === next && !allDone ? 'current' : ''}" ${open ? '' : 'disabled'}>${n}${open ? `<span class="stars">${stars(got)}</span>` : LOCK}</button></li>`;
  }).join('');
  $('game').hidden = true;
  $('home').hidden = false;
  window.scrollTo(0, 0);
}

// ---------- Playing a level ----------
function stopLevel() {
  over = true;
  running = false;
  timeouts.forEach(clearTimeout);
  timeouts = [];
  $<HTMLDialogElement>('result').close();
}

function startLevel(n: number) {
  stopLevel();
  level = n;
  game = new Game(dealLevel(n));
  elapsedMs = 0;
  over = false;
  const { cols, rows } = levelConfig(n);
  const board = $('board');
  board.className = '';
  board.style.setProperty('--cols', String(cols));
  board.style.setProperty('--rows', String(rows));
  // Face-down cards hold no picture, so the answer isn't hidden in the page.
  board.innerHTML = game.cards.map((_, i) =>
    `<button type="button" class="card" data-i="${i}" style="--i:${i}"><span class="inner"><span class="back"></span><span class="face"></span></span></button>`).join('');
  game.cards.forEach((_, i) => drawCard(i));
  $('level-name').textContent = `Level ${n}`;
  $('tip').textContent = n === 1 ? 'Tap the card the hand points to.' : n === 11 ? 'New: beat the clock. It starts on your first tap.' : '';
  $('home').hidden = true;
  $('game').hidden = false;
  window.scrollTo(0, 0);
  drawStatus();
  drawHand();
}

const cardEl = (i: number) => $('board').children[i] as HTMLElement;

function drawCard(i: number) {
  const { state, symbol } = game.cards[i];
  const el = cardEl(i);
  const face = el.querySelector<HTMLElement>('.face')!;
  if (state !== 'down') {
    face.style.background = SYMBOLS[symbol].bg;
    face.innerHTML = symbolSvg(symbol);
  }
  el.classList.toggle('open', state !== 'down');
  el.classList.toggle('matched', state === 'matched');
  el.setAttribute('aria-label', `Card ${i + 1}, ${state === 'down' ? 'face down' : SYMBOLS[symbol].name + (state === 'matched' ? ', matched' : '')}`);
}

function drawStatus() {
  $('moves').textContent = String(game.moves);
  $('moves-word').textContent = game.moves === 1 ? 'move' : 'moves';
  const { timeLimit } = levelConfig(level);
  const left = timeLimit === null ? 0 : Math.max(0, Math.ceil(timeLimit - elapsedMs / 1000));
  $('timer').textContent = timeLimit === null ? '' : clock(left);
  $('timer').classList.toggle('low', timeLimit !== null && left <= 10);
}

function drawHand() {
  document.querySelector('.hand')?.remove();
  if (level > TUTORIAL_LEVELS || over || progress.best(level)) return;
  const i = game.guide();
  if (i < 0) return;
  cardEl(i).insertAdjacentHTML('beforeend', `<svg class="hand" viewBox="0 0 48 62" aria-hidden="true">${HAND}</svg>`);
}

function tapCard(i: number) {
  if (over) return;
  const result = game.flip(i);
  if (result === 'ignored') return;
  if (!running) { running = true; lastTick = performance.now(); }
  // A match changes two cards, so redraw them all; there are only a few.
  game.cards.forEach((_, n) => drawCard(n));
  drawStatus();
  drawHand();
  const name = SYMBOLS[game.cards[i].symbol].name;

  if (result === 'first') {
    sound('flip');
    $('say').textContent = name;
    if (level === 1) $('tip').textContent = 'Now find the card with the same picture.';
  } else if (result === 'miss') {
    sound('miss');
    buzz([30, 40, 30]);
    $('say').textContent = `${name}. Not a pair.`;
    game.cards.forEach((c, n) => { if (c.state === 'up') cardEl(n).classList.add('miss'); });
    later(() => {
      for (const n of game.coverMiss()) { cardEl(n).classList.remove('miss'); drawCard(n); }
      drawHand();
    }, MISS_MS);
  } else {
    sound('match');
    buzz(25);
    $('say').textContent = `${name}. Pair found.`;
    if (level === 1) $('tip').textContent = 'A pair! Matched cards stay open.';
    if (result === 'win') win();
  }
}

// ---------- Winning and losing ----------
function win() {
  over = true;
  running = false;
  const seconds = Math.ceil(elapsedMs / 1000);
  const got = starsFor(level, game.moves, seconds);
  progress.record(level, got, game.moves);
  $('board').classList.add('won');
  const { three } = levelConfig(level).goals;
  const time = three.seconds === null ? '' : ` in ${plural(seconds, 'second')}`;
  const goalTime = three.seconds === null ? '' : ` within ${three.seconds} seconds`;
  later(() => {
    sound('win');
    showResult({
      got,
      title: got === 3 ? 'Perfect memory!' : got === 2 ? 'Well played!' : 'Level complete!',
      text: `You found every pair with ${plural(game.moves, 'move')}${time}.`,
      goal: got === 3 ? '' : `For 3 stars: ${three.moves} moves or fewer${goalTime}.`,
      main: level < LEVEL_COUNT ? `Play level ${level + 1}` : 'See all levels',
      go: () => (level < LEVEL_COUNT ? startLevel(level + 1) : showHome()),
    });
    if (level === LEVEL_COUNT) $('result-goal').textContent += ' That was the last level for now.';
  }, 1300);
}

function lose() {
  over = true;
  running = false;
  timeouts.forEach(clearTimeout);
  timeouts = [];
  sound('lose');
  const left = game.cards.filter((c) => c.state !== 'matched').length / 2;
  showResult({ got: 0, title: "Time's up", text: `${plural(left, 'pair')} left to find. The cards stay in the same places, so you can use what you remember.`, goal: '', main: 'Try again', go: () => startLevel(level) });
}

let mainAction = () => {};
function showResult(r: { got: number; title: string; text: string; goal: string; main: string; go: () => void }) {
  $('result-stars').innerHTML = stars(r.got);
  $('result-stars').setAttribute('aria-label', `${r.got} of 3 stars`);
  $('result-title').textContent = r.title;
  $('result-text').textContent = r.text;
  $('result-goal').textContent = r.goal;
  $('result-main').textContent = r.main;
  $('result-again').hidden = r.got === 0; // "Try again" is already the main button
  mainAction = r.go;
  $<HTMLDialogElement>('result').showModal();
}

// ---------- Clock (stops while the game is in the background) ----------
setInterval(() => {
  const now = performance.now();
  if (running && !document.hidden) {
    elapsedMs += Math.min(now - lastTick, 1000);
    drawStatus();
    const { timeLimit } = levelConfig(level);
    if (timeLimit !== null && elapsedMs >= timeLimit * 1000) lose();
  }
  lastTick = now;
}, 200);

// ---------- Buttons ----------
$('board').addEventListener('click', (e) => {
  const card = (e.target as HTMLElement).closest<HTMLElement>('.card');
  if (card) tapCard(Number(card.dataset.i));
});
$('home').addEventListener('click', (e) => {
  const button = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-level]');
  if (button) startLevel(Number(button.dataset.level));
});
$('back').addEventListener('click', showHome);
$('restart').addEventListener('click', () => startLevel(level));
$('result-main').addEventListener('click', () => mainAction());
$('result-again').addEventListener('click', () => startLevel(level));
$('result-home').addEventListener('click', showHome);
$('result').addEventListener('cancel', (e) => { e.preventDefault(); showHome(); });
const drawMute = () => $('mute').setAttribute('aria-pressed', String(!progress.muted));
$('mute').addEventListener('click', () => { progress.muted = !progress.muted; drawMute(); sound('flip'); });

$('fan').innerHTML = [0, 2, 7].map((s) => `<div class="face" style="background:${SYMBOLS[s].bg}">${symbolSvg(s)}</div>`).join('');
drawMute();
showHome();
