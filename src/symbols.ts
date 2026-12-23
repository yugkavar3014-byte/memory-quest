// The card pictures, drawn for this game. The order matters: levels refer to
// symbols by number, so only ever add new ones at the end of a list.
//   0-31   everyday pictures        90-99  special cards
//   100+   lookalikes: 100-107 is the first family, 110-117 the second, ...
export interface CardSymbol { name: string; bg: string; art: string }

const K = '#231942', W = '#fff', R = '#e4263f', Y = '#ffc21a', G = '#1f9d55', B = '#1c6dd0', P = '#f0559a', O = '#f57c1f';

export const SYMBOLS: CardSymbol[] = [
  { name: 'Kite', bg: '#bfe6ff', art: `<path d="M34 6 54 28 30 46 14 22z" fill="${R}"/><path d="M34 6 30 46 14 22z" fill="${Y}"/><path d="M34 6 30 46M14 22 54 28" stroke="${K}" stroke-width="2"/><path d="M30 46q-10 4-4 9t-6 6" fill="none" stroke="${K}" stroke-width="2.5"/><path d="m22 50 9 6-1-7-7 7z" fill="${P}"/>` },
  { name: 'Mango', bg: '#d8f2b8', art: `<path d="M36 14c16 2 20 18 12 30S20 60 13 48s4-20 9-26 8-8 14-8z" fill="${Y}"/><path d="M44 22c6 8 4 20-6 27" fill="none" stroke="${O}" stroke-width="5" stroke-linecap="round"/><path d="M35 15q0-6 4-9" stroke="#6b3d1e" stroke-width="4" stroke-linecap="round" fill="none"/><path d="M35 13Q22 2 12 11q10 9 23 2z" fill="${G}"/>` },
  { name: 'Lotus', bg: '#143d6b', art: `<path d="M32 50Q6 50 4 28q18 2 28 22Q42 30 60 28 58 50 32 50z" fill="#d93a83"/><path d="M32 50Q10 38 15 16q15 8 17 34Q34 24 49 16q5 22-17 34z" fill="${P}"/><path d="M32 50Q20 28 32 9q12 19 0 41z" fill="#ffc4de"/><path d="M12 55h40" stroke="#58c99a" stroke-width="5" stroke-linecap="round"/>` },
  { name: 'Sun', bg: '#ff8a3d', art: `<g stroke="#fff3b0" stroke-width="6" stroke-linecap="round"><path d="M32 5v7M32 52v7M5 32h7M52 32h7M13 13l5 5M46 46l5 5M13 51l5-5M46 18l5-5"/></g><circle cx="32" cy="32" r="15" fill="${Y}"/><path d="M26 30v1M38 30v1" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M26 37q6 5 12 0" fill="none" stroke="${K}" stroke-width="2.5" stroke-linecap="round"/>` },
  { name: 'Moon', bg: '#3b2a7a', art: `<path d="M42 8a25 25 0 1 0 14 36A22 22 0 0 1 42 8z" fill="#ffe9a3"/><path d="m50 14 2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="${W}"/><circle cx="46" cy="36" r="2" fill="${W}"/>` },
  { name: 'Fish', bg: '#ffd9c2', art: `<path d="M44 32 60 18v28z" fill="#0e6f8c"/><path d="M4 33q20-26 44-1-22 26-44 1z" fill="#18a3b8"/><path d="M25 20q9 12 0 25M34 21q8 11 0 22" stroke="#bff3f5" stroke-width="3" fill="none"/><circle cx="15" cy="30" r="4" fill="${W}"/><circle cx="15" cy="30" r="2" fill="${K}"/>` },
  { name: 'Umbrella', bg: '#fff0a8', art: `<path d="M32 28v25q0 7 7 7t7-6" fill="none" stroke="${K}" stroke-width="4" stroke-linecap="round"/><path d="M5 34a27 27 0 0 1 54 0q-7-6-13.5 0-6.5-6-13.5 0-7-6-13.5 0-6.5-6-13.5 0z" fill="${B}"/><path d="M18.5 34Q20 14 32 7q12 7 13.5 27-6.5-6-13.5 0-7-6-13.5 0z" fill="${R}"/><path d="M32 7V3" stroke="${K}" stroke-width="4" stroke-linecap="round"/>` },
  { name: 'Bell', bg: '#c8232f', art: `<circle cx="32" cy="9" r="5" fill="none" stroke="#ffe08a" stroke-width="3"/><circle cx="32" cy="54" r="5" fill="#ffe08a"/><path d="M32 13c13 0 15 11 16 21q1 9 8 15H8q7-6 8-15c1-10 3-21 16-21z" fill="${Y}"/><path d="M15 39h34" stroke="#c97a00" stroke-width="4"/>` },
  { name: 'Star', bg: '#0d7a5f', art: `<path d="m32 5 8 17 19 2-14 13 4 19-17-9-17 9 4-19L5 24l19-2z" fill="${Y}"/><path d="m32 19 4 8 9 1-7 6 2 9-8-4-8 4 2-9-7-6 9-1z" fill="${W}"/>` },
  { name: 'Leaf', bg: '#ffe1ec', art: `<path d="M54 8Q58 50 26 52 6 48 12 28 20 10 54 8z" fill="${G}"/><path d="M46 17 10 57M35 29l-1-13M26 39l-1-15M31 33l17 2M22 43l17 2" stroke="#c6f2c0" stroke-width="3" stroke-linecap="round" fill="none"/>` },
  { name: 'Lamp', bg: '#5b1247', art: `<path d="M32 5q13 14 6 24-6 6-12 0-7-10 6-24z" fill="${O}"/><path d="M32 15q7 8 3 14-3 3-6 0-4-6 3-14z" fill="#fff3b0"/><path d="M4 34q28 9 56 0-4 22-28 22T4 34z" fill="#d9632b"/><ellipse cx="32" cy="35.5" rx="25" ry="4" fill="#8f3412"/><path d="M15 46h.1M26 50h.1M38 50h.1M49 46h.1" stroke="${Y}" stroke-width="5" stroke-linecap="round"/>` },
  { name: 'Drum', bg: '#a9e8dc', art: `<path d="M10 20v27q22 14 44 0V20z" fill="${R}"/><path d="m10 24 11 29 11-26 11 26 11-29" fill="none" stroke="#fff3b0" stroke-width="3"/><ellipse cx="32" cy="20" rx="22" ry="8" fill="${W}" stroke="${K}" stroke-width="3"/><path d="m24 18 16-13M42 19 58 8" stroke="#8a4b1f" stroke-width="4" stroke-linecap="round"/>` },
  { name: 'Teacup', bg: '#e7d3ff', art: `<path d="M46 29h5q8 0 8 8t-12 9" fill="none" stroke="#0e6f8c" stroke-width="5"/><path d="M9 25h39q0 27-13 27H22Q9 52 9 25z" fill="#18a3b8"/><ellipse cx="28.5" cy="25" rx="19.5" ry="4.5" fill="#8a4b1f"/><path d="M8 57h41" stroke="#0e6f8c" stroke-width="5" stroke-linecap="round"/><path d="M21 17q-4-5 0-11M34 17q-4-5 0-11" stroke="${K}" stroke-width="3" fill="none" stroke-linecap="round"/>` },
  { name: 'Balloon', bg: '#ffb3a7', art: `<path d="M32 46q-7 7 0 16" stroke="${K}" stroke-width="2.5" fill="none"/><ellipse cx="32" cy="25" rx="18" ry="21" fill="${B}"/><path d="m26 51 6-7 6 7z" fill="${B}"/><path d="M21 22q1-8 8-10" stroke="${W}" stroke-width="4" fill="none" stroke-linecap="round"/>` },
  { name: 'Mushroom', bg: '#7ac5f0', art: `<path d="M23 34h18q-1 12 4 22H19q5-10 4-22z" fill="#fff6dc"/><path d="M5 36Q6 9 32 9t27 27q-27 7-54 0z" fill="${R}"/><circle cx="21" cy="24" r="5" fill="${W}"/><circle cx="38" cy="18" r="4" fill="${W}"/><circle cx="47" cy="30" r="4" fill="${W}"/>` },
  { name: 'Boat', bg: '#ffd257', art: `<path d="M32 5v37" stroke="${K}" stroke-width="4"/><path d="M35 8q20 14 20 29H35z" fill="${W}"/><path d="M29 14v23H11q5-16 18-23z" fill="${P}"/><path d="M6 42h52q-5 14-14 14H20Q11 56 6 42z" fill="${B}"/><path d="M13 49h38" stroke="${W}" stroke-width="3"/>` },
  { name: 'Rocket', bg: '#2b2f77', art: `<path d="M22 40 10 52l1-14 11-9zM42 40l12 12-1-14-11-9z" fill="${R}"/><path d="M32 4q14 14 11 38H21Q18 18 32 4z" fill="${W}"/><path d="M32 4q7 7 9.5 16h-19Q25 11 32 4z" fill="${R}"/><circle cx="32" cy="28" r="5" fill="${B}"/><path d="M25 45h14q0 9-7 15-7-6-7-15z" fill="${Y}"/>` },
  { name: 'Planet', bg: '#12103a', art: `<circle cx="32" cy="32" r="17" fill="${O}"/><path d="M17 25q15 7 30 0M16 37q16 7 32 0" stroke="#ffd08a" stroke-width="4" fill="none"/><path d="M17 38Q-1 48 6 51q14 3 34-12t17-23q-3-5-14 2" fill="none" stroke="#9fe3ff" stroke-width="4" stroke-linecap="round"/><path d="M10 10h.1M52 50h.1M44 7h.1" stroke="${W}" stroke-width="4" stroke-linecap="round"/>` },
  { name: 'Cactus', bg: '#ffcf8f', art: `<path d="M32 12v36M32 36H18V24M32 30h14V18" fill="none" stroke="#17824a" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/><path d="M20 46h24l-4 14H24z" fill="#c4512d"/><circle cx="32" cy="7" r="4.5" fill="${P}"/>` },
  { name: 'Snowflake', bg: '#1767b3', art: `<g stroke="${W}" stroke-width="4.5" stroke-linecap="round" fill="none"><path d="M32 6v52M25 11l7 7 7-7M25 53l7-7 7 7"/><path d="M32 6v52M25 11l7 7 7-7M25 53l7-7 7 7" transform="rotate(60 32 32)"/><path d="M32 6v52M25 11l7 7 7-7M25 53l7-7 7 7" transform="rotate(120 32 32)"/></g>` },
  { name: 'Butterfly', bg: '#e9f7c9', art: `<path d="M31 30Q14 2 5 14t10 22q8 1 16-6zM33 30Q50 2 59 14T49 36q-8 1-16-6z" fill="#8a3fd1"/><path d="M31 32Q10 36 14 50t17-14zM33 32q21 4 17 18T33 36z" fill="${P}"/><circle cx="15" cy="20" r="4" fill="${Y}"/><circle cx="49" cy="20" r="4" fill="${Y}"/><path d="M32 22v28M32 22l-7-11M32 22l7-11" stroke="${K}" stroke-width="4" stroke-linecap="round"/>` },
  { name: 'Crown', bg: '#7c1f5c', art: `<path d="M8 50 5 18l15 14L32 9l12 23 15-14-3 32z" fill="${Y}"/><path d="M8 50h48v7H8z" fill="#d98a00"/><circle cx="32" cy="40" r="5" fill="${R}"/><circle cx="18" cy="42" r="3.5" fill="#19a7c4"/><circle cx="46" cy="42" r="3.5" fill="#19a7c4"/>` },
  { name: 'Anchor', bg: '#ffe7d6', art: `<circle cx="32" cy="11" r="6" fill="none" stroke="#123f73" stroke-width="5"/><path d="M32 17v40M20 26h24M8 38q3 19 24 19t24-19" fill="none" stroke="#123f73" stroke-width="6" stroke-linecap="round"/>` },
  { name: 'Ice cream', bg: '#b8efe0', art: `<path d="M19 34h26L32 61z" fill="#dc8f3c"/><path d="m24 34 14 14M40 34 26 48" stroke="#a35f1c" stroke-width="2.5"/><circle cx="23" cy="27" r="10" fill="${P}"/><circle cx="41" cy="27" r="10" fill="#fff6dc"/><circle cx="32" cy="17" r="11" fill="#8a4b1f"/><circle cx="32" cy="5" r="4" fill="${R}"/>` },
  { name: 'Candy', bg: '#ffef9e', art: `<path d="M17 32 4 20v24zM47 32l13-12v24z" fill="#19a7c4"/><circle cx="32" cy="32" r="17" fill="${R}"/><path d="M32 15q12 8 0 17t0 17M19 21q14 3 13 11t13 11" fill="none" stroke="${W}" stroke-width="5"/>` },
  { name: 'Storm cloud', bg: '#c9ccda', art: `<path d="M16 38a11 11 0 0 1 1-22 15 15 0 0 1 28-1 12 12 0 0 1 3 23z" fill="#4b5172"/><path d="M35 30 22 47h9l-4 14 16-19h-9l6-12z" fill="${Y}" stroke="${K}" stroke-width="1.5"/>` },
  { name: 'Volcano', bg: '#fbb9c4', art: `<path d="M22 24h20l18 34H4z" fill="#6b3a4e"/><path d="M22 24h20l5 10-5 6-5-5-5 12-5-10-5 4-5-7z" fill="${O}"/><path d="M32 20V8M24 19l-5-8M40 19l5-8" stroke="${R}" stroke-width="5" stroke-linecap="round"/>` },
  { name: 'Rainbow', bg: '#dff1ff', art: `<g fill="none" stroke-width="6.5"><path d="M7 48a25 25 0 0 1 50 0" stroke="${R}"/><path d="M13 48a19 19 0 0 1 38 0" stroke="${Y}"/><path d="M19 48a13 13 0 0 1 26 0" stroke="${G}"/><path d="M25 48a7 7 0 0 1 14 0" stroke="${B}"/></g><path d="M4 53h20M40 53h20" stroke="#8fa5c7" stroke-width="9" stroke-linecap="round"/>` },
  { name: 'Cat', bg: '#0f6d78', art: `<path d="M10 7l13 10h18L54 7v28q0 21-22 21T10 35z" fill="${O}"/><path d="M27 17v9M37 17v9" stroke="#a84a00" stroke-width="4" stroke-linecap="round"/><path d="M22 32v3M42 32v3" stroke="${K}" stroke-width="6" stroke-linecap="round"/><path d="M28 41h8l-4 4zM32 45q-4 5-8 1M32 45q4 5 8 1" fill="${K}" stroke="${K}" stroke-width="2" stroke-linecap="round" fill-opacity="1"/><path d="M4 39l12 2M4 48l12-2M60 39l-12 2M60 48l-12-2" stroke="${W}" stroke-width="2"/>` },
  { name: 'Rickshaw', bg: '#cfeab5', art: `<path d="M9 28Q12 10 26 10h18l8 18z" fill="${K}"/><path d="M8 28h45l5 10v10H8z" fill="${Y}"/><path d="M8 38h50v10H8z" fill="${G}"/><path d="M34 15h9l5 13H34z" fill="#bfe6ff"/><g fill="${K}" stroke="${W}" stroke-width="3"><circle cx="19" cy="50" r="7"/><circle cx="48" cy="50" r="7"/></g>` },
  { name: 'Watermelon', bg: '#ffe3e0', art: `<path d="M4 22h56q0 32-28 32T4 22z" fill="#17824a"/><path d="M9 22h46q-1 26-23 26T9 22z" fill="#e8f7cf"/><path d="M13 22h38q-1 22-19 22T13 22z" fill="${R}"/><path d="M23 28v3M32 28v3M41 28v3M27 36v3M37 36v3" stroke="${K}" stroke-width="4" stroke-linecap="round"/>` },
  { name: 'Tree', bg: '#ffc94d', art: `<path d="M27 36h10l3 24H24z" fill="#7a4421"/><circle cx="20" cy="28" r="14" fill="#17824a"/><circle cx="44" cy="28" r="14" fill="#17824a"/><circle cx="32" cy="18" r="15" fill="${G}"/><path d="M22 28h.1M34 20h.1M44 31h.1M32 34h.1" stroke="${R}" stroke-width="6" stroke-linecap="round"/>` },
];

