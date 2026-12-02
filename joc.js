/* «Queden 3 minuts» (U.P) — joc de ritme a l'estil Rhythm Heaven
   Un submarinista es queda sense aire i puja. Quatre minijocs (Aletes, Dir que NO, Els estels,
   Els cinc sentits) i un remix final; la llum creix fins que la pantalla es torna blanca.
   © EMS – www.europemultimediaservice.com */
'use strict';
(function () {
const N = window.NIVELL, C = window.NUCLI, P = C.P;

/* ---------------- configuració ---------------- */
const LINKS = { spotify: 'https://open.spotify.com/track/6e50erE1ftf085aYJT6CBk', youtube: 'https://youtu.be/PwVjsD_viT4' };
C.init({ mp3: 'queden-3-minuts.mp3', bytes: 9497790, refFirst: N.refFirst, key: 'queden3' });
const WIN = { perf: 0.06, be: 0.125, hold: 0.16 };          // finestres de temps (s)
const T_WHITE0 = 271.5, T_WHITE1 = 289.5;                   // la llum creix fins a la pantalla blanca
const OUT = '#0b1630', YEL = '#ffd23f', ORG = '#ff7a3d', FOAM = '#eaf6ff', SKIN = '#f6c9a0', SUIT = '#163a66', SUIT2 = '#2fb7d6', RED = '#ff4d5e';
const FONT = "'Fredoka', system-ui, sans-serif";
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- mapa de cops (el tempo no és del tot constant) ---------------- */
const BT = N.beats, NB = BT.length;
function beatT(k) {
  if (k <= 0) return BT[0] + k * (BT[1] - BT[0]);
  const i = Math.floor(k); if (i >= NB - 1) return BT[NB - 1] + (k - NB + 1) * (BT[NB - 1] - BT[NB - 2]);
  return BT[i] + (k - i) * (BT[i + 1] - BT[i]);
}
function beatAt(t) {
  if (t <= BT[0]) return (t - BT[0]) / (BT[1] - BT[0]);
  if (t >= BT[NB - 1]) return NB - 1 + (t - BT[NB - 1]) / (BT[NB - 1] - BT[NB - 2]);
  let lo = 0, hi = NB - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BT[m] <= t) lo = m; else hi = m; }
  return lo + (t - BT[lo]) / (BT[lo + 1] - BT[lo]);
}

/* ---------------- partitura ---------------- */
const CUES = N.senyals.map((c, i) => Object.assign({}, c, { i, ct: c.c.map(beatT), rt: c.r.map(r => beatT(r[0])) }));
const RESP = [];
for (const c of CUES) c.r.forEach((r, j) => RESP.push({ c, j, k: r[0], t: beatT(r[0]), hold: r.length > 1, kEnd: r[1], tEnd: r.length > 1 ? beatT(r[1]) : 0, res: null }));
RESP.sort((a, b) => a.t - b.t);
for (const c of CUES) { c.resp = RESP.filter(r => r.c === c); c.w0 = beatT(c.k - 2); c.w1 = Math.max(...c.resp.map(r => r.hold ? r.tEnd : r.t)) + beatT(1) - beatT(0); }
const SFX_Q = [];
for (const c of CUES) c.ct.forEach((t, n) => SFX_Q.push({ t, c, n, done: false }));
SFX_Q.sort((a, b) => a.t - b.t);
const SCENES = N.escenes.map(([k, g, title]) => ({ k, t: beatT(k), g, title }));
const GAMES = { a: 'Aletes', n: 'Dir que NO', e: 'Els estels', s: 'Els cinc sentits' };
let lineT = N.linies.slice(), LYR = [];

/* ---------------- estat ---------------- */
const G = {
  state: 'load', auto: false, showLyr: C.store.get('queden3.lyr', true), t: 0, holdUntil: -9, pausedT: 0,
  pressed: false, sfxI: 0, respI: 0, parts: [], pops: [], bubbles: [], rng: mulberry(3), kick: -9, kickBig: false, miss: -9, whiff: -9,
  hit: -9, lastHit: null, speech: null, holding: null, lights: [], flash: -9, sceneShown: null
};
function resetGame(from) {
  for (const r of RESP) { r.res = r.t < from - 0.05 ? 'skip' : null; r.holding = false; r.t0 = null; }
  for (const q of SFX_Q) q.done = q.t < from;
  Object.assign(G, { t: from, holdUntil: -9, pressed: false, sfxI: 0, respI: 0, parts: [], pops: [], bubbles: [], rng: mulberry(3), kick: -9, miss: -9, whiff: -9, hit: -9,
    lastHit: null, speech: null, holding: null, flash: -9, ended: false });
}

/* ---------------- sons de les senyals (programats amb el rellotge d'àudio) ---------------- */
function cueSound(c, n, at) {
  const T = (o) => C.tone(Object.assign({ t: at }, o)), Nz = (o) => C.noise(Object.assign({ t: at }, o));
  const last = n === c.c.length - 1;
  switch (c.g) {
    case 'a':
      if (c.t === 'x') T({ f: 2600, dur: 0.16, type: 'sine', vol: 0.11, vib: 28 });
      else T({ f: c.t === 'g' && last ? 2349 : 1760, dur: 0.07, type: 'square', vol: 0.06 });
      break;
    case 'n': {
      const v = c.v;
      if (v === 'diners') { T({ f: 2637, dur: 0.09, type: 'triangle', vol: 0.12 }); T({ t: at + 0.04, f: 3520, dur: 0.12, type: 'triangle', vol: 0.09 }); }
      else if (v === 'calent') T({ f: 110, f2: 80, dur: 0.16, type: 'sawtooth', vol: 0.09, q: 2, qf: 500 });
      else if (v === 'por') T({ f: 520, f2: 330, dur: 0.34, type: 'sine', vol: 0.1, vib: 6 });
      else if (v === 'temps') Nz({ f: 2400, dur: 0.06, q: 3, vol: 0.12 });
      else if (v === 'dema') T({ f: 330, f2: 220, dur: 0.3, type: 'triangle', vol: 0.1 });
      else if (v === 'sisi') T({ f: 620, f2: 940, dur: 0.11, type: 'sine', vol: 0.12 });
      else if (v === 'estimo') { T({ f: 1318.5, dur: 0.35, type: 'sine', vol: 0.1 }); T({ f: 1975.5, dur: 0.35, type: 'sine', vol: 0.06 }); }
      else T({ f: 440, f2: 392, dur: 0.18, type: 'triangle', vol: 0.1 });   // núvol
      break;
    }
    case 'e': T({ f: 2093 * (1 + 0.12 * (n % 3)), dur: 0.22, type: 'triangle', vol: 0.09 }); break;
    case 's': {
      const v = c.v;
      if (v === 'gust') T({ f: 500, dur: 0.14, type: 'sine', vol: 0.1, vib: 9 });
      else if (v === 'olor') { T({ f: 700, f2: 1050, dur: 0.18, type: 'sine', vol: 0.09 }); T({ t: at + 0.18, f: 1050, f2: 820, dur: 0.16, type: 'sine', vol: 0.07 }); }
      else if (v === 'so') T({ f: 330, dur: 0.08, type: 'square', vol: 0.05, q: 3, qf: 900 });
      else if (v === 'abracada') T({ f: 392, f2: 523, dur: 0.2, type: 'triangle', vol: 0.09 });
      else if (v === 'foto') Nz({ f: 3200, dur: 0.03, q: 2, vol: 0.12 });
      else if (v === 'peto') T({ f: 600, f2: 900, dur: 0.12, type: 'sine', vol: 0.07 });
      else if (v === 'secrets' || c.t === 'eco') T({ f: 1568 * (1 + 0.12 * (n % 3)), dur: 0.2, type: 'triangle', vol: 0.08 });
      else T({ f: 880, f2: 990, dur: 0.1, type: 'sine', vol: 0.08 });   // bombolla
      break;
    }
  }
}
function hitSound(r, perf) {
  const at = C.now() + 0.005, c = r.c, T = (o) => C.tone(Object.assign({ t: at }, o)), Nz = (o) => C.noise(Object.assign({ t: at }, o));
  switch (c.g) {
    case 'a': Nz({ f: 1800, f2: 400, dur: 0.16, ft: 'lowpass', q: 0.7, vol: 0.14 }); if (c.t === 'g') T({ f: 196, f2: 98, dur: 0.3, type: 'sine', vol: 0.18 }); break;
    case 'n': if (r.hold) { T({ f: 523, dur: 0.5, type: 'triangle', vol: 0.08 }); T({ f: 659, dur: 0.5, type: 'triangle', vol: 0.06 }); }
      else { T({ f: 220, f2: 180, dur: 0.12, type: 'square', vol: 0.06, q: 2, qf: 700 }); Nz({ f: 900, dur: 0.06, q: 1, vol: 0.12 }); } break;
    case 'e': T({ f: 2637, dur: 0.3, type: 'sine', vol: 0.1 }); T({ f: 3951, dur: 0.22, type: 'sine', vol: 0.05 }); break;
    case 's': {
      const v = c.v;
      if (v === 'foto') Nz({ f: 5000, dur: 0.09, q: 0.7, vol: 0.16 });
      else if (v === 'peto') T({ f: 900, f2: 500, dur: 0.14, type: 'sine', vol: 0.1 });
      else if (v === 'so') T({ f: 392, dur: 0.08, type: 'square', vol: 0.05, q: 3, qf: 1000 });
      else if (v === 'olor') Nz({ f: 1200, dur: 0.6, q: 0.8, vol: 0.06, att: 0.1 });
      else if (v === 'gust') { T({ f: 660, dur: 0.07, type: 'triangle', vol: 0.09 }); T({ t: at + 0.09, f: 880, dur: 0.08, type: 'triangle', vol: 0.09 }); }
      else T({ f: 1046, dur: 0.18, type: 'sine', vol: 0.09 });
      break;
    }
  }
  if (perf) T({ f: 3136, dur: 0.08, type: 'sine', vol: 0.04 });
}
function missSound() { C.tone({ t: C.now(), f: 180, f2: 120, dur: 0.18, type: 'triangle', vol: 0.08 }); }

