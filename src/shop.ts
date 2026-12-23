import { $, price } from './dom';
import { COIN_PACKS, ITEMS, itemById, type Item, type Slot } from './economy';
import { burst, burstFrom, clearEffects } from './effects';
import { LOOKS, applyLook, thumb, type Look } from './looks';
import { symbolOf, symbolSvg } from './symbols';
import type { Wallet } from './wallet';

const TABS: { id: string; name: string; groups: { slot: Slot; title: string; standard: string }[] }[] = [
  { id: 'taps', name: 'Taps', groups: [{ slot: 'tap', title: 'Tap animations', standard: 'None' }] },
  { id: 'themes', name: 'Themes', groups: [{ slot: 'theme', title: 'Themes', standard: 'World colours' }] },
  { id: 'backs', name: 'Backs', groups: [{ slot: 'back', title: 'Card backs', standard: 'World backs' }] },
  { id: 'effects', name: 'Effects', groups: [{ slot: 'flip', title: 'Card flips', standard: 'Turn' }, { slot: 'party', title: 'Match celebrations', standard: 'None' }] },
  { id: 'coins', name: 'Coins', groups: [] },
];
// Nothing to buy there until Phase 6, and stores don't like empty shops.
if (import.meta.env.VITE_STORE === '1') TABS.pop();
const SLOT_NAME: Record<Slot, string> = { tap: 'tap animation', theme: 'theme', back: 'card back', flip: 'card flip', party: 'match celebration' };
/** "Hearts tap animation", for suggestions. */
export const fullName = (i: Item) => `${i.name} ${SLOT_NAME[i.slot]}`;

const DEMO = [7, 13, 7, 13]; // pictures on the four try-out cards

export class Shop {
  private tab = TABS[0];
  private picked: { slot: Slot; id: string | null } = { slot: 'tap', id: null };
  private world = 0;
  private up: number[] = [];
  private timers: number[] = [];
  private autoTaps: number[] = [];

  constructor(private wallet: Wallet, private onChange: () => void, private sound: (name: 'flip' | 'match' | 'buy' | 'locked') => void) {
    $('shop-tabs').innerHTML = TABS.map((t) => `<button type="button" role="tab" id="tab-${t.id}" data-tab="${t.id}" aria-controls="shop-items">${t.name}</button>`).join('');
    $('shop-tabs').addEventListener('click', (e) => {
      const id = (e.target as HTMLElement).closest<HTMLElement>('[data-tab]')?.dataset.tab;
      if (id) this.show(id);
    });
    $('shop-tabs').addEventListener('keydown', (e) => {
      const step = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
      if (!step) return;
      const next = TABS[(TABS.indexOf(this.tab) + step + TABS.length) % TABS.length];
      this.show(next.id);
      $(`tab-${next.id}`).focus();
    });
    $('shop-items').addEventListener('click', (e) => {
      const tile = (e.target as HTMLElement).closest<HTMLElement>('[data-slot]');
      if (!tile) return;
      this.pick(tile.dataset.slot as Slot, tile.dataset.id || null);
      this.demo();
    });
    $('shop-action').addEventListener('click', () => this.act());
    $('stage').addEventListener('click', (e) => {
      const card = (e.target as HTMLElement).closest<HTMLElement>('.card');
      if (!card) return;
      this.autoTaps.forEach(clearTimeout); // the player takes over
      const r = card.getBoundingClientRect();
      const { clientX: x, clientY: y } = e;
      this.tapDemo(Number(card.dataset.n), x || r.left + r.width / 2, y || r.top + r.height / 2);
    });
  }

  /** `itemId` opens the shop with that item already on show. */
  open(world: number, itemId?: string): void {
    this.world = world;
    const item = itemId ? itemById(itemId) : undefined;
    const tab = item ? TABS.find((t) => t.groups.some((g) => g.slot === item.slot))! : TABS[0];
    this.show(tab.id);
    if (item) { this.pick(item.slot, item.id); this.demo(); }
  }
  close(): void { this.stopDemo(); }

  private show(tabId: string) {
    this.tab = TABS.find((t) => t.id === tabId)!;
    for (const t of TABS) {
      const on = t === this.tab;
      $(`tab-${t.id}`).setAttribute('aria-selected', String(on));
      $(`tab-${t.id}`).tabIndex = on ? 0 : -1;
    }
    $('shop-items').setAttribute('aria-labelledby', `tab-${tabId}`);
    this.stopDemo();
    const group = this.tab.groups[0];
    $('shop-try').hidden = !group;
    if (group) this.pick(group.slot, this.wallet.using(group.slot));
    else { this.dress(); this.draw(); }
  }

  private pick(slot: Slot, id: string | null) {
    this.stopDemo();
    this.picked = { slot, id };
    this.dress();
    this.draw();
  }