// ---- Special cards ----
export const HOURGLASS = 90, KEY = 91, BOMB = 99;
const SPECIAL: Record<number, CardSymbol> = {
  [HOURGLASS]: { name: 'Hourglass', bg: '#d2fff0', art: `<path d="M18 10h28q0 14-11 22 11 8 11 22H18q0-14 11-22-11-8-11-22z" fill="${W}" stroke="#0e6f8c" stroke-width="3"/><path d="M23 18h18q-3 7-9 12-6-5-9-12zM22 52q3-9 10-12 7 3 10 12z" fill="${O}"/><path d="M13 8h38M13 56h38" stroke="#0e6f8c" stroke-width="7" stroke-linecap="round"/>` },
  [KEY]: { name: 'Key', bg: '#4a2a86', art: `<circle cx="20" cy="32" r="11" fill="none" stroke="${Y}" stroke-width="7"/><path d="M31 32h28M47 32v11M56 32v9" stroke="${Y}" stroke-width="7" stroke-linecap="round"/>` },
  [BOMB]: { name: 'Bomb', bg: '#ff5a4d', art: `<circle cx="29" cy="39" r="20" fill="${K}"/><path d="m39 14 9 9-5 6-10-10z" fill="${K}"/><path d="M45 17q6-9 13-3" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round"/><path d="m58 5 1.5 6 4 2-4 3-1.5 6-2-6-5-3 5-2z" fill="${Y}"/><path d="M17 36q2-8 9-9" fill="none" stroke="${W}" stroke-width="4" stroke-linecap="round"/>` },
};