/* ---------------- judici ---------------- */
function press(t) {
  if (G.state !== 'play' || t < G.holdUntil - 0.05) return;
  G.pressed = true;
  let best = null;
  for (let i = Math.max(0, G.respI - 4); i < RESP.length; i++) {
    const r = RESP[i]; if (r.t > t + WIN.be) break;
    if (r.res) continue;
    const d = Math.abs(t - r.t); if (d <= WIN.be && (!best || d < Math.abs(t - best.t))) best = r;
  }
  if (!best) { G.whiff = G.t; G.bubbles.push(newBubble(180, 330, 4)); return; }
  const d = t - best.t, perf = Math.abs(d) <= WIN.perf;
  if (P.dt) popText((d >= 0 ? '+' : '') + Math.round(d * 1000) + ' ms', 180, 120, '#fff', 0.8);
  judge(best, perf ? 'p' : 'b');
  if (best.hold) { best.holding = true; G.holding = best; }
}
function release(t) {
  G.pressed = false;
  const r = G.holding; if (!r) return;
  G.holding = null; r.holding = false;
  if (t < r.tEnd - WIN.hold) { r.res = 'b'; r.short = true; }
}
function judge(r, res) {
  r.res = res; r.tj = G.t;
  G.hit = G.t; G.lastHit = r;
  hitSound(r, res === 'p');
  onHit(r, res);
}
function update(now) {
  const st = Math.max(now, G.holdUntil);
  G.t = st;
  // sons de les senyals: es programen una mica abans
  while (G.sfxI < SFX_Q.length && SFX_Q[G.sfxI].t < now + 0.35) {
    const q = SFX_Q[G.sfxI++]; if (q.done || q.t < now - 0.03) continue;
    q.done = true; const at = C.at(q.t); if (at != null) cueSound(q.c, q.n, at);
  }
  if (now < G.holdUntil) return;
  // mode passeig: toca sol
  if (G.auto) {
    for (const r of RESP) { if (r.res || r.t > st) continue; if (st - r.t < 0.25) { judge(r, 'p'); if (r.hold) { r.holding = true; G.holding = r; } } }
  }
  // respostes perdudes
  while (G.respI < RESP.length && RESP[G.respI].t < st - WIN.be) {
    const r = RESP[G.respI++];
    if (!r.res) { r.res = 'm'; G.miss = st; G.lastMiss = r; missSound(); onMiss(r); }
  }
  // notes llargues
  if (G.holding && st >= G.holding.tEnd) { const r = G.holding; r.holding = false; G.holding = null; onHoldDone(r); if (G.auto) G.pressed = false; }
  if (!G.ended && st >= T_WHITE1 + 0.8) { G.ended = true; showEnd(); }
}

/* ---------------- reaccions ---------------- */
function onHit(r, res) {
  const c = r.c, x = c.g === 'n' ? 255 : 180;
  switch (c.g) {
    case 'a': G.kick = G.t; G.kickBig = c.t === 'g'; for (let i = 0; i < (c.t === 'g' ? 14 : 6); i++) G.bubbles.push(newBubble(180 + (G.rng() - 0.5) * 30, 420, 3 + G.rng() * 6)); break;
    case 'n': G.speech = { s: r.hold ? 'T\'ESTIMO' : 'NO!', t: G.t, hold: r.hold }; if (!r.hold) burst(255, 300, 18, FOAM); break;
    case 'e': burst(...starPos(c, r.j), 10, YEL); break;
    case 's': burst(180, 245, 8, YEL); if (c.v === 'foto') G.flash = G.t; break;
  }
  if (res === 'p') sparkle(x, c.g === 'a' ? 300 : 210);
}
function onMiss(r) { if (r.c.g === 'n') G.speech = { s: '…', t: G.t, miss: true }; }
function onHoldDone(r) { burst(r.c.g === 'n' ? 255 : 180, 260, 16, RED); }

/* ---------------- partícules ---------------- */
function newBubble(x, y, r) { return { x, y, r, vx: (G.rng() - 0.5) * 20, vy: -40 - G.rng() * 50, t0: G.t, life: 2 + G.rng() * 1.5, ph: G.rng() * TAU }; }
function burst(x, y, n, col) { for (let i = 0; i < n; i++) { const a = G.rng() * TAU, v = 60 + G.rng() * 120; G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t0: G.t, life: 0.5 + G.rng() * 0.3, col, r: 2 + G.rng() * 3 }); } }
function sparkle(x, y) { G.parts.push({ x, y, vx: 0, vy: -20, t0: G.t, life: 0.45, col: '#fff', star: true, r: 12 }); }
function popText(s, x, y, col, life) { G.pops.push({ s, x, y, col, t0: G.t, life: life || 0.9 }); }

