// Draws the app icon, splash and Play Store pictures: node store/make-art.cjs
// Needs Playwright, and `npm run build` first with VITE_STORE=1.
const { chromium } = require('playwright');
const { mkdirSync, readFileSync, writeFileSync } = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..'), res = path.join(root, 'android/app/src/main/res');
const src = readFileSync(path.join(root, 'src/symbols.ts'), 'utf8');
const C = { K: '#231942', W: '#fff', R: '#e4263f', Y: '#ffc21a', G: '#1f9d55', B: '#1c6dd0', P: '#f0559a', O: '#f57c1f' };
const art = (name) => { const m = new RegExp(`name: '${name}', bg: '(#\\w+)', art: \`(.*?)\` }`).exec(src); return { bg: m[1], svg: `<svg viewBox="0 0 64 64">${m[2].replace(/\$\{(\w)\}/g, (_, k) => C[k])}</svg>` }; };
const RAYS = 'repeating-conic-gradient(from 0deg at 50% 50%, #ffb71b 0 10deg, #ff9d14 10deg 20deg)';
const card = (name, w, css) => { const a = name && art(name); return `<div style="position:absolute;left:50%;top:50%;width:${w}px;height:${w * 1.25}px;margin:${-w * .625}px 0 0 ${-w / 2}px;border:${w * .055}px solid #fff;border-radius:${w * .15}px;box-sizing:border-box;display:grid;place-items:center;background:${a ? a.bg : '#e6286f'};box-shadow:0 ${w * .03}px ${w * .08}px #23194255;${css}">${a ? a.svg.replace('<svg ', '<svg style="width:82%" ') : `<div style="width:42%;aspect-ratio:1;border-radius:50%;background:#ffb71b;border:${w * .055}px solid #fff"></div>`}</div>`; };
const pair = (s) => card(null, s * .4, `transform:translate(${-s * .1}px,${-s * .015}px) rotate(-14deg)`) + card('Lotus', s * .4, `transform:translate(${s * .085}px,${s * .015}px) rotate(9deg)`);