// ---- Lookalikes: eight versions of one picture on the same background ----
export const FAMILY_SIZE = 8;
type Family = { bg: string; draw: (v: number) => { name: string; art: string } };
const turn = (deg: number, art: string) => `<g transform="rotate(${deg} 32 32)">${art}</g>`;
const NUMBER = ['One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

const FAMILIES: Family[] = [
  { // Flowers: 4, 5, 6 or 8 petals, with a round or a square middle
    bg: '#ffe0ee', draw: (v) => {
      const petals = [4, 5, 6, 8][v % 4], square = v >= 4;
      const petal = `<ellipse cx="32" cy="15" rx="${petals > 6 ? 6 : 8}" ry="12" fill="#d6246e"/>`;
      const middle = square ? `<rect x="23" y="23" width="18" height="18" rx="2" fill="${K}"/>` : `<circle cx="32" cy="32" r="10" fill="${Y}"/>`;
      return { name: `Flower with ${petals} petals and a ${square ? 'square' : 'round'} middle`, art: Array.from({ length: petals }, (_, i) => turn((360 / petals) * i, petal)).join('') + middle };
    },
  },
  { // Moons: the phases
    bg: '#262057', draw: (v) => {
      const names = ['New moon', 'Thin moon, lit right', 'Half moon, lit right', 'Nearly full moon, lit right', 'Full moon', 'Nearly full moon, lit left', 'Half moon, lit left', 'Thin moon, lit left'];
      const disc = `<circle cx="32" cy="32" r="23" fill="#4a4390" stroke="#a9a3e6" stroke-width="2"/>`;
      if (v === 0) return { name: names[0], art: disc };
      if (v === 4) return { name: names[4], art: `<circle cx="32" cy="32" r="24" fill="#ffe9a3"/>` };
      const k = v < 4 ? v : 8 - v; // 1 thin, 2 half, 3 nearly full
      const lit = `<path d="M32 9a23 23 0 0 1 0 46A${k === 2 ? 9999 : 13} 23 0 0 ${k === 1 ? 0 : 1} 32 9z" fill="#ffe9a3"/>`;
      return { name: names[v], art: disc + (v < 4 ? lit : turn(180, lit)) };
    },
  },
  { // Beads: one to eight dots
    bg: '#c8f0ea', draw: (v) => {
      const spots: [number, number][][] = [
        [[32, 32]], [[20, 20], [44, 44]], [[18, 18], [32, 32], [46, 46]], [[19, 19], [45, 19], [19, 45], [45, 45]],
        [[19, 19], [45, 19], [32, 32], [19, 45], [45, 45]], [[20, 17], [44, 17], [20, 32], [44, 32], [20, 47], [44, 47]],
        [[20, 17], [44, 17], [20, 32], [32, 32], [44, 32], [20, 47], [44, 47]], [[20, 16], [44, 16], [20, 27], [44, 27], [20, 38], [44, 38], [20, 49], [44, 49]],
      ];
      return { name: `${NUMBER[v]} dot${v ? 's' : ''}`, art: `<rect x="6" y="6" width="52" height="52" rx="10" fill="${W}" stroke="#0e6f8c" stroke-width="4"/>` + spots[v].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5.2" fill="#0b4f64"/>`).join('') };
    },
  },
  { // Arrows: eight directions
    bg: '#ffd9a0', draw: (v) => ({
      name: `Arrow pointing ${['up', 'up and right', 'right', 'down and right', 'down', 'down and left', 'left', 'up and left'][v]}`,
      art: `<circle cx="32" cy="32" r="27" fill="#a3261b"/>` + turn(v * 45, `<path d="M32 10 47 29H37v24H27V29H17z" fill="${W}"/>`),
    }),
  },
  { // Faces: two kinds of eyes, four kinds of mouth
    bg: '#cfe3ff', draw: (v) => {
      const mouth = [`<path d="M21 40q11 12 22 0" fill="none"/>`, `<path d="M21 46q11-12 22 0" fill="none"/>`, `<path d="M22 43h20" fill="none"/>`, `<ellipse cx="32" cy="43" rx="5" ry="6" fill="${K}"/>`][v % 4];
      const eyes = v < 4 ? '<path d="M22 24v4M42 24v4" stroke-width="6"/>' : '<path d="M17 27q5-7 10 0M37 27q5-7 10 0" fill="none"/>';
      return { name: `${['Smiling', 'Sad', 'Serious', 'Surprised'][v % 4]} face with ${v < 4 ? 'open' : 'closed'} eyes`, art: `<circle cx="32" cy="32" r="26" fill="${Y}"/><g stroke="${K}" stroke-width="4" stroke-linecap="round">${eyes}${mouth}</g>` };
    },
  },
];
export const FAMILY_COUNT = FAMILIES.length;
export const familySymbol = (family: number, variant: number): number => 100 + family * 10 + variant;

export function symbolOf(id: number): CardSymbol {
  const found = SYMBOLS[id] ?? SPECIAL[id];
  if (found) return found;
  const family = FAMILIES[Math.floor((id - 100) / 10)];
  return { bg: family.bg, ...family.draw(id % 10) };
}

export const symbolSvg = (id: number): string => `<svg viewBox="0 0 64 64" aria-hidden="true">${symbolOf(id).art}</svg>`;