/* ---------------- dibuix: eines ---------------- */
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, S = 1, OX = 0, OY = 0;
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.min(W / 360, H / 640); OX = (W - 360 * S) / 2; OY = (H - 640 * S) / 2;
}
addEventListener('resize', layout);
function stageT() { g.setTransform(DPR * S, 0, 0, DPR * S, DPR * OX, DPR * OY); }
function screenT() { g.setTransform(DPR, 0, 0, DPR, 0, 0); }
function ol(lw) { g.lineWidth = lw || 3; g.strokeStyle = OUT; g.lineJoin = 'round'; g.lineCap = 'round'; }
function circ(x, y, r, fill, lw) { g.beginPath(); g.arc(x, y, r, 0, TAU); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { ol(lw); g.stroke(); } }
function rr(x, y, w, h, r, fill, lw) { g.beginPath(); g.roundRect ? g.roundRect(x, y, w, h, r) : g.rect(x, y, w, h); if (fill) { g.fillStyle = fill; g.fill(); } if (lw !== 0) { ol(lw); g.stroke(); } }
function limb(x1, y1, x2, y2, w, fill) { g.lineCap = 'round'; g.strokeStyle = OUT; g.lineWidth = w + 6; g.beginPath(); g.moveTo(x1, y1); g.lineTo(x2, y2); g.stroke(); g.strokeStyle = fill; g.lineWidth = w; g.stroke(); }
function txt(s, x, y, size, fill, stroke, align) {
  g.font = `600 ${size}px ${FONT}`; g.textAlign = align || 'center'; g.textBaseline = 'middle';
  if (stroke) { g.lineWidth = Math.max(3, size * 0.18); g.strokeStyle = stroke; g.lineJoin = 'round'; g.strokeText(s, x, y); }
  g.fillStyle = fill; g.fillText(s, x, y);
}
function heart(x, y, s, fill) {
  g.beginPath(); g.moveTo(x, y + s * 0.35);
  g.bezierCurveTo(x - s * 0.9, y - s * 0.2, x - s * 0.45, y - s * 0.85, x, y - s * 0.38);
  g.bezierCurveTo(x + s * 0.45, y - s * 0.85, x + s * 0.9, y - s * 0.2, x, y + s * 0.35);
  g.fillStyle = fill; g.fill(); ol(2); g.stroke();
}
function star5(x, y, r, fill, lw) {
  g.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr2 = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); }
  g.closePath(); g.fillStyle = fill; g.fill(); if (lw !== 0) { ol(lw || 2.5); g.stroke(); }
}
function balloon(x, y, s, size, tail, fill) {
  g.font = `600 ${size}px ${FONT}`; const w = g.measureText(s).width + size * 0.9, h = size * 1.5;
  g.beginPath(); g.roundRect ? g.roundRect(x - w / 2, y - h / 2, w, h, h / 2) : g.rect(x - w / 2, y - h / 2, w, h);
  g.fillStyle = fill || '#fff'; g.fill(); ol(3); g.stroke();
  if (tail) { g.beginPath(); g.moveTo(x + tail[0] - 7, y + h / 2 - 2); g.lineTo(x + tail[0] + tail[1], y + h / 2 + 12); g.lineTo(x + tail[0] + 7, y + h / 2 - 2); g.fillStyle = fill || '#fff'; g.fill(); ol(3); g.stroke(); g.fillRect(x + tail[0] - 6, y + h / 2 - 5, 12, 4); }
  txt(s, x, y + 1, size, OUT);
}

/* ---------------- el submarinista ---------------- */
// pose: kick (-1..1), arms ('down','up','point','hug','wave'), mouth ('reg','no','open','smile','o','sad','kiss'), eyes ('n','happy','wide','closed','up')
function diver(x, y, s, pose) {
  g.save(); g.translate(x, y); g.scale(s, s); if (pose.tilt) g.rotate(pose.tilt);
  const k = pose.kick || 0;
  // ampolla
  rr(-20, -46, 40, 70, 14, YEL);
  limb(-12, -40, 12, -40, 4, '#c9a22e');
  // cames i aletes
  const legs = [[-12, 1], [12, -1]];
  for (const [lx, sg] of legs) {
    const fy = 74 + k * 12 * sg, fx = lx * 1.25;
    limb(lx, 26, fx, fy, 16, SUIT);
    g.save(); g.translate(fx, fy); g.rotate(sg * k * 0.25);
    g.beginPath(); g.moveTo(-10, -4); g.lineTo(10, -4); g.lineTo(15, 30); g.quadraticCurveTo(0, 38, -15, 30); g.closePath(); g.fillStyle = ORG; g.fill(); ol(3); g.stroke();
    g.restore();
  }
  // cos
  rr(-24, -34, 48, 66, 20, SUIT);
  g.fillStyle = SUIT2; g.fillRect(-22, -6, 44, 7); ol(0);
  // braços
  const A = pose.arms || 'down';
  const sh = [[-22, -24], [22, -24]];
  sh.forEach(([sx2, sy2], i) => {
    const sg = i ? 1 : -1; let hx, hy;
    if (A === 'up') { hx = sx2 + sg * 14; hy = -78; }
    else if (A === 'point') { if (i) { hx = 40; hy = -70; } else { hx = sx2 - 8; hy = 18; } }
    else if (A === 'hug') { hx = sg * 8; hy = 0; }
    else if (A === 'wave') { hx = sx2 + sg * 30; hy = -40 + Math.sin(G.t * 10 + i) * 6; }
    else { hx = sx2 + sg * 10; hy = 20; }
    limb(sx2, sy2, hx, hy, 13, SUIT); circ(hx, hy, 7.5, SKIN, 2.5);
  });
  // cap (caputxa) i cara
  circ(0, -62, 28, SUIT);
  circ(0, -58, 21, SKIN, 2.5);
  // màscara
  rr(-21, -76, 42, 24, 11, 'rgba(190,235,255,0.92)', 3.5);
  const E = pose.eyes || 'n', lx = pose.look || 0;
  for (const ex of [-10, 10]) {
    if (E === 'closed' || E === 'happy') { g.beginPath(); g.arc(ex, -63, 5, E === 'happy' ? Math.PI * 1.1 : 0.1, E === 'happy' ? Math.PI * 1.9 : Math.PI - 0.1); ol(3); g.stroke(); }
    else { const r = E === 'wide' ? 8 : 6.5; circ(ex, -64, r, '#fff', 2); circ(ex + lx * 2, -64 + (E === 'up' ? -3 : 0), r * 0.5, OUT, 0); }
  }
  // boca
  const M = pose.mouth || 'reg';
  if (M === 'reg') { rr(-9, -50, 18, 11, 5, '#222', 2.5); limb(9, -45, 22, -36, 4, '#333'); }
  else if (M === 'no' || M === 'open') { g.beginPath(); g.ellipse(0, -44, 9, M === 'no' ? 9 : 7, 0, 0, TAU); g.fillStyle = '#7a1f2b'; g.fill(); ol(2.5); g.stroke(); }
  else if (M === 'o') circ(0, -45, 5, '#7a1f2b', 2.5);
  else if (M === 'kiss') { g.beginPath(); g.ellipse(0, -45, 5, 4, 0, 0, TAU); g.fillStyle = RED; g.fill(); ol(2); g.stroke(); }
  else { g.beginPath(); if (M === 'sad') g.arc(0, -40, 7, 1.15 * Math.PI, 1.85 * Math.PI); else g.arc(0, -49, 8, 0.15 * Math.PI, 0.85 * Math.PI); ol(3); g.stroke(); }
  g.restore();
}

/* ---------------- fons: el mar i la llum ---------------- */
const ENDT = T_WHITE1;
function progress(t) { return clamp(t / ENDT, 0, 1); }
function whiteAmt(t) { return ease((t - T_WHITE0) / (T_WHITE1 - T_WHITE0)); }
function hexLerp(a, b, u) { const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16)); return `rgb(${pa.map((v, i) => Math.round(v + (pb[i] - v) * u)).join(',')})`; }
function drawSea(t) {
  screenT();
  const p = progress(t), w = whiteAmt(t);
  const top = p < 0.5 ? hexLerp('#0c2a55', '#1f6fae', p / 0.5) : hexLerp('#1f6fae', '#8fe0f7', (p - 0.5) / 0.5);
  const bot = p < 0.5 ? hexLerp('#020814', '#06264d', p / 0.5) : hexLerp('#06264d', '#2a7fbf', (p - 0.5) / 0.5);
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot);
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // raigs de llum
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x0 = W * (0.1 + i * 0.17) + Math.sin(t * 0.3 + i) * W * 0.04, sp = W * (0.05 + 0.03 * Math.sin(t * 0.5 + i * 2));
    const a = (0.035 + 0.07 * p + 0.25 * w) * (0.6 + 0.4 * Math.sin(t * 0.7 + i));
    const rg = g.createLinearGradient(0, 0, 0, H); rg.addColorStop(0, `rgba(220,245,255,${a.toFixed(3)})`); rg.addColorStop(1, 'rgba(220,245,255,0)');
    g.fillStyle = rg; g.beginPath(); g.moveTo(x0 - sp * 0.3, 0); g.lineTo(x0 + sp * 0.3, 0); g.lineTo(x0 + sp * 2.2 - W * 0.1, H); g.lineTo(x0 - sp * 1.2 - W * 0.1, H); g.fill();
  }
  g.restore();
  // plàncton
  g.fillStyle = 'rgba(220,240,255,0.35)';
  for (let i = 0; i < 40; i++) { const x = ((i * 97.3 + t * 6 * (1 + i % 3)) % W + W) % W, y = ((i * 53.7 - t * 9 * (1 + i % 2)) % H + H) % H; g.fillRect(x, y, 2, 2); }
}

