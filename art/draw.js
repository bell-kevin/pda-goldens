// Draws the site's illustrations. They are drawings, not pictures of any real dog.
// `node art/draw.js` writes assets/scene.svg, assets/dogs.svg and assets/icon.svg.
import { writeFileSync } from 'node:fs';

const rnd = (seed) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};
const n = (v) => +v.toFixed(1);

// A smooth closed curve through the points, sampled evenly.
function curve(points, step = 4) {
  const out = [], len = points.length;
  for (let i = 0; i < len; i += 1) {
    const [a, b, c, d] = [-1, 0, 1, 2].map((k) => points[(i + k + len) % len]);
    const parts = Math.max(2, Math.round(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < parts; j += 1) {
      const t = j / parts, t2 = t * t, t3 = t2 * t;
      out.push([0, 1].map((k) => 0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t3)));
    }
  }
  return out;
}
const smooth = (points) => `M${curve(points, 7).map((p) => p.map(n).join(' ')).join('L')}Z`;

// The same outline with soft tufts of fur that fall downwards.
function fur(points, size, seed, from = -Infinity) {
  const line = curve(points, 3), r = rnd(seed);
  let d = `M${line[0].map(n).join(' ')}`, i = 0;
  while (i < line.length) {
    const p = line[i], stride = Math.max(2, Math.round((size * (0.7 + r() * 0.8)) / 3));
    const q = line[Math.min(i + stride, line.length) % line.length];
    if (p[1] < from) d += `L${q.map(n).join(' ')}`;
    else {
      const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1, out = size * (0.25 + r() * 0.3);
      const tip = [q[0] + (dy / l) * out + dx * 0.15, q[1] - (dx / l) * out + size * 0.35];
      d += `Q${n((p[0] + q[0]) / 2 + (dy / l) * out)} ${n((p[1] + q[1]) / 2 - (dx / l) * out)} ${tip.map(n).join(' ')}L${q.map(n).join(' ')}`;
    }
    i += stride;
  }
  return `${d}Z`;
}
const mirror = (points, x = 200) => points.map(([a, b]) => [2 * x - a, b]).reverse();
const both = (right, x = 200) => [...right, ...mirror(right, x)];

// Locks of fur: thin tapered slivers that follow the way the coat falls.
function locks(list, colour, opacity) {
  return `<path fill="${colour}" opacity="${opacity}" d="${list.map(([x, y, dx, dy, w]) => `M${n(x)} ${n(y)}q${n(dx * 0.2 + w)} ${n(dy * 0.5)} ${n(dx)} ${n(dy)}q${n(-dx * 0.8 - w)} ${n(-dy * 0.4)} ${n(-dx)} ${n(-dy)}`).join('')}"/>`;
}
// Locks spread over the back, leaning away from the spine.
function coat(seed, count, top, bottom, spread, x = 200) {
  const r = rnd(seed), out = [];
  for (let i = 0; i < count; i += 1) {
    const t = r(), y = top + (bottom - top) * t, side = r() * 2 - 1;
    out.push([x + side * spread(t), y, side * (8 + 14 * t), 26 + r() * 26, 3 + r() * 3]);
  }
  return out;
}

const C = { light: '#f8d695', coat: '#dc9a40', deep: '#a8662a' };

function dog({ id, body, head, earR, ruff, tail, headTurn = 0, headAt, seed, back }) {
  const [hx, hy] = headAt;
  return `<g id="${id}">
<path d="${fur(tail, 15, seed + 5)}" fill="url(#tail)"/>
<path d="${fur(body, 14, seed, 180)}" fill="url(#coat)"/>
${back}
<path d="${fur(ruff, 15, seed + 9, hy + 20)}" fill="url(#ruff)"/>
${locks(coat(seed + 40, 16, hy + 74, hy + 128, (t) => 62 - 10 * t), C.deep, 0.2)}
<g transform="rotate(${headTurn} ${hx} ${hy + 60})">
<path d="${smooth(head)}" fill="url(#head)"/>
<path d="${smooth(earR)}" fill="url(#earR)"/><path d="${smooth(mirror(earR, hx))}" fill="url(#earL)"/>
</g></g>`;
}

