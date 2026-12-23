import { LEVEL_COUNT, WORLD_SIZE } from './levels';

export interface World {
  name: string;
  /** Picture shown for the world (a number from symbols.ts). */
  emblem: number;
  ground: string; deep: string;           // screen colours, white text sits on both
  back: [string, string]; dot: string;    // card back colours
  pattern: 'sunburst' | 'stripes' | 'checks' | 'rings' | 'waves';
}
const w = (name: string, emblem: number, ground: string, deep: string, a: string, b: string, dot: string, pattern: World['pattern']): World =>
  ({ name, emblem, ground, deep, back: [a, b], dot, pattern });

// One world for every 50 levels.
export const WORLDS: World[] = [
  w('Matchbox Lane', 3, '#075a63', '#04434b', '#ffb71b', '#ff9d14', '#e6286f', 'sunburst'),
  w('Blue Ocean', 5, '#0b4f8a', '#083a67', '#5fd4e8', '#35bdd8', '#ff7a3d', 'waves'),
  w('Mango Grove', 1, '#1d6b3a', '#124d28', '#ffd84a', '#f9c21f', '#e4572e', 'stripes'),
  w('Kite Festival', 0, '#8a2060', '#661545', '#8fdcff', '#65c8f5', '#ffc21a', 'checks'),
  w('Candy Street', 24, '#a3245a', '#7c1842', '#ffc9de', '#ff9fc2', '#19a7c4', 'rings'),
  w('Deep Jungle', 31, '#20562a', '#143d1c', '#a5dc5c', '#86c93c', '#7a2f8f', 'stripes'),
  w('Desert Road', 18, '#8a4513', '#66310b', '#ffdb8f', '#fac766', '#17824a', 'waves'),
  w('Snowy Peak', 19, '#2f5f8f', '#21476d', '#ffffff', '#d5ebff', '#1767b3', 'checks'),
  w('Lamp Festival', 10, '#5b1247', '#420b33', '#ffb03a', '#ff8f1f', '#8a1f6c', 'sunburst'),
  w('Monsoon', 6, '#3c4a6b', '#2b3650', '#a8c5ea', '#86abdc', '#ffc21a', 'stripes'),
  w('Outer Space', 16, '#241f5c', '#181442', '#b59bff', '#9678f5', '#ffb71b', 'rings'),
  w('Shell Harbour', 22, '#0c6470', '#084a53', '#ffc3a8', '#ffa583', '#123f73', 'waves'),
  w('Spice Market', 29, '#8f2d1c', '#6b1f12', '#ffcf5c', '#f5b42a', '#1f7a4d', 'checks'),
  w('Moonlit Lake', 4, '#2c2f73', '#1f2156', '#ffe9a3', '#f9d86f', '#4a3fa8', 'rings'),
  w('Volcano', 26, '#7a1f2b', '#59141e', '#ff9a5c', '#ff7a3d', '#3a0f1a', 'sunburst'),
  w('Butterfly Garden', 20, '#4a6418', '#354a0f', '#f7b3df', '#f08ecd', '#6a2fb0', 'checks'),
  w('Royal Palace', 21, '#6b1f5c', '#4e1443', '#ffd257', '#eeb52a', '#b01e3c', 'rings'),
  w('Thunder Valley', 25, '#414560', '#2f3248', '#ffe14d', '#f7cc1d', '#2f3248', 'stripes'),
  w('Rainbow Sky', 27, '#1b5fa8', '#13477f', '#ffffff', '#ffd9ec', '#e4263f', 'rings'),
  w('Star Summit', 8, '#1f2a44', '#141c30', '#ffcf3f', '#ffb71b', '#b3124f', 'sunburst'),
];

export const worldOf = (level: number): number => Math.floor((level - 1) / WORLD_SIZE);
export const firstLevel = (world: number): number => world * WORLD_SIZE + 1;
export const lastLevel = (world: number): number => Math.min(LEVEL_COUNT, (world + 1) * WORLD_SIZE);

const PATTERNS: Record<World['pattern'], (a: string, b: string) => string> = {
  sunburst: (a, b) => `repeating-conic-gradient(from 0deg at 50% 50%, ${a} 0 10deg, ${b} 10deg 20deg)`,
  stripes: (a, b) => `repeating-linear-gradient(45deg, ${a} 0 8px, ${b} 8px 16px)`,
  checks: (a, b) => `repeating-conic-gradient(${a} 0 25%, ${b} 0 50%) 50% / 20px 20px`,
  rings: (a, b) => `repeating-radial-gradient(circle at 50% 50%, ${a} 0 8px, ${b} 8px 16px)`,
  waves: (a, b) => `radial-gradient(circle at 50% 100%, ${b} 0 38%, #fff8 39% 46%, transparent 47%) 0 0 / 20px 14px, ${a}`,
};

/** Dresses the whole screen in a world's colours. */
export function applyWorld(world: number): void {
  const { ground, deep, back, dot, pattern } = WORLDS[world];
  const style = document.documentElement.style;
  style.setProperty('--ground', ground);
  style.setProperty('--deep', deep);
  style.setProperty('--dot', dot);
  style.setProperty('--back', PATTERNS[pattern](...back));
  style.setProperty('--world-back', PATTERNS[pattern](...back));
  document.querySelector('meta[name=theme-color]')?.setAttribute('content', ground);
}