/* ---------------- escenes ---------------- */
function sceneAt(t) {
  // la senyal que encara espera resposta mana; si no n'hi ha cap, la darrera que ha començat
  let pending = null, latest = null;
  for (const c of CUES) {
    if (c.w0 - 0.6 > t) break;
    if (t > c.w1) continue;
    latest = c;
    if (!pending && c.resp.some(r => !r.res || t - r.t < 0.3)) pending = c;
  }
  const cur = pending || latest;
  let base = SCENES[0]; for (const s of SCENES) if (s.t <= t + 0.05) base = s;
  if (base.g === 'fi') return { g: 'fi', cue: null, base };
  if (cur) return { g: cur.g, cue: cur, base };
  return { g: base.g === 'r' || base.g === 'tr' || base.g === 'intro' ? (base.g === 'intro' ? 'intro' : 'a') : base.g, cue: null, base };
}
function cueBeat(c, t) {   // posició (en cops) dins la senyal
  return beatAt(t) - c.k;
}
function nearestHit(c, t) { for (const r of c.resp) if (r.res && r.res !== 'm' && r.res !== 'skip' && t - (r.tj || r.t) < 0.35 && t >= (r.tj || r.t) - 0.02) return r; return null; }
function anyMiss(c, t) { return c.resp.some(r => r.res === 'm' && t - r.t > WIN.be && t - r.t < 0.8); }
function cuePulse(c, t) { let v = 0; for (const ct of c.ct) { const d = t - ct; if (d >= -0.01 && d < 0.3) v = Math.max(v, 1 - d / 0.3); } return v; }
function cueIndexNow(c, t) { let n = -1; c.ct.forEach((ct, i) => { if (t >= ct - 0.01) n = i; }); return n; }

function baseDiverPose(t) {
  const kb = beatAt(t), ph = Math.sin(kb * Math.PI);
  const pose = { kick: ph * 0.35, arms: 'down', mouth: 'reg', eyes: 'n' };
  if (t - G.kick < 0.3) { const u = (t - G.kick) / 0.3; pose.kick = Math.sin(u * Math.PI * 2) * (G.kickBig ? 1.4 : 1); pose.arms = G.kickBig ? 'up' : 'down'; pose.eyes = 'happy'; }
  if (t - G.miss < 0.5) { pose.eyes = 'wide'; pose.mouth = 'o'; }
  return pose;
}

function drawIntro(t) {
  const sink = clamp(t / 13, 0, 1);
  diver(180, 260 + sink * 90, 1.15, { kick: Math.sin(t * 2) * 0.2, arms: 'wave', mouth: 'reg', eyes: t > 12 ? 'wide' : 'n', tilt: Math.sin(t) * 0.05 });
  if (t > 12.5) txt('!', 230, 200 + sink * 90, 46, YEL, OUT);
}
function drawAletes(t, sc) {
  const c = sc.cue, pose = baseDiverPose(t);
  const bob = Math.sin(beatAt(t) * Math.PI) * 4 - (t - G.kick < 0.3 ? 10 * Math.sin((t - G.kick) / 0.3 * Math.PI) : 0);
  if (c && c.v === 'capamunt' && t > c.rt[0] - 0.05 && t < c.rt[0] + 1.2) popTextOnce(c, 'CAP AMUNT!', 180, 150);
  diver(180, 350 + bob, 1.3, pose);
  // xiulet de l'àrbitre
  if (c && c.t === 'x') { const pu = cuePulse(c, t); g.save(); g.translate(300, 200); g.rotate(-0.3); rr(-22, -10, 44, 20, 10, '#cfd8e3'); circ(16, 0, 10, '#cfd8e3', 3); g.restore(); if (pu > 0) txt('FIIU!', 300, 165, 22 + pu * 8, '#fff', OUT); }
  // bips: fletxes al costat del submarinista
  if (c && c.t !== 'x') { const pu = cuePulse(c, t); if (pu > 0) { txt('BIP', 92, 250, 18 + pu * 10, '#fff', OUT); } }
  hintAra(c, t, 180, 140);
}
const VIS = {
  nuvol: { col: '#b8c3d6', word: 'AI, SI…' }, diners: { col: '#9fd28b', word: 'TÉ!' }, calent: { col: '#ff8c7a', word: 'GRR!' },
  por: { col: '#f2f2ff', word: 'UUH!' }, temps: { col: '#c9b3ff', word: 'ZAP!' }, dema: { col: '#ffd9a0', word: 'DEMÀ…' },
  sisi: { col: '#bfe9ff', word: 'SÍ?' }, estimo: { col: '#ffc2d1', word: '♥' }
};
function drawNo(t, sc) {
  const c = sc.cue;
  const pose = baseDiverPose(t); pose.look = 1;
  const sp = G.speech && t - G.speech.t < (G.speech.hold ? 1.4 : 0.6) ? G.speech : null;
  if (sp && !sp.miss) { pose.mouth = sp.hold ? 'smile' : 'no'; pose.arms = sp.hold ? 'hug' : 'point'; pose.eyes = sp.hold ? 'happy' : 'n'; }
  if (G.holding && G.holding.c.g === 'n') { pose.mouth = 'smile'; pose.arms = 'hug'; pose.eyes = 'happy'; }
  diver(95, 370, 1.05, pose);
  if (sp) balloon(110, 230, sp.s, sp.hold ? 24 : 30, [-20, -8], sp.miss ? '#ddd' : '#fff');
  if (!c) return;
  const v = VIS[c.v] || VIS.nuvol;
  // la bombolla entra, espera i se'n va
  const lastR = Math.max(...c.resp.map(r => r.hold ? r.tEnd : r.t));
  const ok = c.resp.every(r => r.res && r.res !== 'm'), done = c.resp.every(r => r.res);
  let bx = lerp(440, 255, ease((t - c.w0) / (c.ct[0] - 0.15 - c.w0))), by = 300, al = 1, rot = 0, popped = false;
  if (done && t > lastR) { const u = (t - lastR) / 0.7; if (ok) { popped = true; bx = 255 + u * 160; by = 300 - u * 120; rot = u * 6; al = 1 - u; } else { bx = 255 + u * 220; al = 1 - u; } }
  g.save(); g.globalAlpha = clamp(al, 0, 1);
  const pu = cuePulse(c, t), r0 = 78 * (1 + pu * 0.06);
  if (!popped) { circ(bx, by, r0, 'rgba(200,240,255,0.22)', 3); g.beginPath(); g.arc(bx - 28, by - 30, 16, Math.PI * 1.1, Math.PI * 1.6); g.lineWidth = 5; g.strokeStyle = 'rgba(255,255,255,0.7)'; g.stroke(); }
  g.save(); g.translate(bx, by); g.rotate(rot);
  drawVisitor(c, v, t, pu);
  g.restore();
  if (pu > 0 && !popped) { const n = cueIndexNow(c, t); txt(c.v === 'sisi' ? 'SÍ?' : v.word, bx + 40, by - 95 - n * 6, 22 + pu * 10, '#fff', OUT); }
  g.restore();
  hintAra(c, t, 110, 180);
}
function face(x, y, r, col, mood) {
  circ(x, y, r, col, 3);
  const e = r * 0.32;
  if (mood === 'angry') { limb(x - e - 6, y - r * 0.35, x - e + 6, y - r * 0.22, 2, OUT); limb(x + e + 6, y - r * 0.35, x + e - 6, y - r * 0.22, 2, OUT); }
  circ(x - e, y - r * 0.1, r * 0.12, OUT, 0); circ(x + e, y - r * 0.1, r * 0.12, OUT, 0);
  g.beginPath();
  if (mood === 'sad' || mood === 'angry') g.arc(x, y + r * 0.45, r * 0.25, 1.15 * Math.PI, 1.85 * Math.PI);
  else if (mood === 'o') { g.arc(x, y + r * 0.32, r * 0.14, 0, TAU); }
  else g.arc(x, y + r * 0.15, r * 0.32, 0.15 * Math.PI, 0.85 * Math.PI);
  ol(3); g.stroke();
}
function drawVisitor(c, v, t, pu) {
  const s = 1 + pu * 0.08;
  g.scale(s, s);
  switch (c.v) {
    case 'diners':
      rr(-22, 4, 44, 46, 10, '#5f6b7a'); g.beginPath(); g.moveTo(0, 6); g.lineTo(-6, 18); g.lineTo(0, 40); g.lineTo(6, 18); g.closePath(); g.fillStyle = RED; g.fill(); ol(2); g.stroke();
      face(0, -20, 24, SKIN, 'smile'); limb(-12, -8, 12, -8, 3, OUT);
      g.save(); g.translate(34, -6 - pu * 10); circ(0, 0, 18, '#e9c46a', 3); txt('$', 0, 2, 20, OUT); g.restore();
      break;
    case 'calent': face(0, -4, 34, '#ff7d6b', 'angry'); for (const sx of [-26, 26]) { g.globalAlpha *= 0.9; circ(sx, -46 - pu * 10, 9, '#fff', 2); circ(sx * 0.8, -60 - pu * 14, 6, '#fff', 2); } break;
    case 'por': g.beginPath(); g.moveTo(-30, 40); g.lineTo(-30, -10); g.arc(0, -10, 30, Math.PI, 0); g.lineTo(30, 40); for (let i = 0; i < 4; i++) g.quadraticCurveTo(22 - i * 15, 30 + (i % 2) * 14, 15 - i * 15, 40); g.closePath(); g.fillStyle = '#fff'; g.fill(); ol(3); g.stroke(); circ(-10, -10, 5, OUT, 0); circ(10, -10, 5, OUT, 0); circ(0, 10, 7, OUT, 0); break;
    case 'temps': rr(-36, -26, 72, 52, 8, '#5b4b8a'); rr(-28, -19, 56, 38, 5, pu > 0 ? '#e0f7ff' : '#9fb3c8'); limb(-10, -26, -22, -46, 2, OUT); limb(10, -26, 22, -46, 2, OUT); face(0, 0, 13, '#ffe9a8', 'o'); break;
    case 'dema': circ(0, 0, 32, '#ffcf70', 3); circ(0, 0, 25, '#fff8e8', 2); limb(0, 0, 0, -16, 2, OUT); limb(0, 0, 12, 4, 2, OUT); circ(-24, -28, 9, '#ffcf70', 3); circ(24, -28, 9, '#ffcf70', 3); txt('z', 30, -46 - pu * 8, 18, '#fff', OUT); break;
    case 'sisi': { const n = cueIndexNow(c, t); for (let i = 0; i < 3; i++) { if (i > n && t < c.ct[0]) continue; face(-34 + i * 34, i === n ? -6 - pu * 8 : 4, 16, ['#ffd166', '#9be7c4', '#a0c4ff'][i], i <= n ? 'o' : 'smile'); } break; }
    case 'estimo': face(0, -6, 30, SKIN, 'smile'); g.beginPath(); g.arc(0, -16, 32, Math.PI * 1.05, Math.PI * 1.95); g.lineWidth = 12; g.strokeStyle = '#7a3e2b'; g.stroke(); circ(0, -46, 10, '#7a3e2b', 3); circ(-18, 4, 5, '#ff9fb2', 0); circ(18, 4, 5, '#ff9fb2', 0); heart(34, -40 - pu * 10, 14 + pu * 6, RED); break;
    default: { g.beginPath(); for (const [x, y, r] of [[-22, 6, 20], [0, -8, 26], [24, 6, 20], [0, 16, 22]]) g.arc(x, y, r, 0, TAU); g.fillStyle = '#c3cbe0'; g.fill(); face(0, 4, 22, '#c3cbe0', 'sad'); for (let i = 0; i < 3; i++) limb(-12 + i * 12, 36, -14 + i * 12, 48 + pu * 6, 2, '#6fa8ff'); }
  }
}
// --- estels ---
const SHAPES = [[[0, -1], [-0.95, 0.3], [0.95, 0.3]], [[-1, -0.6], [1, -0.6], [1, 0.6], [-1, 0.6]], [[0, -1], [-0.9, 0.7], [0.9, 0.7]],
  [[0, 0.9], [-0.9, -0.2], [-0.45, -0.9], [0.45, -0.9], [0.9, -0.2]], [[-1, 0], [-0.33, -0.7], [0.33, 0.7], [1, 0]]];