function dogs() {
  // Seen from behind, looking out at the mountains.
  const grown = dog({
    id: 'grown', seed: 11, headAt: [200, 92],
    head: both([[200, 22], [240, 29], [270, 56], [280, 96], [268, 136], [236, 166], [204, 172]]),
    earR: [[262, 62], [283, 70], [300, 98], [304, 134], [293, 160], [276, 158], [266, 132], [260, 96]],
    ruff: both([[200, 112], [250, 128], [288, 168], [306, 222], [280, 262], [236, 286], [204, 294]]),
    body: both([[200, 130], [270, 158], [308, 220], [320, 296], [336, 366], [350, 432], [336, 488], [274, 504], [204, 502]]),
    tail: [[250, 466], [310, 456], [372, 460], [430, 444], [470, 410], [494, 420], [488, 464], [446, 500], [370, 516], [280, 510]],
    back: [
      `<path d="${fur([[318, 352], [346, 420], [340, 480], [300, 504], [254, 498], [236, 452], [258, 392]], 12, 71)}" fill="url(#thigh)"/>`,
      `<path d="${fur([[82, 352], [142, 392], [164, 452], [146, 498], [100, 504], [60, 480], [54, 420]], 12, 77)}" fill="url(#thighL)"/>`,
      locks(coat(3, 34, 262, 452, (t) => 72 + 34 * t), C.deep, 0.22),
      locks(coat(9, 22, 262, 440, (t) => 80 + 34 * t), C.light, 0.3),
    ].join(''),
  });
  const puppy = dog({
    id: 'puppy', seed: 23, headAt: [200, 96], headTurn: 14,
    head: both([[200, 14], [250, 22], [286, 58], [292, 106], [270, 152], [232, 174], [204, 178]]),
    earR: [[270, 56], [294, 66], [314, 98], [318, 138], [302, 164], [282, 158], [270, 128], [266, 90]],
    ruff: both([[200, 128], [246, 142], [274, 182], [280, 222], [244, 250], [204, 258]]),
    body: both([[200, 140], [256, 170], [286, 230], [312, 296], [322, 352], [304, 398], [250, 412], [204, 410]]),
    tail: [[126, 384], [80, 380], [38, 366], [4, 336], [-14, 346], [-4, 386], [40, 412], [116, 418]],
    back: [
      `<path d="${fur([[106, 296], [154, 330], [160, 380], [138, 410], [98, 402], [78, 356]], 11, 31)}" fill="url(#thighL)"/>`,
      `<path d="${fur([[294, 296], [322, 356], [302, 402], [262, 410], [240, 380], [246, 330]], 11, 37)}" fill="url(#thigh)"/>`,
      locks(coat(13, 20, 236, 366, (t) => 58 + 22 * t), C.deep, 0.2),
    ].join(''),
  });
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-190 10 700 520"><defs>
<linearGradient id="coat" x1="0" x2="1"><stop stop-color="${C.light}"/><stop offset=".18" stop-color="#e9b05a"/><stop offset=".6" stop-color="${C.coat}"/><stop offset="1" stop-color="#b8752d"/></linearGradient>
<linearGradient id="ruff" x1="0" x2="1" y2=".5"><stop stop-color="#fde6b8"/><stop offset=".35" stop-color="#efbb68"/><stop offset="1" stop-color="#c98835"/></linearGradient>
<linearGradient id="head" x1="0" x2="1"><stop stop-color="#fbdfa6"/><stop offset=".3" stop-color="#e9b05a"/><stop offset="1" stop-color="#cc8b38"/></linearGradient>
<linearGradient id="earR" x1="0" x2="0" y2="1"><stop stop-color="#c58133"/><stop offset="1" stop-color="#a2622a"/></linearGradient>
<linearGradient id="earL" x1="0" x2="1" y2=".4"><stop stop-color="#e3a650"/><stop offset="1" stop-color="#b8752f"/></linearGradient>
<linearGradient id="thigh" x1="0" x2="1" y2=".3"><stop stop-color="#cd8c39"/><stop offset="1" stop-color="#bb782e"/></linearGradient>
<linearGradient id="thighL" x1="0" x2="1" y2=".2"><stop stop-color="#fadb9f"/><stop offset="1" stop-color="#e0a24a"/></linearGradient>
<linearGradient id="tail" x1="0" x2="0" y2="1"><stop stop-color="#f3c67a"/><stop offset="1" stop-color="#bd7a2e"/></linearGradient>
</defs>
<g transform="translate(-168 214) scale(.76)">${puppy}</g>
${grown}
</svg>`;
}

// Mountains at first light: each range is a line of peaks with a shaded side.
function range({ seed, base, height, peaks, w = 1600, rough = 1 }) {
  const r = rnd(seed), pts = [];
  for (let x = -20; x <= w + 20; x += 10) {
    let y = 0;
    for (const [px, ph, pw] of peaks) y = Math.max(y, ph * Math.max(0, 1 - Math.abs(x - px) / pw) ** 0.92);
    pts.push([x, base - y * height - (Math.sin(x / 37 + seed) * 5 + Math.sin(x / 13 + seed * 2) * 3 + (r() - 0.5) * 9) * rough]);
  }
  return pts;
}
const land = (pts, h = 900) => `M${pts.map((p) => p.map(n).join(' ')).join('L')}V${h}H-20Z`;

function facets(pts, peaks, seed, depth) {
  const r = rnd(seed);
  return peaks.filter((p) => p[1] > 0.3).map(([px, ph, pw]) => {
    const top = pts.filter((p) => Math.abs(p[0] - px) < 40).reduce((a, b) => (b[1] < a[1] ? b : a));
    const slope = pts.filter((p) => p[0] >= top[0] && p[0] <= px + pw);
    const low = slope.findIndex((p, i) => slope.slice(i + 1, i + 5).length === 4 && slope.slice(i + 1, i + 5).every((q) => q[1] < p[1]) && i > 8);
    const right = low < 0 ? slope : slope.slice(0, low + 1);
    const zig = [];
    for (let i = 1; i <= 7; i += 1) zig.push([top[0] + (i % 2 ? -1 : 1) * (6 + r() * 20) * (0.5 + i / 5) + i * pw * 0.035, top[1] + (i / 7) * depth * ph]);
    return `M${[...right].reverse().map((p) => p.map(n).join(' ')).join('L')}L${zig.map((p) => p.map(n).join(' ')).join('L')}Z`;
  }).join('');
}

function scene() {
  const far = [[130, 0.55, 330], [430, 0.7, 300], [760, 0.62, 330], [1130, 1, 420], [1470, 0.72, 330]];
  const mid = [[40, 0.8, 330], [380, 0.42, 300], [900, 0.5, 330], [1300, 0.68, 330], [1620, 0.95, 300]];
  const near = [[-40, 0.9, 420], [600, 0.35, 420], [1000, 0.45, 420], [1640, 1, 460]];
  const a = range({ seed: 7, base: 640, height: 310, peaks: far });
  const b = range({ seed: 19, base: 700, height: 210, peaks: mid });
  const c = range({ seed: 31, base: 770, height: 150, peaks: near, rough: 0.8 });
  const r = rnd(5);
  let hill = 'M-20 812', x = -20;
  while (x < 1620) {
    const w = 5 + r() * 8, top = 800 + 22 * Math.sin(x / 260 + 1) - r() * 20, foot = 818 + 22 * Math.sin((x + w) / 260 + 1);
    hill += `L${n(x + w * (0.2 + r() * 0.7))} ${n(top)}L${n(x + w)} ${n(foot)}`;
    x += w;
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1600" height="900" viewBox="0 0 1600 900" preserveAspectRatio="none"><defs>
<linearGradient id="sky" x2="0" y2="1"><stop stop-color="#d5e6e6"/><stop offset=".3" stop-color="#eaf0e4"/><stop offset=".52" stop-color="#fbe9bf"/><stop offset=".72" stop-color="#f6cd7c"/></linearGradient>
<radialGradient id="sun" cx="560" cy="560" r="520" gradientUnits="userSpaceOnUse"><stop stop-color="#fffaf0"/><stop offset=".12" stop-color="#fff0c9" stop-opacity=".9"/><stop offset="1" stop-color="#fbe0a4" stop-opacity="0"/></radialGradient>
<linearGradient id="far" x2="0" y2="1"><stop stop-color="#a9b9a6"/><stop offset="1" stop-color="#e6cf98"/></linearGradient>
<linearGradient id="mid" x2="0" y2="1"><stop stop-color="#6d9080"/><stop offset="1" stop-color="#a5b083"/></linearGradient>
<linearGradient id="near" x2="0" y2="1"><stop stop-color="#33604f"/><stop offset="1" stop-color="#4f7a5c"/></linearGradient>
</defs>
<path fill="url(#sky)" d="M0 0h1600v900H0z"/><path fill="url(#sun)" d="M0 0h1600v900H0z"/>
<path fill="url(#far)" d="${land(a)}"/><path fill="#7d9688" opacity=".5" d="${facets(a, far, 3, 260)}"/>
<path fill="url(#mid)" d="${land(b)}"/><path fill="#46705f" opacity=".45" d="${facets(b, mid, 8, 170)}"/>
<path fill="url(#near)" d="${land(c)}"/>
<path fill="#16362e" d="${hill}V900H-20Z"/>
</svg>`;
}

