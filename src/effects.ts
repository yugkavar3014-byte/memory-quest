import type { Particles } from './looks';

const calm = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Sends particles flying from a point on the screen, then cleans up. */
export function burst(p: Particles | undefined, x: number, y: number): void {
  if (!p || calm.matches) return;
  const layer = document.getElementById('fx')!;
  if (layer.childElementCount > 150) return; // keeps slow phones smooth
  for (let i = 0; i < p.count; i++) {
    const el = document.createElement('span');
    const color = p.colors[i % p.colors.length];
    el.style.cssText = `left:${x}px;top:${y}px;color:${color}`;
    let frames: Keyframe[];
    if (p.ring) {
      el.className = 'ring';
      frames = [{ transform: 'scale(.1)', opacity: 1 }, { transform: `scale(${p.spread / 20})`, opacity: 0 }];
    } else {
      const angle = (i / p.count) * Math.PI * 2 + Math.random() * 0.5;
      const reach = p.spread * (0.55 + Math.random() * 0.45);
      const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach;
      const turn = Math.random() * 180 - 90;
      const size = p.size * (0.7 + Math.random() * 0.5);
      el.innerHTML = `<svg viewBox="0 0 24 24" width="${size}" height="${size}" style="margin:${-size / 2}px">${p.art[i % p.art.length]}</svg>`;
      frames = [
        { transform: 'scale(.2)', opacity: 1 },
        { transform: `translate(${dx}px,${dy}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.45, easing: 'ease-in' },
        { transform: `translate(${dx * 1.15}px,${dy + p.drift}px) rotate(${turn}deg) scale(.4)`, opacity: 0 },
      ];
    }
    layer.append(el);
    el.animate(frames, { duration: p.ms, delay: p.ring ? i * 110 : 0, easing: 'ease-out', fill: 'both' }).onfinish = () => el.remove();
  }
}

/** Used when the screen changes. */
export const clearEffects = (): void => { document.getElementById('fx')!.innerHTML = ''; };

export function burstFrom(p: Particles | undefined, el: Element): void {
  const r = el.getBoundingClientRect();
  burst(p, r.left + r.width / 2, r.top + r.height / 2);
}