const SKY = [[95, 165], [265, 150], [180, 245], [85, 275], [275, 270], [140, 95], [235, 85], [180, 160], [90, 215], [270, 210], [180, 300], [130, 150], [230, 170]];
function starPos(c, j) {
  const id = parseInt((c.v || 'c0').replace(/\D/g, ''), 10) || 0, n = c.resp.length;
  const [cx, cy] = SKY[id % SKY.length], R = 46;
  const shp = SHAPES[(id + n) % SHAPES.length];
  let pts = shp; if (pts.length !== n) pts = Array.from({ length: n }, (_, i) => [Math.cos(-Math.PI / 2 + i * TAU / n), Math.sin(-Math.PI / 2 + i * TAU / n)]);
  const p = pts[j % pts.length]; return [cx + p[0] * R, cy + p[1] * R * 0.8];
}
function drawEstels(t, sc) {
  const c = sc.cue;
  // constel·lacions ja fetes (queden suaus al cel)
  g.save(); g.globalAlpha = 0.35;
  for (const cc of CUES) { if (cc.g !== 'e' || !cc.resp.every(r => r.res)) continue; if (cc === c) continue; if (t - cc.w1 > 60) continue; drawConst(cc, t, true); }
  g.restore();
  // estel guia
  const pu = c ? cuePulse(c, t) : 0;
  star5(180, 60, 20 + pu * 10, YEL, 3);
  if (pu > 0) { g.save(); g.globalAlpha = pu * 0.6; circ(180, 60, 34 + pu * 10, null, 0); g.strokeStyle = '#fff'; g.lineWidth = 3; g.stroke(); g.restore(); }
  const pose = baseDiverPose(t); pose.eyes = 'up'; pose.arms = (t - G.hit < 0.25 && G.lastHit && G.lastHit.c.g === 'e') ? 'point' : 'down';
  diver(180, 470, 0.95, pose);
  if (c) {
    if (c.mirall) { // el reflex de la superfície fa la crida
      g.save(); g.globalAlpha = 0.5; g.translate(300, 100); g.scale(0.55, -0.55); diver(0, 40, 1, { arms: cuePulse(c, t) > 0 ? 'point' : 'down', mouth: 'reg', eyes: 'n' }); g.restore();
      txt('MIRALL', 300, 150, 14, '#fff', OUT);
    }
    drawConst(c, t, false);
  }
  hintAra(c, t, 180, 380);
}
function drawConst(c, t, old) {
  const pts = c.resp.map((r, j) => starPos(c, j));
  // línies entre els encerts
  g.beginPath(); let first = true;
  c.resp.forEach((r, j) => { if (r.res && r.res !== 'm' && r.res !== 'skip') { const [x, y] = pts[j]; if (first) { g.moveTo(x, y); first = false; } else g.lineTo(x, y); } });
  g.strokeStyle = 'rgba(255,240,180,0.8)'; g.lineWidth = 2; g.stroke();
  c.resp.forEach((r, j) => {
    const [x, y] = pts[j];
    const called = t >= c.ct[j] - 0.01;
    if (!called && !old) return;
    if (r.res && r.res !== 'm' && r.res !== 'skip') star5(x, y, 9 + (t - (r.tj || r.t) < 0.2 ? 5 : 0), '#fff6c2', 2);
    else if (r.res === 'm') star5(x, y, 6, '#5a6b85', 1.5);
    else { g.save(); g.globalAlpha *= 0.55 + 0.45 * Math.sin(t * 8 + j); star5(x, y, 7, 'rgba(255,255,255,0.25)', 1.5); g.restore(); }
  });
}
// --- cinc sentits ---
function drawSentits(t, sc) {
  const c = sc.cue;
  // bombolla del record
  const cx = 180, cy = 250, R = 128;
  const gr = g.createRadialGradient(cx - 30, cy - 40, 10, cx, cy, R); gr.addColorStop(0, '#fff3d6'); gr.addColorStop(1, '#ffc98a');
  g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.fillStyle = gr; g.fill(); ol(4); g.stroke(); g.clip();
  if (c) drawVignette(c, t, cx, cy);
  else { for (let i = 0; i < 5; i++) heart(cx - 60 + i * 30, cy + Math.sin(t * 2 + i) * 10, 10, '#ff9fb2'); }
  g.restore();
  g.beginPath(); g.arc(cx - 50, cy - 60, 30, Math.PI * 1.1, Math.PI * 1.5); g.lineWidth = 7; g.strokeStyle = 'rgba(255,255,255,0.75)'; g.stroke();
  const pose = baseDiverPose(t); pose.eyes = 'up';
  if (G.holding && G.holding.c.g === 's') { pose.mouth = 'o'; pose.eyes = 'closed'; }
  diver(180, 520, 0.8, pose);
  if (G.flash > 0 && t - G.flash < 0.25) { screenT(); g.fillStyle = `rgba(255,255,255,${(1 - (t - G.flash) / 0.25) * 0.85})`; g.fillRect(0, 0, W, H); stageT(); }
  hintAra(c, t, 180, 90);
}
function kid(x, y, s, mouth) { g.save(); g.translate(x, y); g.scale(s, s); face(0, 0, 26, SKIN, mouth); g.beginPath(); g.arc(0, -6, 27, Math.PI * 1.08, Math.PI * 1.92); g.lineWidth = 9; g.strokeStyle = '#6b4226'; g.stroke(); g.restore(); }
function drawVignette(c, t, cx, cy) {
  const kb = cueBeat(c, t), pu = cuePulse(c, t), hit = nearestHit(c, t), miss = anyMiss(c, t);
  switch (c.v) {
    case 'bombolla': for (let i = 0; i < 6; i++) { const x = cx - 75 + i * 30, y = cy + Math.sin(t * 2 + i) * 16 - (i % 2) * 20; if (i === 2 && hit) continue; circ(x, y, 12 + (i === 2 ? pu * 8 : 0), 'rgba(255,255,255,0.6)', 2); } break;
    case 'gust': {
      rr(cx - 110, cy + 50, 220, 80, 0, '#c98b5a', 3); circ(cx + 40, cy + 54, 22, '#fff', 3);
      const u = clamp(kb / 2, 0, 1); const sx = lerp(cx + 70, cx - 10, ease(u)), sy = lerp(cy + 40, cy - 2, ease(u));
      kid(cx - 40, cy - 10, 1.4, hit ? 'smile' : (u > 0.6 ? 'o' : 'smile'));
      limb(sx, sy, sx + 50, sy + 30, 5, '#bbb'); g.beginPath(); g.ellipse(sx, sy, 11, 7, 0.4, 0, TAU); g.fillStyle = '#ddd'; g.fill(); ol(2); g.stroke(); circ(sx, sy - 2, 5, '#f4a261', 0);
      if (pu > 0) txt('AAA', cx + 60, cy - 60, 20 + pu * 8, '#fff', OUT); if (hit) txt('NYAM!', cx - 30, cy - 70, 28, '#fff', OUT);
      break;
    }
    case 'olor': {
      rr(cx - 50, cy - 10, 100, 70, 35, '#a8d8ff', 3); face(cx, cy - 10, 30, SKIN, (G.holding && G.holding.c === c) ? 'smile' : 'o');
      if (pu > 0) txt('♪', cx + 50, cy - 50, 24 + pu * 8, '#fff', OUT);
      if (G.holding && G.holding.c === c) for (let i = 0; i < 4; i++) heart(cx - 40 + i * 26, cy - 60 - ((t * 40 + i * 13) % 40), 9, '#ff7d93');
      break;
    }
    case 'so': {
      const laughing = pu > 0, me = hit != null;
      face(cx - 60, cy, 26, '#ffd166', laughing ? 'o' : 'smile'); face(cx + 60, cy, 26, '#9be7c4', laughing ? 'o' : 'smile'); face(cx, cy + 30, 28, SKIN, me ? 'o' : 'smile');
      if (laughing) txt('HA!', cx, cy - 60, 24 + pu * 8, '#fff', OUT); if (me) txt('HA!', cx, cy + 82, 26, YEL, OUT);
      break;
    }
    case 'abracada': {
      const u = clamp(kb / 4, 0, 1), d = lerp(70, hit ? 18 : 30, ease(u));
      for (const sg of [-1, 1]) { const x = cx + sg * d; rr(x - 18, cy, 36, 60, 14, sg < 0 ? '#ff9f68' : '#6fb1ff'); face(x, cy - 22, 20, SKIN, hit ? 'happy' : 'smile'); limb(x - sg * 16, cy + 10, x - sg * (hit ? 34 : 40), cy + (hit ? 16 : -10), 9, sg < 0 ? '#ff9f68' : '#6fb1ff'); }
      if (hit) heart(cx, cy - 64, 18, RED);
      break;
    }
    case 'foto': {
      rr(cx - 46, cy - 30, 92, 60, 8, '#444', 3); circ(cx, cy, 20, '#99c', 3); circ(cx, cy, 9, OUT, 0); rr(cx + 20, cy - 42, 20, 12, 3, '#666', 2);
      limb(cx - 30, cy + 30, cx - 50, cy + 110, 4, '#7a5a3a'); limb(cx + 30, cy + 30, cx + 50, cy + 110, 4, '#7a5a3a');
      const n = cueIndexNow(c, t); if (pu > 0 && n >= 0) txt(String(n + 1), cx, cy - 70, 30 + pu * 10, '#fff', OUT);
      if (hit || (c.resp[0].res && c.resp[0].res !== 'm' && t - c.resp[0].t < 1.6)) { g.save(); g.translate(cx + 40, cy + 20); g.rotate(0.15); rr(-34, -40, 68, 80, 4, '#fff', 3); rr(-28, -34, 56, 52, 2, '#9fd0ff', 2); kid(0, -8, 0.6, 'smile'); g.restore(); }
      break;
    }
    case 'peto': {
      const u = clamp((t - c.ct[0]) / (c.rt[0] - c.ct[0]), 0, 1), d = lerp(80, 24, ease(u));
      face(cx - d, cy, 30, SKIN, hit ? 'happy' : 'smile'); face(cx + d, cy, 30, '#f2b893', hit ? 'happy' : 'smile');
      if (hit) { heart(cx, cy - 50, 20, RED); txt('MUA!', cx, cy + 56, 26, '#fff', OUT); }
      break;
    }
    default: { // secrets / eco: cors que repeteixen el ritme
      c.resp.forEach((r, j) => { const x = cx - 70 + j * (140 / Math.max(1, c.resp.length - 1)), y = cy + Math.sin(j) * 20; const called = t >= c.ct[j] - 0.01; if (!called) return; heart(x, y, r.res && r.res !== 'm' ? 18 : 12, r.res && r.res !== 'm' ? RED : 'rgba(255,255,255,0.5)'); });
    }
  }
  if (miss) txt('…', cx, cy + 90, 30, '#fff', OUT);
}
// «ARA!» a les primeres senyals de cada minijoc
function hintAra(c, t, x, y) {
  if (!c || !c.h) return;
  for (const r of c.resp) { const d = t - r.t; if (d > -0.35 && d < 0.2 && !(r.res && r.res !== 'skip')) { txt('ARA!', x, y, 34 + (1 - Math.abs(d) / 0.35) * 8, YEL, OUT); break; } }
}
const onceTexts = new Map();
function popTextOnce(c, s, x, y) { if (!onceTexts.has(c.i)) { onceTexts.set(c.i, G.t); } const t0 = onceTexts.get(c.i), u = (G.t - t0) / 1.2; if (u < 1) txt(s, x, y - u * 20, 40, YEL, OUT); }

