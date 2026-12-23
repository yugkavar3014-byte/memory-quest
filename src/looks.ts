import { WORLDS, applyWorld } from './worlds';

// What each shop item looks like. Prices are in economy.ts.

// ---------- Particles, for tap animations and match celebrations ----------
export interface Particles {
  /** SVG shapes in a 24 x 24 box; currentColor is replaced by one of the colours. */
  art: string[];
  colors: string[];
  count: number;
  spread: number;   // how far they fly, in pixels
  drift: number;    // up (negative) or down (positive), in pixels
  size: number;
  ms: number;
  ring?: boolean;   // expanding circles instead of flying shapes
}
const path = (d: string) => `<path d="${d}" fill="currentColor"/>`;
const SPARK = path('M12 0q1.5 10.5 12 12-10.5 1.5-12 12Q10.5 13.5 0 12 10.5 10.5 12 0z');
const HEART = path('M12 22C-6 10 4-2 12 6c8-8 18 4 0 16z');
const PETAL = path('M12 1q11 11 0 22Q1 12 12 1z');
const FLAME = path('M12 0q9 9 8 16-1 8-8 8t-8-8Q4 10 9 7q1 3 2 4 3-4 1-11z');
const BOLT = path('M14 0 3 14h7L8 24 21 9h-8z');
const STAR = path('m12 1 3.3 7 7.7 1-5.6 5.3 1.4 7.700L12 18.3 5.2 22l1.4-7.700L1 9l7.7-1z');
const FLOWER = [0, 72, 144, 216, 288].map((a) => `<ellipse cx="12" cy="6" rx="4" ry="6" fill="currentColor" transform="rotate(${a} 12 12)"/>`).join('') + '<circle cx="12" cy="12" r="3.5" fill="#ffc21a"/>';
const DOT = '<circle cx="12" cy="12" r="7" fill="currentColor"/>';