  private look(slot: Slot) { return this.picked.slot === slot && this.tab.groups.length ? this.picked.id : this.wallet.using(slot); }
  private dress() {
    const look: Look = { theme: this.look('theme'), back: this.look('back'), flip: this.look('flip') };
    applyLook(this.world, look);
  }

  private draw() {
    const { wallet, picked } = this;
    this.onChange();
    if (!this.tab.groups.length) {
      $('shop-items').innerHTML = `<p class="soon">Coin packs are coming soon. For now, earn coins by finishing levels.</p><div class="tiles">${COIN_PACKS.map((p) =>
        `<div class="tile"><span class="swatch flat">${price(p.coins, 'coins')}</span><strong>${p.name}</strong><span>Coming soon</span></div>`).join('')}</div>`;
      return;
    }
    const tile = (slot: Slot, id: string | null, name: string, status: string) => {
      const on = picked.slot === slot && picked.id === id;
      return `<button type="button" class="tile" data-slot="${slot}" data-id="${id ?? ''}" aria-pressed="${on}">${thumb(slot, id, this.world)}<strong>${name}</strong>${status}</button>`;
    };
    $('shop-items').innerHTML = this.tab.groups.map((g) => {
      const status = (id: string | null, i?: Item) =>
        wallet.using(g.slot) === id ? '<span class="using">In use</span>' : !i || wallet.owns(i.id) ? '<span>Yours</span>' : price(i.price, i.currency);
      return `<h2>${g.title}</h2><div class="tiles">${tile(g.slot, null, g.standard, status(null))}${ITEMS.filter((i) => i.slot === g.slot).map((i) => tile(g.slot, i.id, i.name, status(i.id, i))).join('')}</div>`;
    }).join('');

    const item = picked.id ? itemById(picked.id)! : null;
    const button = $<HTMLButtonElement>('shop-action');
    const group = this.tab.groups.find((g) => g.slot === picked.slot)!;
    $('shop-name').textContent = item?.name ?? group.standard;
    const mine = !item || wallet.owns(item.id);
    const inUse = wallet.using(picked.slot) === picked.id;
    const missing = item && !mine ? wallet.missing(item) : 0;
    button.disabled = inUse || missing > 0;
    button.innerHTML = inUse ? 'In use' : mine ? 'Use' : missing ? `${price(missing, item!.currency)} more needed` : `Buy for ${price(item!.price, item!.currency)}`;
  }

  private act() {
    const { slot, id } = this.picked;
    if (id && !this.wallet.owns(id)) {
      if (!this.wallet.buy(id)) { this.sound('locked'); return; }
      this.sound('buy');
      burstFrom(LOOKS.party['party-stars'], $('shop-action'));
      $('say').textContent = `${itemById(id)!.name} is yours, and in use.`;
    } else {
      this.wallet.use(slot, id);
      this.sound('flip');
    }
    this.dress();
    this.draw();
  }

  // ---------- The four cards at the top, to try things on ----------
  private stopDemo() {
    [...this.timers, ...this.autoTaps].forEach(clearTimeout);
    this.timers = [];
    this.autoTaps = [];
    this.up = [];
    clearEffects();
    $('stage').innerHTML = DEMO.map((s, n) =>
      `<button type="button" class="card" data-n="${n}" aria-label="Try-out card ${n + 1}"><span class="inner"><span class="back"></span><span class="face" style="background:${symbolOf(s).bg}">${symbolSvg(s)}</span></span></button>`).join('');
  }
  private demo() {
    [0, 2].forEach((n, i) => this.autoTaps.push(window.setTimeout(() => {
      const r = $('stage').children[n].getBoundingClientRect();
      this.tapDemo(n, r.left + r.width / 2, r.top + r.height / 2);
    }, 250 + i * 650)));
  }
  private tapDemo(n: number, x: number, y: number) {
    if (this.up.includes(n) || this.up.length === 2) return;
    const cards = [...$('stage').children];
    this.up.push(n);
    cards[n].classList.add('open');
    this.sound('flip');
    burst(LOOKS.tap[this.look('tap') ?? ''], x, y);
    if (this.up.length < 2) return;
    const [a, b] = this.up;
    const match = DEMO[a] === DEMO[b];
    this.timers.push(window.setTimeout(() => {
      if (match) for (const c of [a, b]) { cards[c].classList.add('matched'); burstFrom(LOOKS.party[this.look('party') ?? ''], cards[c]); }
      if (match) this.sound('match');
    }, 330));
    this.timers.push(window.setTimeout(() => {
      this.up = [];
      for (const c of cards) c.classList.remove('open', 'matched');
    }, 1500));
  }
}