/* ---------------- HUD: l'ordinador de busseig ---------------- */
function drawHud(t, sc) {
  stageT();
  const x = 14, y = 14, w = 118, h = 56;
  rr(x, y, w, h, 14, '#111c2e', 3);
  rr(x + 8, y + 8, w - 16, h - 16, 8, '#0f3b3a', 2);
  const kb = beatAt(t);
  let label = '', big = '';
  const base = sc.base;
  if (base.g === 'a' && base.title && base.title.startsWith('QUED') || base.g === 'r') {
    const mins = base.g === 'r' ? 1 : base.title.includes('3') ? 3 : 2, secs = Math.max(0, mins * 60 - Math.floor(t - base.t));
    label = 'AIRE'; big = Math.floor(secs / 60) + ':' + String(secs % 60).padStart(2, '0');
  } else { label = 'PROF.'; big = '-' + Math.max(0, Math.round(40 * (1 - progress(t)))) + ' m'; }
  txt(label, x + 26, y + 21, 11, '#7ff2d5', null, 'left'); txt(big, x + w - 16, y + 34, 24, '#9ffbe3', null, 'right');
  // llum vermella dels bips
  let led = 0; if (sc.cue && sc.cue.g === 'a') led = cuePulse(sc.cue, t);
  circ(x + 18, y + 38, 5, led > 0 ? `rgba(255,77,94,${0.4 + led * 0.6})` : '#3a1a20', 2);
  // cartell del minijoc
  for (const s of SCENES) {
    if (!s.title) continue; const d = t - s.t; if (d < -0.1 || d > 3.2) continue;
    const a = d < 0.3 ? d / 0.3 : d > 2.6 ? 1 - (d - 2.6) / 0.6 : 1;
    g.save(); g.globalAlpha = clamp(a, 0, 1);
    const sub = { a: 'Bip, bip… i aleta!', n: 'Al tercer temps, digues NO', e: "Repeteix el ritme de l'estel", s: 'Cada record, el seu senyal', r: 'Tot barrejat!' }[s.g] || '';
    rr(40, 104, 280, sub && !s.title.startsWith('QUED') ? 78 : 56, 18, YEL, 4);
    txt(s.title, 180, 132, 28, OUT);
    if (sub && !s.title.startsWith('QUED')) txt(sub, 180, 162, 17, OUT);
    g.restore();
  }
}