(async () => {
  const b = await chromium.launch();
  const shot = async (w, h, html, file, clear = false) => { const p = await b.newPage({ viewport: { width: w, height: h } }); await p.setContent(`<body style="margin:0;position:relative;overflow:hidden;width:${w}px;height:${h}px;${clear ? '' : `background:${RAYS}`}">${html}`); await p.evaluate(() => document.fonts.ready); mkdirSync(path.dirname(file), { recursive: true }); await p.screenshot({ path: file, omitBackground: clear }); await p.close(); };
  const sizes = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [d, k] of Object.entries(sizes)) {
    const full = 108 * k, old = 48 * k; // new icons are 108 units with the middle 66 always visible
    await shot(full, full, pair(full * .8), `${res}/mipmap-${d}/ic_launcher_foreground.png`, true);
    await shot(full, full, '', `${res}/mipmap-${d}/ic_launcher_background.png`);
    for (const [n, r] of [['ic_launcher', '20%'], ['ic_launcher_round', '50%']])
      await shot(old, old, `<div style="position:absolute;inset:0;border-radius:${r};background:${RAYS};overflow:hidden">${pair(old * 1.15)}</div>`, `${res}/mipmap-${d}/${n}.png`, true);
  }
  await shot(512, 512, pair(512 * 1.2), path.join(__dirname, 'icon-512.png'));
  const font = readFileSync(path.join(root, 'node_modules/@fontsource/baloo-2/files/baloo-2-latin-800-normal.woff2')).toString('base64');
  const text = `<style>@font-face{font-family:B;src:url(data:font/woff2;base64,${font})}*{font-family:B}</style>`;
  await shot(1024, 500, `${text}<div style="position:absolute;inset:0 0 0 0;background:repeating-conic-gradient(from 0deg at 26% 50%, #ffb71b 0 7deg, #ff9d14 7deg 14deg)"></div><div style="position:absolute;left:0;top:0;width:540px;height:500px">${card('Kite', 190, 'transform:translate(-130px,22px) rotate(-13deg)')}${card('Bell', 190, 'transform:translate(130px,22px) rotate(13deg)')}${card('Lotus', 215, '')}</div><div style="position:absolute;left:520px;top:128px;width:480px;color:#231942"><div style="font-size:92px;line-height:.95">Memory<br>Quest</div><div style="font-size:31px;margin-top:14px">1000 levels. How many can you remember?</div></div>`, path.join(__dirname, 'feature-1024x500.png'));

  // Screenshots of the real game
  const p = await b.newPage({ viewport: { width: 360, height: 640 }, deviceScaleFactor: 3 });
  const url = 'file://' + path.join(root, 'dist/index.html');
  const save = async (n) => { await p.waitForTimeout(500); await p.screenshot({ path: path.join(__dirname, `phone-${n}.png`) }); };
  await p.goto(url);
  const start = async (upto, inUse = {}) => { await p.evaluate(([u, use]) => {
    const best = {}; for (let i = 1; i <= u; i++) best[i] = { stars: i % 7 === 3 ? 2 : 3, moves: 12 };
    const d = new Date(), day = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    localStorage.setItem('memory-quest:v1', JSON.stringify({ best }));
    localStorage.setItem('memory-quest:wallet:v1', JSON.stringify({ device: 'storepicture', ledger: { storepicture: { coinsIn: 1240, coinsOut: 0, diamondsIn: 85, diamondsOut: 0 } }, owned: Object.values(use), inUse: use, inUseAt: 1, bonuses: [], daily: { day, streak: 3 }, winsToOffer: 9 }));
  }, [upto, inUse]); await p.reload(); };
  const play = async (n, pairs, wrong) => {
    await p.click('#play'); await p.waitForTimeout(150); if (await p.evaluate(() => document.getElementById('info').open)) await p.click('#info-ok');
    await p.waitForTimeout(3600); const seen = {}; let made = 0;
    for (let t = 0; t < 160 && made < pairs; t++) {
      const cs = await p.evaluate(() => [...document.querySelectorAll('#board .card')].map((e) => ({ id: e.dataset.id, l: e.getAttribute('aria-label').replace(/^Card \d+, /, ''), open: e.classList.contains('open') })));
      const down = cs.filter((c) => !c.open && c.l !== 'locked'), up = cs.find((c) => c.open && !/matched/.test(c.l));
      if (up && !down.length) break;
      let c = up ? down.find((d) => seen[d.id] === up.l) : down.find((d) => seen[d.id] && down.some((o) => o !== d && seen[o.id] === seen[d.id]));
      c ??= down.find((d) => !seen[d.id]) ?? down[0]; if (!c) break;
      await p.evaluate((i) => document.querySelector(`#board .card[data-id="${i}"]`).click(), c.id);
      seen[c.id] = (await p.locator(`#board .card[data-id="${c.id}"]`).getAttribute('aria-label')).replace(/^Card \d+, /, '').replace(', matched', '');
      await p.waitForTimeout(60); made = await p.locator('#board .matched').count() / 2; if (up) await p.waitForTimeout(870);
    }
    if (wrong) await p.evaluate(() => [...document.querySelectorAll('#board .card:not(.open)')].find((e) => /face down/.test(e.ariaLabel || e.getAttribute('aria-label')))?.click());
    await save(n);
  };
  await start(0); await save('1-home');
  await start(13); await play('2-play', 4, true);
  await start(100); await p.click('#play'); await p.waitForTimeout(150); if (await p.evaluate(() => document.getElementById('info').open)) await p.click('#info-ok'); await p.waitForTimeout(100); await save('3-first-look');
  await start(400); await play('4-ice', 6, false);
  await start(149); await play('5-boss', 7, false);
  await start(212); await p.evaluate(() => document.querySelector('#level-list .current').scrollIntoView({ block: 'end' })); await save('6-map');
  await start(60, { theme: 'theme-peacock', back: 'back-feather' }); await p.click('#open-shop'); await p.click('#tab-backs'); await save('7-shop');
  await start(0); await p.click('#play'); await p.waitForTimeout(200);
  for (let i = 0; i < 40 && !(await p.evaluate(() => document.getElementById('result').open)); i++) { await p.evaluate(() => { (document.querySelector('.hand')?.parentElement ?? document.querySelector('#board .card:not(.open)'))?.click(); }); await p.waitForTimeout(400); }
  await p.waitForTimeout(700); await save('8-win');
  await b.close();
})().catch((e) => { console.error(e); process.exit(1); });