writeFileSync(new URL('../assets/scene.svg', import.meta.url), scene());
writeFileSync(new URL('../assets/dogs.svg', import.meta.url), dogs());

// The little round mark in the header and on the browser tab: a drawn golden face.
function icon() {
  const ear = [[262, 92], [300, 92], [336, 128], [346, 186], [330, 238], [300, 248], [280, 214], [270, 160]];
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><defs><clipPath id="c"><circle cx="200" cy="200" r="200"/></clipPath></defs>
<g clip-path="url(#c)"><path fill="#16362e" d="M0 0h400v400H0z"/>
<path fill="#dc9a40" d="${fur(both([[200, 250], [268, 262], [312, 316], [332, 400], [204, 420]]), 20, 4)}"/>
<path fill="#f3bd52" d="${smooth(both([[200, 62], [252, 70], [290, 108], [298, 170], [282, 232], [250, 282], [206, 304]]))}"/>
<path fill="#fbe3ae" d="${smooth(both([[200, 112], [214, 150], [226, 186], [256, 214], [260, 258], [236, 292], [205, 304]]))}"/>
<path fill="#b8752d" d="${smooth(ear)}"/><path fill="#b8752d" d="${smooth(mirror(ear))}"/>
<g fill="#2b1b10"><ellipse cx="156" cy="172" rx="15" ry="17"/><ellipse cx="244" cy="172" rx="15" ry="17"/>
<path d="${smooth(both([[200, 208], [222, 210], [232, 222], [220, 240], [203, 248]]))}"/>
<path fill="none" stroke="#2b1b10" stroke-width="7" stroke-linecap="round" d="M200 246v18M166 262q14 18 34 2q20 16 34 -2"/></g>
<g fill="#fff"><circle cx="161" cy="166" r="5"/><circle cx="249" cy="166" r="5"/></g>
</g></svg>`;
}
writeFileSync(new URL('../assets/icon.svg', import.meta.url), icon());