/* ---------------- bucle de dibuix ---------------- */
function draw(now) {
  const t = G.state === 'play' || G.state === 'pause' || G.state === 'end' ? G.t : now;
  drawSea(t);
  stageT();
  const sc = sceneAt(t);
  // bombolles del submarinista
  if (G.state === 'play' && G.rng() < 0.04) G.bubbles.push(newBubble(sc.g === 'n' ? 105 : 180, sc.g === 'n' ? 320 : 300, 3 + G.rng() * 4));
  for (const b of G.bubbles) { const u = (t - b.t0) / b.life; if (u >= 1 || u < 0) { b.dead = true; continue; } const x = b.x + Math.sin(t * 3 + b.ph) * 6 + b.vx * (t - b.t0), y = b.y + b.vy * (t - b.t0); g.globalAlpha = 1 - u; circ(x, y, b.r, 'rgba(220,245,255,0.35)', 1.5); g.globalAlpha = 1; }
  G.bubbles = G.bubbles.filter(b => !b.dead);
  switch (sc.g) {
    case 'intro': drawIntro(t); break;
    case 'a': drawAletes(t, sc); break;
    case 'n': drawNo(t, sc); break;
    case 'e': drawEstels(t, sc); break;
    case 's': drawSentits(t, sc); break;
    case 'fi': diver(180, 360 - (t - beatT(644)) * 6, 1.1, { kick: Math.sin(t * 4) * 0.5, arms: 'up', mouth: 'reg', eyes: 'up' }); break;
    default: drawAletes(t, sc);
  }
  // partícules
  for (const p of G.parts) {
    const u = (t - p.t0) / p.life; if (u >= 1 || u < 0) { p.dead = true; continue; }
    const x = p.x + p.vx * (t - p.t0), y = p.y + p.vy * (t - p.t0) + 80 * (t - p.t0) * (t - p.t0);
    g.globalAlpha = 1 - u; if (p.star) star5(x, y, p.r * (1 + u), '#fff', 0); else circ(x, y, p.r, p.col, 0); g.globalAlpha = 1;
  }
  G.parts = G.parts.filter(p => !p.dead);
  for (const q of G.pops) { const u = (t - q.t0) / q.life; if (u >= 1 || u < 0) { q.dead = true; continue; } g.globalAlpha = 1 - u * u; txt(q.s, q.x, q.y - u * 16, 16, q.col, OUT); g.globalAlpha = 1; }
  G.pops = G.pops.filter(q => !q.dead);
  if (G.state === 'play' && t < G.holdUntil) { const n = Math.ceil((G.holdUntil - C.time()) / (beatT(1) - beatT(0))); txt(n <= 4 ? String(Math.max(1, n)) : 'PREPARA\'T', 180, 300, 54, YEL, OUT); }
  drawHud(t, sc);
  // la llum ho omple tot
  const w = whiteAmt(t);
  if (w > 0) { screenT(); g.fillStyle = `rgba(255,255,255,${w.toFixed(3)})`; g.fillRect(0, 0, W, H); }
}

/* ---------------- final ---------------- */
function scoreOf(list) { let tot = 0, pts = 0, perf = 0, miss = 0; for (const r of list) { if (r.res === 'skip') continue; tot++; if (r.res === 'p') { pts += 1; perf++; } else if (r.res === 'b') pts += 0.75; else miss++; } return { tot, pct: tot ? pts / tot : 0, perf, miss }; }
let finalRank = '';
function showEnd() {
  if (G.state === 'end') return;
  G.state = 'end'; C.stop(1.5); C.keepAwake(false);
  const all = scoreOf(RESP);
  const rank = all.tot && all.miss === 0 && all.pct >= 0.97 ? 'Perfecte' : all.pct >= 0.85 ? 'Molt bé' : all.pct >= 0.65 ? 'Bé' : 'Torna-hi';
  finalRank = rank;
  $('rank').textContent = rank;
  $('endLine').textContent = { Perfecte: 'Ni una bombolla perduda.', 'Molt bé': 'Has pujat amb força.', 'Bé': 'Ha valgut la pena.', 'Torna-hi': 'Respira i torna-hi.' }[rank];
  const lines = Object.entries(GAMES).map(([k, name]) => { const s = scoreOf(RESP.filter(r => r.c.g === k)); return s.tot ? `${name}: ${Math.round(s.pct * 100)} %` : ''; }).filter(Boolean);
  lines.push(`Encerts: ${Math.round(all.pct * 100)} % · perfectes: ${all.perf} de ${all.tot}`);
  $('games').innerHTML = lines.map(s => `<div>${esc(s)}</div>`).join('');
  show('end');
}

/* ---------------- lletra ---------------- */
let lyrShown = -2;
const lineEnd = i => i + 1 < lineT.length ? lineT[i + 1] : lineT[i] + 6;
function updateLyric(t) {
  const el = $('lyric');
  if (!G.showLyr || !LYR.length || (G.state !== 'play' && G.state !== 'pause')) { if (lyrShown !== -2) { el.textContent = ''; lyrShown = -2; } return; }
  let i = -1; for (let k = 0; k < lineT.length; k++) if (lineT[k] <= t + 0.08) i = k; else break;
  if (i >= 0 && t > lineEnd(i) + 2) i = -1;
  if (i === lyrShown) return; lyrShown = i;
  el.textContent = i >= 0 ? LYR[i] || '' : '';
}
const esc = s => s.replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));

