import type { Currency, Money } from './economy';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

const COIN = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="11" fill="#d98a00"/><circle cx="12" cy="11" r="10" fill="#ffc83a"/><path d="M12 5l1.900 4 4.300.500-3.200 3 .900 4.300L12 14.600l-3.900 2.200.900-4.300-3.200-3 4.300-.500z" fill="#d98a00"/></svg>'.replace(/(\.\d)00/g, '$1');
const DIAMOND = '<svg class="diamond" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3h12l5 7-11 12L1 10z" fill="#22a7e0"/><path d="M6 3l2 7H1zM18 3l-2 7h7z" fill="#8fe0ff"/><path d="M8 10h8l-4 12z" fill="#5cc8f5"/><path d="M12 3 8 10h8z" fill="#d8f5ff"/></svg>';

export const price = (n: number, currency: Currency) =>
  `<span class="money">${currency === 'coins' ? COIN : DIAMOND}${n.toLocaleString('en')}<span class="sr"> ${n === 1 ? currency.slice(0, -1) : currency}</span></span>`;
export const money = (m: Money, sign = '') =>
  (['coins', 'diamonds'] as const).filter((c) => m[c] > 0).map((c) => price(m[c], c).replace('</svg>', `</svg>${sign}`)).join('');