interface Theme { ground: string; deep: string; rays: [string, string]; scene: string }
/** A small repeating picture for the screen background. */
const tile = (size: number, art: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">${art}</svg>`)}")`;
/** A card back: one picture in the middle of a plain or patterned colour. */
const back = (art: string, ground: string) =>
  `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 80">${art}</svg>`)}") center / 100% 100% no-repeat, ${ground}`;
const around = (n: number, art: string) => Array.from({ length: n }, (_, i) => `<g transform="rotate(${(360 / n) * i} 32 40)">${art}</g>`).join('');

export const LOOKS = {
  tap: {
    'tap-ripple': { art: [], colors: ['#ffffff', '#9fe8ff'], count: 3, spread: 62, drift: 0, size: 0, ms: 650, ring: true },
    'tap-sparkle': { art: [SPARK], colors: ['#fff6c9', '#ffd84a', '#ffffff'], count: 9, spread: 52, drift: 0, size: 20, ms: 650 },
    'tap-hearts': { art: [HEART], colors: ['#ff4f8b', '#ff9fc2', '#ffffff'], count: 7, spread: 38, drift: -46, size: 20, ms: 850 },
    'tap-petals': { art: [PETAL], colors: ['#ff8fc4', '#ffd1e6', '#ffc21a'], count: 11, spread: 58, drift: 34, size: 19, ms: 950 },
    'tap-fire': { art: [FLAME], colors: ['#ff5a1f', '#ffb01f', '#ffe27a'], count: 11, spread: 30, drift: -62, size: 26, ms: 700 },
    'tap-lightning': { art: [BOLT], colors: ['#fff15c', '#ffffff', '#8fdcff'], count: 8, spread: 66, drift: 0, size: 30, ms: 420 },
  } as Record<string, Particles>,
  party: {
    'party-stars': { art: [STAR], colors: ['#ffc21a', '#ffffff', '#ff7ab0'], count: 14, spread: 95, drift: 0, size: 24, ms: 950 },
    'party-flowers': { art: [FLOWER], colors: ['#ff7ab0', '#ffffff', '#c79bff'], count: 14, spread: 80, drift: 120, size: 26, ms: 1500 },
    'party-fireworks': { art: [DOT, SPARK], colors: ['#ff4f6d', '#ffd84a', '#5fe0ff', '#9dff8a', '#ffffff'], count: 30, spread: 135, drift: 26, size: 14, ms: 1200 },
  } as Record<string, Particles>,
  theme: {
    'theme-midnight': { ground: '#1b1f4b', deep: '#11143a', rays: ['#8fa2ff', '#7388f5'], scene: tile(90, '<g fill="#fff"><circle cx="12" cy="18" r="1.5" opacity=".7"/><circle cx="60" cy="9" r="1"/><circle cx="78" cy="52" r="1.8" opacity=".6"/><circle cx="34" cy="70" r="1.2"/><path d="m44 34 1.5 4.500L50 40l-4.5 1.500L44 46l-1.5-4.500L38 40l4.5-1.500z" opacity=".8"/></g>') },
    'theme-rose': { ground: '#8c2148', deep: '#6a1535', rays: ['#ffb8cf', '#ff9dbd'], scene: tile(80, '<g fill="none" stroke="#fff" stroke-opacity=".13" stroke-width="3"><circle cx="20" cy="22" r="12"/><path d="M14 22a6 6 0 0 1 12 0 4 4 0 0 1-8 0"/><circle cx="60" cy="62" r="12"/><path d="M54 62a6 6 0 0 1 12 0 4 4 0 0 1-8 0"/></g>') },
    'theme-tea': { ground: '#2c5a2e', deep: '#1c4020', rays: ['#d3ec8a', '#bfe06a'], scene: tile(120, '<g fill="none" stroke="#fff" stroke-opacity=".1" stroke-width="5"><path d="M0 30q30-24 60 0t60 0M0 70q30-24 60 0t60 0M0 110q30-24 60 0t60 0"/></g>') },
    'theme-peacock': { ground: '#0a4f63', deep: '#07394a', rays: ['#4fe0c4', '#2ccbb0'], scene: tile(72, '<g fill="none" stroke="#6ff0d6" stroke-opacity=".17" stroke-width="3"><path d="M0 36a36 36 0 0 1 72 0M12 36a24 24 0 0 1 48 0M24 36a12 12 0 0 1 24 0"/><path d="M-36 72a36 36 0 0 1 72 0 36 36 0 0 1 72 0M-24 72a24 24 0 0 1 48 0M48 72a24 24 0 0 1 48 0"/></g>') },
    'theme-palace': { ground: '#6e1a2c', deep: '#4f0f1d', rays: ['#ffd968', '#f4c03a'], scene: tile(80, '<g fill="none" stroke="#ffd968" stroke-opacity=".22" stroke-width="2.5"><path d="M40 4q22 14 22 36v36H18V40Q18 18 40 4zM40 18q12 9 12 24v34M40 18q-12 9-12 24v34"/></g>') },
  } as Record<string, Theme>,
  back: {
    'back-rangoli': back(around(8, '<path d="M32 40q-9-12 0-25 9 13 0 25z" fill="#ff5c93"/><circle cx="32" cy="11" r="3" fill="#ffd84a"/>') + around(8, '<path d="M32 40q-4-7 0-14 4 7 0 14z" fill="#ffd84a" transform="rotate(22.5 32 40)"/>') + '<circle cx="32" cy="40" r="5" fill="#fff"/>', '#5a1f8a'),
    'back-night': back('<path d="M12 20 28 14 44 26 50 46 34 52 26 66M44 26 34 52" fill="none" stroke="#7f8ff0" stroke-width="1.5"/><g fill="#fff"><path d="m28 7 2 5 5 2-5 2-2 5-2-5-5-2 5-2zM50 38l2.5 5.5L58 46l-5.5 2.5L50 54l-2.5-5.5L42 46l5.5-2.5z"/><circle cx="12" cy="20" r="2.5"/><circle cx="44" cy="26" r="3.5"/><circle cx="34" cy="52" r="3"/><circle cx="26" cy="66" r="2.5"/><circle cx="12" cy="44" r="1.2"/><circle cx="54" cy="10" r="1.2"/><circle cx="52" cy="70" r="1.2"/><circle cx="24" cy="34" r="1"/></g>', '#1a2360'),
    'back-paisley': back('<path d="M42 14q14 26-4 44-14 10-24-2-8-14 6-24 18-6 22-18z" fill="#fff3d1"/><path d="M39 24q6 20-6 30-9 6-14-2-4-9 5-15 12-5 15-13z" fill="#17827a"/><circle cx="27" cy="47" r="5" fill="#ffb71b"/><g fill="#ffb71b"><circle cx="10" cy="12" r="3"/><circle cx="54" cy="68" r="3"/><circle cx="10" cy="68" r="2"/><circle cx="54" cy="12" r="2"/></g>', '#c23b22'),
    'back-feather': back('<path d="M32 78V44" stroke="#c9a227" stroke-width="3"/><path d="M32 6q24 18 17 40-6 15-17 17-11-2-17-17Q8 24 32 6z" fill="#1f9d6b"/><path d="M32 16q16 13 12 28-4 10-12 11-8-1-12-11-4-15 12-28z" fill="#c9a227"/><path d="M32 26q10 8 8 18-3 7-8 7t-8-7q-2-10 8-18z" fill="#19b5c9"/><path d="M32 33q6 5 5 11-2 4-5 4t-5-4q-1-6 5-11z" fill="#1b2a8a"/>', '#0b3f52'),
    'back-elephant': back('<path d="M15 34q3-14 21-14 17 0 18 17v24h-9V50H29v11h-9V48q-3 0-4 5t-5 6q-5 0-5-5h3q2 0 2-6 0-8 4-14z" fill="#e8edf5"/><path d="M27 21h22q4 6 4 15-14 6-26 0z" fill="#e6286f"/><path d="M27 33q12 6 26 1" stroke="#ffd84a" stroke-width="3" fill="none"/><path d="M24 27q-9 0-8 9 5 7 10 0z" fill="#b9c4d8"/><circle cx="15" cy="37" r="1.8" fill="#231942"/><path d="M38 20q-5-3 0-10 5 7 0 10z" fill="#ffd84a"/>', 'repeating-conic-gradient(#f5b42a 0 25%, #eea516 0 50%) 50% / 18px 18px'),
  } as Record<string, string>,
};

/** Card flips are pure CSS (see "Flips" in style.css). */
export const FLIPS: Record<string, string> = { 'flip-tumble': 'tumble', 'flip-spin': 'spin', 'flip-jump': 'jump' };

export interface Look { theme: string | null; back: string | null; flip: string | null }

/** Dresses the whole screen: the world's own colours first, then anything the player chose. */
export function applyLook(world: number, look: Look): void {
  applyWorld(world);
  const root = document.documentElement;
  const set = (name: string, value: string) => root.style.setProperty(name, value);
  const theme = look.theme ? LOOKS.theme[look.theme] : null;
  if (theme) {
    set('--ground', theme.ground);
    set('--deep', theme.deep);
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme.ground);
  }
  set('--scene', theme?.scene ?? 'none');
  set('--ray1', theme?.rays[0] ?? '#ffb71b');
  set('--ray2', theme?.rays[1] ?? '#ff9d14');
  const cardBack = look.back ? LOOKS.back[look.back] : null;
  if (cardBack) set('--back', cardBack);
  root.classList.toggle('own-back', !!cardBack);
  root.dataset.flip = (look.flip && FLIPS[look.flip]) || 'turn';
}

/** Small pictures for the shop tiles. */
export function thumb(slot: string, id: string | null, world: number): string {
  if (slot === 'theme') {
    const t = id ? LOOKS.theme[id] : null;
    const [ground, a, b] = t ? [t.ground, ...t.rays] : [WORLDS[world].ground, '#ffb71b', '#ff9d14'];
    return `<span class="swatch" style="background:${t ? `${escapeAttr(t.scene)}, ` : ''}${ground}"><i style="background:repeating-conic-gradient(${a} 0 10deg, ${b} 0 20deg)"></i></span>`;
  }
  if (slot === 'back') return `<span class="swatch card-back"${id ? ` style="background:${escapeAttr(LOOKS.back[id])}"` : ''}>${id ? '' : '<b></b>'}</span>`;
  if (slot === 'flip') {
    const arrow = id === 'flip-tumble' ? 'M46 14q12 18 0 36m-7-5 7 6 5-8' : id === 'flip-spin' ? 'M10 46q22 14 44 0m-8-3 9 2-3 9M10 18q22-14 44 0m-8 3 9-2-3-9' : id === 'flip-jump' ? 'M32 12V2m-7 6 7-7 7 7M18 62h28' : 'M10 48q22 12 44 0m-8-3 9 2-3 9';
    return `<span class="swatch flat"><svg viewBox="-4 -4 72 72"><rect x="20" y="16" width="24" height="31" rx="4" fill="#ffb71b" stroke="#231942" stroke-width="3"/><path d="${arrow}" fill="none" stroke="#e6286f" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg></span>`;
  }
  const p = id ? LOOKS[slot as 'tap' | 'party'][id] : null;
  if (!p) return '<span class="swatch flat"><svg viewBox="0 0 64 64" fill="none" stroke="#8d89a3" stroke-width="5"><circle cx="32" cy="32" r="18"/><path d="M19 45 45 19"/></svg></span>';
  if (p.ring) return '<span class="swatch dark"><svg viewBox="0 0 64 64" fill="none" stroke="#9fe8ff" stroke-width="4"><circle cx="32" cy="32" r="8"/><circle cx="32" cy="32" r="17" opacity=".7"/><circle cx="32" cy="32" r="26" opacity=".4"/></svg></span>';
  const spots = slot === 'tap' ? [[20, 6, 26], [4, 32, 22], [36, 34, 24]] : [[21, 20, 24], [2, 4, 18], [44, 6, 17], [6, 42, 17], [42, 42, 19]];
  return `<span class="swatch dark"><svg viewBox="0 0 64 64">${spots.map(([x, y, s], i) => `<svg x="${x}" y="${y}" width="${s}" height="${s}" viewBox="0 0 24 24" color="${p.colors[i % p.colors.length]}">${p.art[i % p.art.length]}</svg>`).join('')}</svg></span>`;
}
const escapeAttr = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