/* ---------------- interfície ---------------- */
function $(id) { return document.getElementById(id); }
const OVS = ['title', 'how', 'calib', 'pause', 'end'];
function show(id) { for (const o of OVS) $(o).hidden = o !== id; $('btnPause').hidden = !(id === null && G.state === 'play'); }
function startGame() {
  C.unlock(); const from = P.t || 0; resetGame(from);
  G.auto = $('optAuto').checked || P.demo; G.state = 'play'; onceTexts.clear();
  show(null); C.play(from); C.keepAwake(true);
}
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; G.pausedT = Math.max(C.time(), G.holdUntil); C.stop(0.15); C.keepAwake(false);
  if (G.holding) { G.holding.holding = false; G.holding = null; }
  for (const q of SFX_Q) if (q.t >= G.pausedT - 2) q.done = false;
  G.sfxI = Math.max(0, SFX_Q.findIndex(q => q.t >= G.pausedT - 2.2)); if (G.sfxI < 0) G.sfxI = SFX_Q.length;
  $('adjV').textContent = C.ajust + ' ms'; show('pause');
}
function resumeGame() {
  if (G.state !== 'pause') return;
  C.unlock(); G.state = 'play'; G.holdUntil = G.pausedT; show(null);
  const bar = 4 * (beatT(1) - beatT(0));
  C.play(Math.max(0, G.pausedT - bar)); C.keepAwake(true);
  for (const q of SFX_Q) if (q.t < G.pausedT) q.done = true;   // les senyals ja passades no tornen a sonar
}
C.onHidden(() => { if (G.state === 'play') pauseGame(); });

function bindUi() {
  $('btnPlay').onclick = () => startGame();
  $('btnHow').onclick = () => show('how');
  $('btnHowOk').onclick = () => show('title');
  $('btnPause').onclick = () => pauseGame();
  $('btnResume').onclick = () => resumeGame();
  $('btnRestart').onclick = () => { C.stop(0.1); startGame(); };
  $('btnAgain').onclick = () => startGame();
  $('btnShare').onclick = async () => {
    const url = location.href.split(/[?#]/)[0], text = `He fet «${finalRank}» a «Queden 3 minuts» de U.P. Puja cap a la llum:`;
    try { if (navigator.share) { await navigator.share({ title: 'Queden 3 minuts', text, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(text + ' ' + url); $('btnShare').textContent = 'Enllaç copiat'; } catch (e) {}
  };
  const links = $('endLinks');
  if (LINKS.spotify) { const a = document.createElement('button'); a.className = 'sec'; a.textContent = 'Escolta-la a Spotify'; a.onclick = () => open(LINKS.spotify, '_blank', 'noopener'); links.appendChild(a); }
  if (LINKS.youtube) { const a = document.createElement('button'); a.className = 'sec'; a.textContent = 'Mira-la a YouTube'; a.onclick = () => open(LINKS.youtube, '_blank', 'noopener'); links.appendChild(a); }
  const fx = v => { C.setFx(v); $('optFx').checked = $('optFx2').checked = v; };
  const ly = v => { G.showLyr = v; C.store.set('queden3.lyr', v); $('optLyr').checked = $('optLyr2').checked = v; lyrShown = -3; };
  fx(C.fx); ly(G.showLyr); $('optAuto').checked = P.demo;
  $('optFx').onchange = e => fx(e.target.checked); $('optFx2').onchange = e => fx(e.target.checked);
  $('optLyr').onchange = e => ly(e.target.checked); $('optLyr2').onchange = e => ly(e.target.checked);
  $('adjM').onclick = () => { C.setAjust(C.ajust - 10); $('adjV').textContent = C.ajust + ' ms'; };
  $('adjP').onclick = () => { C.setAjust(C.ajust + 10); $('adjV').textContent = C.ajust + ' ms'; };
  let cal = null;
  $('btnCal').onclick = () => { $('calMsg').textContent = 'Ajust actual: ' + C.ajust + ' ms'; $('calDots').textContent = '· '.repeat(16); show('calib'); };
  $('btnCalGo').onclick = () => {
    if (cal) cal.cancel(); const dots = Array(16).fill('·');
    $('calDots').textContent = dots.join(' '); $('calMsg').textContent = 'Escolta i toca…';
    cal = C.calibrate({
      onBeat: i => { $('calPad').classList.add('on'); setTimeout(() => $('calPad').classList.remove('on'), 90); dots[i] = '○'; $('calDots').textContent = dots.join(' '); },
      onTap: () => { const k = dots.indexOf('○'); if (k >= 0) dots[k] = '●'; $('calDots').textContent = dots.join(' '); },
      onDone: ms => { cal = null; $('calMsg').textContent = ms === null ? 'No he pogut mesurar-ho: torna-ho a provar tocant a cada clic.' : 'Fet. Ajust desat en aquest aparell: ' + ms + ' ms'; }
    });
  };
  $('calPad').addEventListener('pointerdown', e => { e.preventDefault(); if (cal) cal.tap(e.timeStamp); });
  $('btnCalOk').onclick = () => { if (cal) { cal.cancel(); cal = null; } show('title'); };
  // joc: tota la pantalla és el botó
  cv.addEventListener('pointerdown', e => { if (G.state !== 'play' || G.auto) return; e.preventDefault(); press(C.timeAt(e.timeStamp)); });
  const up = e => { if (G.state === 'play' && !G.auto) release(C.timeAt(e.timeStamp)); };
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  const isKey = k => k === ' ' || k === 'Enter' || k === 'ArrowUp' || k === 'z' || k === 'Z';
  addEventListener('keydown', e => {
    const k = e.key;
    if ((k === 'p' || k === 'P' || k === 'Escape') && G.state === 'play') { pauseGame(); e.preventDefault(); return; }
    if ((k === 'p' || k === 'P') && G.state === 'pause') { resumeGame(); e.preventDefault(); return; }
    if (G.state === 'play' && !G.auto && isKey(k)) { e.preventDefault(); if (!e.repeat) press(C.timeAt(e.timeStamp)); }
  });
  addEventListener('keyup', e => { if (G.state === 'play' && !G.auto && isKey(e.key)) release(C.timeAt(e.timeStamp)); });
}

/* ---------------- arrencada ---------------- */
async function boot() {
  layout(); bindUi(); resetGame(0);
  try { const r = await fetch('lletra.txt', { cache: 'no-cache' }); if (r.ok) { const buf = await r.arrayBuffer(); let txt2; try { txt2 = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { txt2 = new TextDecoder('windows-1252').decode(buf); } LYR = txt2.split(/\r?\n/).map(s => s.trim()).filter(Boolean); } } catch (e) {}
  if (document.fonts && document.fonts.load) { try { await Promise.race([document.fonts.load('600 20px Fredoka'), new Promise(r => setTimeout(r, 2500))]); } catch (e) {} }
  const btn = $('btnPlay');
  try { await C.load(p => { btn.textContent = 'Carregant la cançó… ' + Math.round(p * 100) + '%'; }); btn.disabled = false; btn.textContent = 'Juga'; }
  catch (e) { btn.textContent = 'No s\'ha pogut carregar la cançó'; }
  G.state = 'title';
  if (P.demo && P.rapid) startGame();
  requestAnimationFrame(loop);
}
function loop() {
  requestAnimationFrame(loop);
  const now = C.time();
  if (G.state === 'play') update(now);
  updateLyric(G.state === 'play' ? G.t : now);
  if (G.state === 'title' || G.state === 'load') { screenT(); g.fillStyle = '#06142e'; g.fillRect(0, 0, W, H); return; }
  draw(now);
}
window.JOC = { G, RESP, CUES, start: startGame, score: () => scoreOf(RESP), beatT, beatAt };
boot();
})();
