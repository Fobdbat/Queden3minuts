/* «Queden 3 minuts» (U.P) — joc musical, versió 2
   Un apneista es queda sense aire i puja cap a la llum. Tres minijocs amb un sol llenguatge: «1, 2… i toca».
   Aletes (pujar), Dir que no (els penediments) i Records (cada record guardat és una llum que l'acompanya).
   Sense cap so afegit: la resposta sempre cau en un atac de la cançó. Al final, la llum ho omple tot.
   © EMS – www.europemultimediaservice.com */
'use strict';
(function () {
const N = window.NIVELL, C = window.NUCLI, P = C.P;

/* ---------------- configuració ---------------- */
const LINKS = { spotify: 'https://open.spotify.com/track/6e50erE1ftf085aYJT6CBk', youtube: 'https://youtu.be/PwVjsD_viT4' };
C.init({ mp3: 'queden-3-minuts.mp3', bytes: 9497790, refFirst: N.refFirst, key: 'queden3' });
const WIN = { perf: 0.06, be: 0.125, hold: 0.16 };          // finestres de temps (s)
const T_ALARM = 14.19, T_UP = 35.06;                         // «Sona una alarma» · «Cap amunt doncs»
const T_WHITE0 = 271.5, T_WHITE1 = 289.5;                    // la llum creix fins a la pantalla blanca
const GREEN = '#5fe09d', RED = '#ff6f61', GREEN_INK = '#16834a', RED_INK = '#c7362b';   // anell verd: toca · vermell: mantén
const PALE = '#eef6f6', WARM = '#f2dfb4', INK = '#0a2238', BODY = '#020a13', COLD = '#c9d8e2';
const SANS = "'Montserrat', system-ui, sans-serif", SERIF = "'Cormorant Garamond', Georgia, serif";
const TAU = Math.PI * 2;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, u) => a + (b - a) * u;
const ease = u => { u = clamp(u, 0, 1); return u * u * (3 - 2 * u); };
const rgba = (hex, a) => `rgba(${parseInt(hex.substr(1, 2), 16)},${parseInt(hex.substr(3, 2), 16)},${parseInt(hex.substr(5, 2), 16)},${clamp(a, 0, 1).toFixed(3)})`;
function mulberry(s) { return function () { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------------- mapa de cops (el tempo no és del tot constant) ---------------- */
const BT = N.beats, NB = BT.length, LAT = 0.012;            // els atacs arriben ~12 ms després del mapa
function beatT(k) {
  let t;
  if (k <= 0) t = BT[0] + k * (BT[1] - BT[0]);
  else { const i = Math.floor(k); t = i >= NB - 1 ? BT[NB - 1] + (k - NB + 1) * (BT[NB - 1] - BT[NB - 2]) : BT[i] + (k - i) * (BT[i + 1] - BT[i]); }
  return t + LAT;
}
function beatAt(t) {
  t -= LAT;
  if (t <= BT[0]) return (t - BT[0]) / (BT[1] - BT[0]);
  if (t >= BT[NB - 1]) return NB - 1 + (t - BT[NB - 1]) / (BT[NB - 1] - BT[NB - 2]);
  let lo = 0, hi = NB - 1; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (BT[m] <= t) lo = m; else hi = m; }
  return lo + (t - BT[lo]) / (BT[lo + 1] - BT[lo]);
}

/* ---------------- partitura ---------------- */
let side = 1;
const CUES = N.senyals.map((c, i) => {
  const o = Object.assign({}, c, { i });
  o.ct = c.c.map(beatT); o.tR = c.rt; o.hold = !!c.e; o.tEnd = c.e ? beatT(c.e) : 0;
  o.w0 = beatT(c.k - 2); o.w1 = (o.hold ? o.tEnd : o.tR) + 0.8;
  o.warm = c.g === 'm' || (c.g === 'n' && o.hold);              // els records i el «t'estimo» són llum càlida
  if (c.g === 'm') { o.side = side; side = -side; }
  o.resp = { c: o, t: o.tR, hold: o.hold, tEnd: o.tEnd, res: null };
  return o;
});
const RESP = CUES.map(c => c.resp);
const SCENES = N.escenes.map(([k, g, title, sub]) => ({ k, t: beatT(k), g, title, sub }));
const GAMES = { a: 'Aletes', n: 'Dir que no', m: 'Records' };
let lineT = N.linies.slice(), LYR = [];

/* ---------------- estat ---------------- */
const G = { state: 'load', auto: false, showLyr: C.store.get('queden3.lyr', true), t: 0, holdUntil: -9, pausedT: 0, pressed: false, holding: null, respI: 0 };
function resetGame(from) {
  for (const r of RESP) { r.res = r.t < from - 0.05 ? 'skip' : null; r.tj = null; r.short = false; r.done = false; r.d = 0; }
  Object.assign(G, { t: from, holdUntil: -9, pressed: false, holding: null, respI: 0, rng: mulberry(3), parts: [], bubbles: [], letters: [], ripples: [],
    lights: [], kick: -9, missT: -9, judge: null, say: null, S: (40 - depthGoal(from)) * PXM, vs: 0, boost: 0, nextBreath: from + 1, ended: false });
}

/* ---------------- judici ---------------- */
function press(t) {
  if (G.state !== 'play' || t < G.holdUntil - 0.05) return;
  G.pressed = true;
  let best = null;
  for (let i = Math.max(0, G.respI - 2); i < RESP.length; i++) {
    const r = RESP[i]; if (r.t > t + WIN.be) break;
    if (r.res) continue;
    const d = Math.abs(t - r.t); if (d <= WIN.be && (!best || d < Math.abs(t - best.t))) best = r;
  }
  if (!best) { const cc = curCue(t); G.judge = { s: 'espera: 1, 2…', t: G.t, dim: true, top: !!cc && cc.g !== 'a' }; return; }
  const d = t - best.t; best.d = d;
  judge(best, Math.abs(d) <= WIN.perf ? 'p' : 'b');
  if (best.hold) G.holding = best;
}
function release(t) {
  G.pressed = false;
  const r = G.holding; if (!r) return;
  G.holding = null;
  if (t < r.tEnd - WIN.hold) { r.short = true; r.done = true; onHoldDone(r, true); }
}
function judge(r, res) {
  r.res = res; r.tj = G.t;
  const s = P.dt ? (r.d >= 0 ? '+' : '') + Math.round(r.d * 1000) + ' ms' : res === 'p' ? 'perfecte' : r.d < 0 ? "una mica d'hora" : 'una mica tard';
  G.judge = { s, t: G.t, top: r.c.g !== 'a' };
  onHit(r);
}
function update(now) {
  const st = Math.max(now, G.holdUntil), dt = clamp(st - G.t, 0, 0.1);
  G.t = st;
  if (now < G.holdUntil) return;
  if (G.auto) for (let i = G.respI; i < RESP.length; i++) {
    const r = RESP[i]; if (r.t > st) break;
    if (!r.res && st - r.t < 0.25) { r.d = 0; judge(r, 'p'); if (r.hold) G.holding = r; }
  }
  while (G.respI < RESP.length && RESP[G.respI].t < st - WIN.be) {
    const r = RESP[G.respI++];
    if (!r.res) { r.res = 'm'; r.tj = st; G.missT = st; }
  }
  if (G.holding && st >= G.holding.tEnd) { const r = G.holding; G.holding = null; r.done = true; onHoldDone(r, false); if (G.auto) G.pressed = false; }
  advance(st, dt);
  if (st > G.nextBreath) { G.nextBreath = st + 1.6 + G.rng() * 1.8; for (let i = 0; i < 2 + (G.rng() * 2 | 0); i++) G.bubbles.push(bubble(184 + G.rng() * 5, DIVER.y - 104 * SC, 1.5 + G.rng() * 2.5, i * 0.12)); }
  if (!G.ended && st >= T_WHITE1 + 0.8) { G.ended = true; showEnd(); }
}

/* ---------------- reaccions ---------------- */
const DIVER = { x: 180, y: 350 }, SC = 0.85;      // maluc del submarinista (coordenades d'escenari 360×640) i mida
const TGT = { x: 180, y: 198 };                   // on arriben els penediments i els records
const FINS = { x: 180, y: 474 };                  // on es tanca l'anell de les aletes
function onHit(r) {
  const c = r.c;
  if (c.g === 'a') {
    G.kick = G.t; G.boost = Math.min(1.8, G.boost + 1);
    G.ripples.push({ x: FINS.x, y: FINS.y + 8, t0: G.t, warm: false });
    for (let i = 0; i < 12; i++) G.bubbles.push(bubble(FINS.x + (G.rng() - 0.5) * 40, FINS.y + 14 + G.rng() * 24, 1.5 + G.rng() * 3.5, G.rng() * 0.12, 30 + G.rng() * 40));
  } else if (c.g === 'n' && !c.hold) {
    dissolve(c); G.say = { s: 'no', t: G.t };
  } else if (c.g === 'm' && !c.hold) addLight(c, false);
  if (c.g !== 'a') G.ripples.push({ x: TGT.x, y: TGT.y, t0: G.t, warm: c.warm });
}
function onHoldDone(r, short) {
  const c = r.c;
  if (short) G.judge = { s: 'mantén una mica més', t: G.t, dim: true, top: c.g !== 'a' };
  if (c.warm) addLight(c, !short);
  if (c.g === 'n' && !short) G.say = { s: "t'estimo", t: G.t, warm: true };
}
function addLight(c, big) { c.kept = G.t; G.lights.push({ c, t0: G.t, big, i: G.lights.length, x0: TGT.x, y0: TGT.y }); }
function bubble(x, y, r, delay, vy) { return { x, y, r, t0: G.t + (delay || 0), life: 2.4 + G.rng() * 1.6, ph: G.rng() * TAU, vy: vy != null ? vy : -(14 + G.rng() * 22 + r * 3) }; }
function dissolve(c) {
  g.font = `600 italic ${WORD_SIZE}px ${SERIF}`;
  const s = c.lab, w = g.measureText(s).width; let x = TGT.x - w / 2;
  for (const ch of s) {
    const cw = g.measureText(ch).width;
    if (ch !== ' ') G.letters.push({ ch, x: x + cw / 2, y: TGT.y, vx: (G.rng() - 0.5) * 30, vy: -20 - G.rng() * 40, rot: (G.rng() - 0.5) * 1.2, t0: G.t, life: 1.1 + G.rng() * 0.6 });
    x += cw;
  }
  for (let i = 0; i < 10; i++) G.bubbles.push(bubble(TGT.x + (G.rng() - 0.5) * w, TGT.y + (G.rng() - 0.5) * 16, 1.2 + G.rng() * 2.5, G.rng() * 0.2));
}

/* ---------------- dibuix: eines ---------------- */
const cv = document.getElementById('c'), g = cv.getContext('2d');
let W = 0, H = 0, DPR = 1, S = 1, OX = 0, OY = 0;
function layout() {
  W = innerWidth; H = innerHeight; DPR = Math.min(2, devicePixelRatio || 1);
  cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR);
  S = Math.min(W / 360, H / 640); OX = (W - 360 * S) / 2; OY = (H - 640 * S) / 2;
  VX0 = -OX / S; VX1 = (W - OX) / S; VY0 = -OY / S; VY1 = (H - OY) / S;
}
addEventListener('resize', layout);
function stageT() { g.setTransform(DPR * S, 0, 0, DPR * S, DPR * OX, DPR * OY); }
function screenT() { g.setTransform(DPR, 0, 0, DPR, 0, 0); }
const WORD_SIZE = 31;
function text(s, x, y, size, col, o) {
  o = o || {};
  g.font = `${o.italic ? 'italic ' : ''}${o.w || 500} ${size}px ${o.serif ? SERIF : SANS}`;
  g.textAlign = o.align || 'center'; g.textBaseline = 'middle'; g.fillStyle = col;
  if (o.track) {   // espaiat entre lletres (com el títol de la portada), sense dependre de ctx.letterSpacing
    const sp = size * o.track, ws = [...s].map(ch => g.measureText(ch).width), tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
    let cx = (o.align === 'left' ? x : x - tot / 2); g.textAlign = 'left';
    [...s].forEach((ch, i) => { g.fillText(ch, cx, y); cx += ws[i] + sp; });
    return tot;
  }
  g.fillText(s, x, y);
}
function ring(x, y, rx, ry, col, lw, a0, a1) { g.beginPath(); g.ellipse(x, y, rx, ry, 0, a0 == null ? 0 : a0, a1 == null ? TAU : a1); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); }
function glow(x, y, r, col, a) { const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rgba(col, a)); gr.addColorStop(1, rgba(col, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, 2 * r, 2 * r); }

/* ---------------- la pujada: profunditat i velocitat ----------------
   G.S és quant ha pujat (píxels de «món»). Segueix la profunditat que toca segons la cançó (40 m → 0 m)
   i cada aleta encertada hi afegeix una empenta; mai no torna enrere. */
const PXM = 420, T_TOP = T_WHITE1 - 3;              // píxels de món per metre · quan arriba a 0 m
function depthGoal(t) { return t < T_UP ? 40 : 40 * (1 - clamp((t - T_UP) / (T_TOP - T_UP), 0, 1)); }
function depthAt() { return clamp(40 - G.S / PXM, 0, 40); }
function riseSpeed() { return G.vs; }
function advance(st, dt) {
  const goal = (40 - depthGoal(st)) * PXM, nominal = st < T_UP ? 0 : 40 * PXM / (T_TOP - T_UP);
  let v = st < T_UP ? -5 : clamp(nominal + (goal - G.S) * 0.5, 10, 420);
  if (G.holding && G.holding.c.g === 'a') v += 70;          // planeja amb els braços amunt
  G.vs = v + G.boost * 150; G.S += dt * G.vs; G.boost *= Math.exp(-dt * 2.4);
}
function whiteAmt(t) { return ease((t - T_WHITE0) / (T_WHITE1 - T_WHITE0)); }
function mixHex(a, b, u) { const pa = [1, 3, 5].map(i => parseInt(a.substr(i, 2), 16)), pb = [1, 3, 5].map(i => parseInt(b.substr(i, 2), 16)); return '#' + pa.map((v, i) => Math.round(v + (pb[i] - v) * u).toString(16).padStart(2, '0')).join(''); }
function ramp(stops, u) { u = clamp(u, 0, 1) * (stops.length - 1); const i = Math.min(stops.length - 2, Math.floor(u)); return mixHex(stops[i], stops[i + 1], u - i); }
const TOP = ['#0d3758', '#0f4166', '#17608a', '#3f95ba', '#9fd8e8'], BOT = ['#020c18', '#03142a', '#062641', '#0d4566', '#2a7fa6'];
const MID = ['#07233d', '#082a47', '#0f4266', '#1f6a90', '#5aaccb'];
let VX0 = 0, VX1 = 360, VY0 = 0, VY1 = 640;          // part visible de l'escenari (en coordenades 360×640)
function hash(n) { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }

/* ---------- aigua, llum de la superfície i càustiques ---------- */
let CAUS = null;
function makeCaustics() {   // textura de reflexos de la superfície (una vegada)
  CAUS = document.createElement('canvas'); CAUS.width = CAUS.height = 256;
  const q = CAUS.getContext('2d'), r = mulberry(21);
  q.strokeStyle = 'rgba(255,255,255,0.55)'; q.lineCap = 'round'; q.shadowColor = '#fff'; q.shadowBlur = 5;
  for (let i = 0; i < 70; i++) {
    const x = r() * 256, y = r() * 256, a = r() * TAU, l = 14 + r() * 30;
    q.lineWidth = 1 + r() * 2.2;
    for (const dx of [-256, 0, 256]) for (const dy of [-256, 0, 256]) {
      q.beginPath(); q.moveTo(x + dx, y + dy);
      q.quadraticCurveTo(x + dx + Math.cos(a + 1) * l, y + dy + Math.sin(a + 1) * l, x + dx + Math.cos(a) * l * 1.6, y + dy + Math.sin(a) * l * 1.6); q.stroke();
    }
  }
}
function drawSea(t) {
  screenT();
  const q = 1 - depthAt() / 40;
  const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, ramp(TOP, q)); gr.addColorStop(0.55, ramp(MID, q)); gr.addColorStop(1, ramp(BOT, q));
  g.fillStyle = gr; g.fillRect(0, 0, W, H);
  // claror de la superfície (creix a mesura que puja) i, a prop de dalt, la «finestra» de llum
  const sg = g.createRadialGradient(W * 0.52, -H * 0.18, 0, W * 0.52, -H * 0.18, H * (0.7 + 0.25 * q));
  sg.addColorStop(0, `rgba(215,242,250,${(0.12 + 0.45 * q * q).toFixed(3)})`); sg.addColorStop(1, 'rgba(215,242,250,0)');
  g.fillStyle = sg; g.fillRect(0, 0, W, H);
  // raigs de llum que es mouen a poc a poc
  g.save(); g.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 6; i++) {
    const x0 = W * (0.12 + i * 0.16) + Math.sin(t * 0.11 + i * 1.7) * W * 0.06, sp = W * (0.03 + 0.025 * (0.5 + 0.5 * Math.sin(t * 0.19 + i * 2.3)));
    const a = (0.022 + 0.07 * q) * (0.5 + 0.5 * Math.sin(t * 0.31 + i * 1.3));
    const rg = g.createLinearGradient(0, 0, 0, H * 0.9); rg.addColorStop(0, `rgba(205,238,250,${a.toFixed(3)})`); rg.addColorStop(1, 'rgba(205,238,250,0)');
    g.fillStyle = rg; g.beginPath(); g.moveTo(x0 - sp * 0.4, 0); g.lineTo(x0 + sp * 0.4, 0); g.lineTo(x0 + sp * 2.6 - W * 0.14, H * 0.9); g.lineTo(x0 - sp * 1.8 - W * 0.14, H * 0.9); g.fill();
  }
  // càustiques: el dibuix de llum de la superfície, quan ja és a prop (menys de ~14 m)
  const ca = clamp((q - 0.62) / 0.38, 0, 1);
  if (ca > 0 && CAUS) {
    const pat = g.createPattern(CAUS, 'repeat');
    for (let k = 0; k < 2; k++) {
      const m = new DOMMatrix().translate((k ? -t * 9 : t * 13) % 256, (k ? t * 6 : -t * 4) % 256).scale(k ? 1.35 : 1);
      if (pat.setTransform) pat.setTransform(m);
      g.fillStyle = pat;
      for (let b = 0; b < 8; b++) { g.globalAlpha = 0.11 * ca * (1 - b / 8); g.fillRect(0, b * H * 0.06, W, H * 0.06 + 1); }
    }
    g.globalAlpha = 1;
  }
  g.restore();
}

/* ---------- parets de roca amb algues (dues capes, a diferent velocitat) ---------- */
function wallD(wy, sd) { return 44 * Math.sin(wy * 0.0019 + sd) + 26 * Math.sin(wy * 0.0047 + sd * 2.1) + 12 * Math.sin(wy * 0.0131 + sd * 3.7) + 5 * Math.sin(wy * 0.034 + sd); }
function drawWall(side, par, inset, col, sd, kelp, t) {
  const off = G.S * par, base = side < 0 ? Math.max(VX0, -70) : Math.min(VX1, 430), edge = side < 0 ? VX0 - 20 : VX1 + 20;
  g.beginPath(); g.moveTo(edge, VY0 - 10);
  for (let y = VY0 - 10; y <= VY1 + 18; y += 8) g.lineTo(base - side * (inset + wallD(y - off, sd)), y);
  g.lineTo(edge, VY1 + 18); g.closePath(); g.fillStyle = col; g.fill();
  if (!kelp) return;
  // algues que creixen cap a la llum i es mouen amb l'aigua
  const cell = 190, n0 = Math.floor((VY0 - off - 160) / cell), n1 = Math.floor((VY1 - off + 40) / cell);
  g.strokeStyle = col; g.lineCap = 'round';
  for (let n = n0; n <= n1; n++) {
    const h = hash(n * 3 + (side > 0 ? 1 : 0) + sd); if (h > 0.6) continue;
    const wy = n * cell + hash(n + 7.3) * cell * 0.7, y = wy + off, d = inset + wallD(wy, sd);
    if (d < -6) continue;
    const x = base - side * d, ns = 2 + Math.floor(hash(n + 2.1) * 3);
    for (let j = 0; j < ns; j++) {
      const len = 55 + hash(n * 5 + j) * 85, lean = side * -(8 + j * 9), sw = Math.sin(t * 0.7 + n + j * 0.9) * (10 + len * 0.08);
      const x1 = x + lean * 0.5 + sw * 0.4, y1 = y - len * 0.5, x2 = x + lean + sw, y2 = y - len;
      for (let k = 0; k < 4; k++) {   // tija que s'aprima
        const u0 = k / 4, u1 = (k + 1) / 4, P = u => [(1 - u) * (1 - u) * x + 2 * (1 - u) * u * x1 + u * u * x2, (1 - u) * (1 - u) * y + 2 * (1 - u) * u * y1 + u * u * y2];
        const [ax, ay] = P(u0), [bx, by] = P(u1);
        g.lineWidth = 5.5 - k * 1.2; g.beginPath(); g.moveTo(ax, ay); g.lineTo(bx, by); g.stroke();
      }
    }
  }
}

/* ---------- bancs de peixos (capa del mig) ---------- */
function fish(x, y, sz, dir) {
  g.beginPath(); g.ellipse(x, y, sz, sz * 0.36, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(x - dir * sz * 0.8, y); g.lineTo(x - dir * sz * 1.65, y - sz * 0.5); g.lineTo(x - dir * sz * 1.65, y + sz * 0.5); g.fill();
}
function drawSchools(t, col) {
  const par = 0.5, off = G.S * par, gap = 1500;
  const n0 = Math.floor((VY0 - off - 200) / gap), n1 = Math.floor((VY1 - off + 200) / gap);
  g.fillStyle = col;
  for (let n = n0; n <= n1; n++) {
    const cy = n * gap + 300 + off, dir = hash(n + 0.5) > 0.5 ? 1 : -1, span = VX1 - VX0 + 400;
    const cx = VX0 - 200 + ((((hash(n + 9.1) * span + dir * 15 * t) % span) + span) % span);
    for (let i = 0; i < 26; i++) {
      const a = hash(n * 31 + i) * TAU, r = Math.sqrt(hash(n * 17 + i * 3)) * 42;
      const x = cx + Math.cos(a) * r * 1.6 + Math.sin(t * 1.3 + i) * 4, y = cy + Math.sin(a) * r * 0.7 + Math.cos(t * 1.1 + i * 1.7) * 3;
      fish(x, y, 3.5 + hash(i + n) * 2.5, dir);
    }
  }
}

/* ---------- animals que passen lluny: balena, tortuga, manta, meduses, balena amb la cria ---------- */
function whale(s, t, col) {
  g.fillStyle = col; const fl = Math.sin(t * 0.8) * 0.2;
  g.beginPath(); g.moveTo(165, -2);
  g.bezierCurveTo(158, -24, 110, -36, 50, -34); g.bezierCurveTo(0, -32, -60, -24, -105, -12);
  g.bezierCurveTo(-125, -7, -140, -5, -150, -4); g.lineTo(-150, 5);
  g.bezierCurveTo(-120, 8, -80, 24, -20, 30); g.bezierCurveTo(50, 36, 120, 28, 152, 15); g.bezierCurveTo(166, 9, 170, 4, 165, -2);
  g.closePath(); g.fill();
  g.beginPath(); g.moveTo(-56, -21); g.quadraticCurveTo(-66, -33, -80, -18); g.closePath(); g.fill();          // aleta dorsal
  g.save(); g.translate(78, 18); g.rotate(0.15 + Math.sin(t * 0.55) * 0.1);                                     // aleta pectoral, llarga
  g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-12, 26, -48, 52, -90, 60); g.bezierCurveTo(-58, 44, -26, 22, -12, -2); g.closePath(); g.fill(); g.restore();
  g.save(); g.translate(-150, 0); g.rotate(fl);                                                                  // cua
  g.beginPath(); g.moveTo(4, -4); g.bezierCurveTo(-10, -10, -30, -30, -48, -31); g.bezierCurveTo(-37, -18, -30, -6, -22, 0);
  g.bezierCurveTo(-30, 6, -37, 18, -48, 31); g.bezierCurveTo(-30, 30, -10, 10, 4, 5); g.closePath(); g.fill(); g.restore();
}
function turtle(t, col) {
  g.fillStyle = col; const st = Math.sin(t * 1.5);
  for (const sd of [-1, 1]) {
    g.save(); g.translate(14, sd * 13); g.rotate(sd * (0.35 + 0.4 * st));
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-4, sd * 18, -22, sd * 40, -44, sd * 50); g.bezierCurveTo(-26, sd * 30, -10, sd * 14, 8, sd * 2); g.closePath(); g.fill(); g.restore();
    g.save(); g.translate(-27, sd * 12); g.rotate(sd * (0.4 - 0.2 * st)); g.beginPath(); g.ellipse(-7, sd * 5, 10, 5, sd * 0.6, 0, TAU); g.fill(); g.restore();
  }
  g.beginPath(); g.ellipse(0, 0, 34, 25, 0, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(41, 0, 11, 8, 0, 0, TAU); g.fill();
  g.beginPath(); g.moveTo(-31, -3); g.lineTo(-44, 0); g.lineTo(-31, 3); g.fill();
}
function manta(t, col) {
  g.fillStyle = col; const f = Math.sin(t * 1.2), ty = 72 * (0.86 + 0.14 * f), tx = -8 - 10 * f;
  g.beginPath(); g.moveTo(30, -8);
  g.bezierCurveTo(22, -30, 2, -ty * 0.82, tx, -ty); g.bezierCurveTo(-6, -ty * 0.5, -18, -18, -28, -4); g.lineTo(-28, 4);
  g.bezierCurveTo(-18, 18, -6, ty * 0.5, tx, ty); g.bezierCurveTo(2, ty * 0.82, 22, 30, 30, 8);
  g.quadraticCurveTo(42, 12, 40, 3); g.lineTo(33, 2); g.lineTo(33, -2); g.lineTo(40, -3); g.quadraticCurveTo(42, -12, 30, -8);
  g.closePath(); g.fill();
  g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-28, 0); g.quadraticCurveTo(-60, Math.sin(t * 2) * 7, -95, 2); g.stroke();
}
function jelly(t, a) {
  const p = Math.sin(t * 2.1), w = 15 * (1 + 0.08 * p), h = 12 * (1 - 0.1 * p);
  glow(0, 0, 46, '#bfe8ff', 0.16 * a);
  g.fillStyle = `rgba(205,236,255,${(0.42 * a).toFixed(3)})`;
  g.beginPath(); g.ellipse(0, 0, w, h, 0, Math.PI, TAU); g.quadraticCurveTo(0, 5 - 3 * p, -w, 0); g.fill();
  g.strokeStyle = `rgba(205,236,255,${(0.28 * a).toFixed(3)})`; g.lineWidth = 1.1;
  for (let i = 0; i < 5; i++) {
    const x0 = -w * 0.7 + i * w * 0.35; g.beginPath(); g.moveTo(x0, 1);
    for (let k = 1; k <= 6; k++) g.lineTo(x0 + Math.sin(t * 1.7 + i + k * 0.9) * 3, 1 + k * 8);
    g.stroke();
  }
}
const ANIMALS = [
  { k: 'balena', t0: 1, dur: 32, x0: 520, x1: -230, y0: 520, y1: 490, s: 0.62, a: 0.85 },          // intro: «Blau infinit»
  { k: 'tortuga', t0: 55, dur: 26, x0: -90, x1: 450, y0: 360, y1: 330, s: 0.55, a: 0.55 },
  { k: 'manta', t0: 88, dur: 20, x0: 440, x1: -110, y0: 560, y1: 300, s: 0.75, a: 0.5 },
  { k: 'meduses', t0: 107, dur: 26, x0: 0, x1: 0, y0: 700, y1: 240, s: 1, a: 1 },                  // tram tranquil (1:51–2:05)
  { k: 'balena', t0: 150, dur: 36, x0: -260, x1: 600, y0: 470, y1: 430, s: 0.9, a: 0.42 },
  { k: 'cria', t0: 190, dur: 38, x0: 560, x1: -250, y0: 400, y1: 360, s: 0.7, a: 0.45 },          // «moments de felicitat»
  { k: 'tortuga', t0: 236, dur: 24, x0: 450, x1: -90, y0: 300, y1: 250, s: 0.6, a: 0.45 },
  { k: 'manta', t0: 255, dur: 18, x0: -110, x1: 460, y0: 520, y1: 330, s: 0.6, a: 0.38 }];
function drawAnimals(t, col0, rim) {
  for (const A of ANIMALS) {
    const u = (t - A.t0) / A.dur; if (u <= 0 || u >= 1) continue;
    const fade = Math.min(1, u * 6, (1 - u) * 6), dir = A.x1 > A.x0 ? 1 : -1;
    const x = lerp(A.x0, A.x1, u), y = lerp(A.y0, A.y1, u) + Math.sin(t * 0.4 + A.t0) * 6;
    g.save(); g.globalAlpha = A.a * fade;
    if (A.k !== 'meduses') {   // primer la vora il·luminada des de dalt, després la silueta
      for (const [col, oy] of [[rim, -1.6 / A.s], [col0, 0]]) { g.save(); drawAnimal(A, x, y + oy * A.s, dir, t, col); g.restore(); }
      g.restore(); continue;
    }
    if (A.k === 'meduses') {
      for (let i = 0; i < 6; i++) { g.save(); g.translate(40 + hash(i) * 280, y + hash(i + 4) * 260 - 60 + Math.sin(t * 0.5 + i) * 8); g.scale(0.6 + hash(i + 9) * 0.6, 0.6 + hash(i + 9) * 0.6); jelly(t + i, fade); g.restore(); }
    }
    g.restore();
  }
}
function drawAnimal(A, x, y, dir, t, col) {
  if (A.k === 'manta') { g.translate(x, y); g.rotate(Math.atan2(A.y1 - A.y0, A.x1 - A.x0)); g.scale(A.s, A.s); manta(t, col); }
  else if (A.k === 'tortuga') { g.translate(x, y); g.scale(A.s * dir, A.s); g.rotate(Math.sin(t * 0.5) * 0.06); turtle(t, col); }
  else {
    g.translate(x, y); g.scale(A.s * dir, A.s); g.rotate(Math.sin(t * 0.3) * 0.04); whale(A.s, t, col);
    if (A.k === 'cria') { g.translate(-40, 62); g.scale(0.42, 0.42); g.rotate(Math.sin(t * 0.35 + 1) * 0.06); whale(1, t + 0.7, col); }
  }
}

/* ---------- la corda guia de l'apnea, amb una marca a cada metre ---------- */
function drawRope(t, col) {
  const x0 = 134, chest = DIVER.y - 70 * SC, d = depthAt();
  g.strokeStyle = rgba(col, 0.32); g.lineWidth = 1.6; g.beginPath();
  for (let y = VY0 - 10; y <= VY1 + 10; y += 16) { const x = x0 + Math.sin((y - G.S) * 0.004 + t * 0.4) * 2.5; y === VY0 - 10 ? g.moveTo(x, y) : g.lineTo(x, y); }
  g.stroke();
  const m0 = Math.ceil(d - (chest - VY0) / PXM) - 1, m1 = Math.floor(d + (VY1 - chest) / PXM) + 1;
  for (let m = Math.max(0, m0); m <= Math.min(45, m1); m++) {
    const y = chest + (m - d) * PXM, x = x0 + Math.sin((y - G.S) * 0.004 + t * 0.4) * 2.5;
    if (m % 5) { g.fillStyle = rgba(col, 0.45); g.fillRect(x - 4, y - 1.5, 8, 3); }
    else { g.fillStyle = rgba(col, 0.6); g.fillRect(x - 6, y - 7, 12, 14); text(m + ' m', x - 10, y, 11, rgba(col, 0.75), { align: 'right', w: 500 }); }
  }
}

/* ---------- partícules en suspensió (tres capes) ---------- */
function drawSnow(t, near) {
  const sp = riseSpeed(), hh = VY1 - VY0, ww = VX1 - VX0 + 20;
  const LAY = near ? [[1.9, 3.2, 0.10]] : [[0.3, 0.8, 0.16], [0.6, 1.2, 0.22], [1.15, 1.8, 0.2]];
  const n = near ? 14 : 90;
  for (let i = 0; i < n; i++) {
    const [layer, sz, al] = LAY[i % LAY.length], x = VX0 - 10 + (((i * 97.31 + Math.sin(t * 0.2 + i) * 6) % ww) + ww) % ww;
    const y = VY0 + (((i * 131.7 + (near ? 50 : 0) + G.S * layer) % hh) + hh) % hh;
    const len = clamp(Math.max(0, sp) * layer * 0.07, 0, near ? 40 : 26);
    g.fillStyle = `rgba(205,228,242,${al.toFixed(3)})`;
    if (near) { g.beginPath(); g.ellipse(x, y - len / 2, sz, sz + len / 2, 0, 0, TAU); g.fill(); }
    else g.fillRect(x, y - len, sz, sz + len);
  }
}

/* ---------- tot el fons, de lluny a prop ---------- */
function drawWorld(t) {
  drawSea(t);
  stageT();
  const q = 1 - depthAt() / 40, water = ramp(MID, q);
  drawAnimals(t, mixHex(water, '#000000', 0.45), mixHex(water, '#cfeaf5', 0.35));
  drawWall(-1, 0.22, -8, mixHex(water, '#000000', 0.28), 0.0, false, t);
  drawWall(1, 0.22, -8, mixHex(water, '#000000', 0.28), 5.3, false, t);
  drawSchools(t, rgba(mixHex(water, '#000000', 0.5), 0.75));
  drawWall(-1, 0.62, -36, mixHex(water, '#010a12', 0.62), 2.2, true, t);
  drawWall(1, 0.62, -36, mixHex(water, '#010a12', 0.62), 7.9, true, t);
  drawSnow(t, false);
  drawRope(t, '#e8dcc4');
}
function drawVignette() {
  screenT();
  const vg = g.createRadialGradient(W / 2, H * 0.46, Math.min(W, H) * 0.32, W / 2, H * 0.46, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(0,6,14,0)'); vg.addColorStop(1, 'rgba(0,6,14,0.5)');
  g.fillStyle = vg; g.fillRect(0, 0, W, H); stageT();
}

/* ---------------- el submarinista (silueta, com a la portada) ---------------- */
function limb(x1, y1, w1, x2, y2, w2) {   // segment afuat amb juntes arrodonides
  const a = Math.atan2(y2 - y1, x2 - x1), nx = -Math.sin(a), ny = Math.cos(a);
  g.beginPath();
  g.moveTo(x1 + nx * w1 / 2, y1 + ny * w1 / 2); g.lineTo(x2 + nx * w2 / 2, y2 + ny * w2 / 2);
  g.lineTo(x2 - nx * w2 / 2, y2 - ny * w2 / 2); g.lineTo(x1 - nx * w1 / 2, y1 - ny * w1 / 2); g.closePath(); g.fill();
  g.beginPath(); g.arc(x1, y1, w1 / 2, 0, TAU); g.arc(x2, y2, w2 / 2, 0, TAU); g.fill();
}
function fin(x, y, ang, len, w0, w1) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(-w0 / 2, -2); g.lineTo(w0 / 2, -2);
  g.quadraticCurveTo(w1 * 0.55, len * 0.55, w1 / 2, len); g.quadraticCurveTo(0, len + 4, -w1 / 2, len);
  g.quadraticCurveTo(-w1 * 0.55, len * 0.55, -w0 / 2, -2); g.fill(); g.restore();
}
function diverShape(t, pose) {
  // cames: batuda alterna, al ritme de la cançó (un cicle cada dos temps). Vist de cara: la cama que torna enrere
  // plega el genoll i l'aleta s'escurça; la que empeny s'estira. A cada aleta forta, totes dues s'allarguen: empenta
  const k = pose.kick, gl = pose.glide, AMP = gl ? 0 : pose.swim, ph = Math.PI * pose.beat;
  for (const sd of [-1, 1]) {
    const sn = Math.sin(ph + (sd > 0 ? Math.PI : 0)), u = AMP * (0.5 + 0.5 * sn);   // u: 0 = cama estirada, 1 = genoll plegat
    const kx = sd * ((gl ? 8 : 10) + 2.5 * u), ky = 50 - 9 * u;
    const ax = sd * ((gl ? 7 : 11.5) + 2 * u + k * 1.5), ay = ky + 52 * (1 - 0.32 * u);
    limb(sd * 7.5, 0, 14.5, kx, ky, 9.5); limb(kx, ky, 9.5, ax, ay, 5.8);
    fin(ax, ay - 5, sd * ((gl ? 0.01 : 0.06) + 0.12 * AMP * sn + 0.13 * k), 82 * (1 - 0.4 * u) * (1 + 0.24 * k), 8.5, 21 * (1 + 0.12 * k));
  }
  // tors (espatlles caigudes, cintura estreta)
  g.beginPath();
  g.moveTo(-5, -99); g.quadraticCurveTo(-13, -97, -18, -90); g.quadraticCurveTo(-21, -84, -16.5, -73);
  g.quadraticCurveTo(-15, -54, -12.5, -40); g.quadraticCurveTo(-11.5, -24, -14, -10); g.lineTo(-11.5, 4);
  g.lineTo(11.5, 4); g.lineTo(14, -10); g.quadraticCurveTo(11.5, -24, 12.5, -40);
  g.quadraticCurveTo(15, -54, 16.5, -73); g.quadraticCurveTo(21, -84, 18, -90); g.quadraticCurveTo(13, -97, 5, -99); g.closePath(); g.fill();
  // braços
  const A = pose.arms;
  for (const sd of [-1, 1]) {
    const sx = sd * 16, sy = -86;
    let ex, ey, wx, wy;
    if (A === 'up') { ex = sd * 11; ey = -126; wx = sd * 4.5; wy = -160; }
    else { const sw = Math.sin(t * 1.1 + sd) * 1.5; ex = sd * (22.5 + sw); ey = -52; wx = sd * (25 + sw * 1.6); wy = -19; }
    limb(sx, sy, 10, ex, ey, 7); limb(ex, ey, 7, wx, wy, 5);
    const ha = Math.atan2(wy - ey, wx - ex) - Math.PI / 2;
    g.beginPath(); g.ellipse(wx + Math.cos(ha + Math.PI / 2) * 5, wy + Math.sin(ha + Math.PI / 2) * 5, 3, 6, ha, 0, TAU); g.fill();
  }
  // coll i cap, mirant amunt
  limb(0, -96, 10, 0.8, -108, 9);
  g.beginPath(); g.ellipse(1, -120, 10.2, 12.4, -0.22, 0, TAU); g.fill();
  g.beginPath(); g.ellipse(3.5, -111.5, 6, 4, -0.5, 0, TAU); g.fill();   // barbeta
}
function drawDiver(t, pose) {
  const bob = Math.sin(t * 1.25) * 2.5 - pose.surge * 20 - (pose.glide ? 8 : 0);
  stageT();
  glow(DIVER.x, DIVER.y - 20, 190, '#4a8fbd', 0.13 + 0.05 * (1 - depthAt(t) / 40));   // claror darrere seu, perquè la silueta es llegeixi
  g.save(); g.translate(DIVER.x, DIVER.y + bob); g.scale(SC, SC);
  // vora de llum (ve de dalt) i després la silueta
  g.save(); g.translate(-0.6, -1.6); g.fillStyle = `rgba(150,205,230,${(0.20 + 0.25 * (1 - depthAt(t) / 40)).toFixed(3)})`; diverShape(t, pose); g.restore();
  g.fillStyle = BODY; diverShape(t, pose);
  // l'alarma del rellotge de busseig
  if (t > T_ALARM && t < T_UP - 0.3 && pose.arms !== 'up') { const kb = beatAt(t), u = kb - Math.floor(kb); glow(25.5, -13, 10, '#ffb36b', 0.9 * Math.exp(-u * 5)); }
  g.restore();
  return bob;
}

/* ---------------- llums guardades (records i «t'estimo») ---------------- */
function lightPos(L, t) {
  const a = L.i * 2.39996 + t * 0.22, rx = 86 + whiteAmt(t) * 60, ry = 24;
  return { x: DIVER.x + Math.cos(a) * rx, y: DIVER.y - 40 + Math.sin(a) * ry - whiteAmt(t) * 120, front: Math.sin(a) > 0 };
}
function drawLights(t, front) {
  stageT();
  for (const L of G.lights) {
    const p = lightPos(L, t), u = ease((t - L.t0) / 0.8);
    if (u >= 1 && p.front !== front) continue;
    if (u < 1 && !front) continue;
    const x = lerp(L.x0, p.x, u), y = lerp(L.y0, p.y, u) - Math.sin(u * Math.PI) * 30;
    const r = (L.big ? 3.4 : 2.4) * (p.front ? 1 : 0.75), a = p.front || u < 1 ? 1 : 0.55;
    const tw = 0.85 + 0.15 * Math.sin(t * 2.3 + L.i);
    glow(x, y, r * 6, WARM, 0.35 * a * tw); g.fillStyle = rgba('#fff8e6', a); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill();
  }
}

/* ---------------- objectes de cada senyal ---------------- */
function cuePulse(c, t) { let v = 0; for (const ct of c.ct) { const d = t - ct; if (d >= -0.02 && d < 0.35) v = Math.max(v, 1 - d / 0.35); } return v; }
function ok(r) { return r.res === 'p' || r.res === 'b'; }
function drawRegret(c, t) {   // un penediment baixa i es queda davant seu
  const r = c.resp, pu = cuePulse(c, t);
  if (c.hold) return drawTestimo(c, t, pu);
  let y = lerp(-40, TGT.y, ease((t - c.w0) / (c.ct[0] - c.w0))), a = clamp((t - c.w0) / 0.5, 0, 1);
  if (r.res === 'm') { const u = (t - r.tj) / 1.4; y = TGT.y + u * u * 330; a *= 1 - u; }
  if (ok(r)) return;   // ja s'ha desfet en lletres
  if (a <= 0) return;
  g.save(); g.globalAlpha = a;
  text(c.lab, TGT.x, y, WORD_SIZE * (1 + 0.05 * pu), r.res === 'm' ? '#7f93a3' : rgba(COLD, 0.82 + 0.18 * pu), { serif: true, italic: true, w: 600 });
  g.restore();
}
function drawTestimo(c, t, pu) {   // «t'estimo»: neix d'ell i puja
  const r = c.resp; let y = lerp(DIVER.y - 110, TGT.y, ease((t - c.w0) / (c.ct[0] - c.w0))), a = clamp((t - c.w0) / 0.6, 0, 1);
  if (r.done && !r.short) a *= 1 - clamp((t - r.tEnd) / 0.6, 0, 1);
  if (r.res === 'm' || r.short) a *= 1 - clamp((t - (r.short ? r.tEnd : r.tj)) / 1.2, 0, 1) * 0.8;
  if (a <= 0.01) return;
  const holding = G.holding === r, hu = holding ? clamp((t - r.t) / (r.tEnd - r.t), 0, 1) : (r.done && !r.short ? 1 : 0);
  g.save(); g.globalAlpha = a;
  glow(TGT.x, y, 70 + 40 * hu, WARM, 0.10 + 0.25 * hu + 0.1 * pu);
  text(c.lab, TGT.x, y, WORD_SIZE * (1 + 0.05 * pu + 0.12 * hu), WARM, { serif: true, italic: true, w: 600 });
  g.restore();
}
function drawMemory(c, t) {   // un record: una llum càlida que s'acosta; el nom només surt quan és al centre
  const r = c.resp, pu = cuePulse(c, t);
  const labA = clamp((t - c.ct[0] - 0.08) / 0.25, 0, 1);   // el nom surt quan l'anterior ja s'ha resolt
  if (c.kept != null && t - c.kept > 0.02) {   // ja vola cap a ell: el nom puja i s'esvaeix de pressa
    const u = (t - c.kept) / 0.22; if (u < 1) { g.save(); g.globalAlpha = 1 - u; text(c.lab, TGT.x, TGT.y - 42 - u * 10, 23, WARM, { serif: true, italic: true, w: 600 }); g.restore(); }
    return;
  }
  // s'acosta fins a un costat i espera; quan comença el seu 1, 2 (l'anterior ja resolt), entra al centre
  const e1 = ease((t - c.w0) / (c.ct[0] - c.w0)), e2 = ease((t - c.ct[0]) / 0.3), wx = TGT.x + c.side * 88;
  let x = e2 > 0 ? lerp(wx, TGT.x, e2) : lerp(TGT.x + c.side * 230, wx, e1), y = lerp(TGT.y + 30, TGT.y, e1) + Math.sin(t * 1.7 + c.i) * 3, a = clamp((t - c.w0) / 0.5, 0, 1), la = labA;
  if (r.res === 'm' || (r.short && c.kept == null)) { const u = (t - r.tj) / 1.2; x += c.side * u * 120; y -= u * 90; a *= 1 - u; la *= 1 - clamp(u * 2.5, 0, 1); }
  if (a <= 0) return;
  const holding = G.holding === r, hu = holding ? clamp((t - r.t) / (r.tEnd - r.t), 0, 1) : 0;
  g.save(); g.globalAlpha = a;
  glow(x, y, 34 + 26 * pu + 40 * hu, WARM, 0.32 + 0.25 * pu + 0.3 * hu);
  g.fillStyle = '#fff8e6'; g.beginPath(); g.arc(x, y, 6 + 2 * pu + 5 * hu, 0, TAU); g.fill();
  if (la > 0) { g.globalAlpha = a * la; text(c.lab, TGT.x, TGT.y - 42, 23, rgba(WARM, 0.92), { serif: true, italic: true, w: 600 }); }
  g.restore();
}
function drawAletaLabel(c, t, col) {   // «cap amunt», «ara i aquí», «cap a la llum» (per sobre de la llum blanca)
  if (!c.lab) return;
  const r = c.resp, a = clamp((t - c.w0) / 0.6, 0, 1) * (1 - clamp((t - c.w1 + 0.3) / 0.8, 0, 1));
  if (a <= 0) return;
  g.save(); g.globalAlpha = a * (r.res === 'm' ? 0.45 : 1);
  text(c.lab, TGT.x, 150, WORD_SIZE, col, { serif: true, italic: true, w: 600 });
  g.restore();
}

/* ---------------- avís i resposta: anell, fila «1 2 ○» i indicacions ---------------- */
function targetOf(c) {
  if (c.g === 'a') return { x: FINS.x, y: FINS.y, rx: 30, ry: 30, ex: 28 };
  if (c.g === 'm') return { x: TGT.x, y: TGT.y, rx: 30, ry: 30 };
  g.font = `600 italic ${WORD_SIZE}px ${SERIF}`; const w = g.measureText(c.lab || 'no').width;
  return { x: TGT.x, y: TGT.y, rx: w / 2 + 20, ry: 27 };
}
function cueCol(c, ui) { const ink = ui.white > 0.45; return c.hold ? (ink ? RED_INK : RED) : (ink ? GREEN_INK : GREEN); }
function drawRing(c, t, ui) {
  const r = c.resp, T = targetOf(c), END = r.hold ? r.tEnd : r.t;
  if (t < c.ct[0] - 0.05 || t > END + 0.7) return;
  const col = ui.col, warmCol = cueCol(c, ui);
  const extra = T.ex || 40, pu = cuePulse(c, t);
  if (t < r.t + 0.02 && !r.res) {
    const u = t < c.ct[1] ? 0 : clamp((t - c.ct[1]) / (r.t - c.ct[1]), 0, 1);
    const a = (t < c.ct[1] ? 0.35 : 0.45 + 0.55 * u) + 0.35 * pu;
    ring(T.x, T.y, T.rx + extra * (1 - u), T.ry + extra * (1 - u), rgba(warmCol, a), 1.6 + 1.2 * u);
    return;
  }
  // després del cop
  const tj = r.tj || r.t;
  if (r.res === 'm') { const u = (t - tj) / 0.5; if (u < 1) ring(T.x, T.y, T.rx, T.ry, rgba(col, 0.35 * (1 - u)), 1.2); return; }
  if (!ok(r)) return;
  if (r.hold) {
    const holding = G.holding === r, hu = clamp((t - r.t) / (r.tEnd - r.t), 0, 1), fin = r.done ? clamp((t - r.tEnd) / 0.6, 0, 1) : 0;
    if (r.short) { const u = (t - r.tEnd) / 0.6; if (u < 1) ring(T.x, T.y, T.rx, T.ry, rgba(col, 0.3 * (1 - u)), 1.2); return; }
    const a = 1 - fin;
    ring(T.x, T.y, T.rx, T.ry, rgba(warmCol, 0.28 * a), 3);
    ring(T.x, T.y, T.rx, T.ry, rgba(warmCol, a), 3, -Math.PI / 2, -Math.PI / 2 + TAU * (holding || r.done ? hu : 0.001));
    if (fin > 0) ring(T.x, T.y, T.rx + fin * 30, T.ry + fin * 30, rgba(warmCol, 0.6 * (1 - fin)), 1.5);
    return;
  }
  const u = (t - tj) / 0.55; if (u < 1) ring(T.x, T.y, T.rx + u * 26, T.ry + u * 26, rgba(warmCol, (1 - u) * 0.95), 2.2 * (1 - u) + 0.6);
}
function drawRow(c, t, ui) {
  const r = c.resp, END = r.hold ? r.tEnd : r.t;
  const a = clamp((t - c.w0) / 0.4, 0, 1) * (1 - clamp((t - END - 0.25) / 0.4, 0, 1));
  if (a <= 0) return;
  const side = c.g === 'a', y = side ? FINS.y : 96, cx = side ? 292 : 180, col = ui.col, cc = cueCol(c, ui);   // aletes: al costat de l'anell
  g.save(); g.globalAlpha = a;
  ['1', '2'].forEach((s, i) => {
    const on = t >= c.ct[i] - 0.02, d = t - c.ct[i], pop = on && d < 0.25 ? 1 - d / 0.25 : 0;
    text(s, cx + (i - 1) * 30, y, 16 + pop * 5, rgba(col, on ? 0.95 : 0.28), { w: 500 });
  });
  const x = cx + 30, hit = ok(r), done = r.res && r.res !== 'skip';
  g.beginPath(); g.arc(x, y, 7.5, 0, TAU);
  if (hit) { g.fillStyle = rgba(cc, 0.95); g.fill(); }
  else { g.strokeStyle = done ? rgba(col, 0.25) : rgba(cc, 0.6 + 0.4 * clamp((t - c.ct[1]) / (r.t - c.ct[1]), 0, 1)); g.lineWidth = 2; g.stroke(); }
  if (r.hold && hit && !r.short) { const hu = clamp((t - r.t) / (r.tEnd - r.t), 0, 1); ring(x, y, 12, 12, rgba(cc, 0.9), 1.5, -Math.PI / 2, -Math.PI / 2 + TAU * hu); }
  g.restore();
}
function hintFor(c, t) {
  if (!c) return t < 30 ? "Quan l'anell es tanqui, toca la pantalla" : '';
  const r = c.resp;
  if (r.hold) return G.holding === r ? 'Mantén…' : r.done ? '' : 'Anell vermell: al tercer, toca i mantén premut';
  if (c.i < 3) return 'Anell verd: 1, 2… i al tercer, toca';
  return { a: '1, 2… i toca: una aleta', n: '1, 2… i toca: digues que no', m: '1, 2… i toca: guarda el record' }[c.g];
}
function curCue(t) {   // la senyal que encara espera (o que s'acaba de resoldre)
  for (const c of CUES) { if (c.w0 > t) break; const end = (c.hold ? c.tEnd : c.tR) + 0.25; if (t <= end) return c; }
  return null;
}

/* ---------------- textos fixos: cartells, número de minuts, profunditat ---------------- */
function drawCards(t) {
  for (let i = 0; i < SCENES.length; i++) {
    const s = SCENES[i]; if (!s.title) continue;
    const d = t - s.t;
    if (/^QUED/.test(s.title)) {   // la tornada: el número de minuts, gran i quiet, mentre dura
      const end = i + 1 < SCENES.length ? SCENES[i + 1].t : T_WHITE1;
      const a = clamp(d / 1.2, 0, 1) * (1 - clamp((t - end + 1.5) / 1.5, 0, 1));
      if (a > 0) text(s.title.match(/\d/)[0], 180, 215, 300, rgba(PALE, 0.055 * a), { w: 300 });
      if (d > -0.1 && d < 4.5) { const b = clamp(d / 0.6, 0, 1) * (1 - clamp((d - 3.6) / 0.9, 0, 1)); text(s.title, 180, 112, 19, rgba(PALE, 0.92 * b), { w: 600, track: 0.2 }); }
      continue;
    }
    if (d < -0.1 || d > 4.6) continue;
    let b = clamp(d / 0.7, 0, 1) * (1 - clamp((d - 3.6) / 1, 0, 1));
    const nx = CUES.find(c => c.g !== 'a' && c.w0 >= s.t - 0.01);   // deixa lloc a la fila «1 2 ○» de dalt
    if (nx) b *= 1 - clamp((t - nx.w0 + 0.5) / 0.5, 0, 1);
    text(s.title, 180, 108, 40, rgba(PALE, 0.95 * b), { serif: true, italic: true, w: 600 });
    if (s.sub) text(s.sub, 180, 142, 12.5, rgba(PALE, 0.62 * b), { w: 500 });
  }
}
function drawDepth(t, ui) {
  const d = depthAt(t), x = 344, y0 = 150, y1 = 470, y = lerp(y0, y1, d / 40);
  g.fillStyle = rgba(ui.col, 0.16); g.fillRect(x, y0, 1, y1 - y0);
  for (let m = 0; m <= 40; m += 10) g.fillRect(x - 3, lerp(y0, y1, m / 40), 7, 1);
  g.fillStyle = rgba(ui.col, 0.8); g.fillRect(x - 6, y - 0.75, 13, 1.5);
  text(Math.round(d) + ' m', x - 10, y, 11, rgba(ui.col, 0.7), { align: 'right', w: 500 });
}

/* ---------------- bucle de dibuix ---------------- */
let lastDraw = 0;
function draw(now) {
  const t = G.state === 'play' || G.state === 'pause' || G.state === 'end' ? G.t : now;
  const fdt = clamp(t - lastDraw, 0, 0.1); lastDraw = t;
  const white = whiteAmt(t), ui = { white, col: white > 0.45 ? INK : PALE };
  drawWorld(t);
  stageT(); drawCards(t);
  // el submarinista
  const holdA = G.holding && G.holding.c.g === 'a';
  const kd = t - G.kick, ku = kd / 0.45;
  const surge = kd < 0 ? 0 : kd < 0.16 ? 1 - Math.pow(1 - kd / 0.16, 2) : Math.exp(-(kd - 0.16) * 2.6);
  const pose = { kick: ku >= 0 && ku < 1 ? Math.sin(ku * Math.PI) : 0, surge, arms: holdA ? 'up' : 'side', glide: holdA, beat: beatAt(t), swim: t < T_UP - 1 ? 0.3 : t < T_UP + 1 ? 0.3 + 0.35 * (t - T_UP + 1) : 1 };
  drawLights(t, false);
  drawDiver(t, pose);
  drawLights(t, true);
  // bombolles (com les de la portada)
  for (const b of G.bubbles) {
    const d = t - b.t0; if (d < 0) continue; const u = d / b.life; if (u >= 1) { b.dead = true; continue; }
    b.y += (b.vy + riseSpeed(t)) * fdt;
    const x = b.x + Math.sin(t * 2.6 + b.ph) * 2.5, y = b.y;
    g.strokeStyle = `rgba(205,235,250,${(0.55 * (1 - u)).toFixed(3)})`; g.lineWidth = 0.9; g.beginPath(); g.arc(x, y, b.r, 0, TAU); g.stroke();
    g.fillStyle = `rgba(255,255,255,${(0.6 * (1 - u)).toFixed(3)})`; g.beginPath(); g.arc(x - b.r * 0.35, y - b.r * 0.35, Math.max(0.5, b.r * 0.28), 0, TAU); g.fill();
  }
  G.bubbles = G.bubbles.filter(b => !b.dead);
  // ones d'aigua dels encerts
  for (const q of G.ripples) { const u = (t - q.t0) / 0.9; if (u >= 1 || u < 0) { q.dead = u >= 1; continue; } ring(q.x, q.y, 20 + u * 70, 6 + u * 20, rgba(q.warm ? WARM : PALE, 0.35 * (1 - u)), 1); }
  G.ripples = G.ripples.filter(q => !q.dead);
  // objectes de les senyals (pot haver-n'hi dos a la vegada quan van encadenades)
  for (const c of CUES) {
    if (c.w0 > t) break; if (t > c.w1 + 1.6) continue;
    if (c.g === 'n') drawRegret(c, t); else if (c.g === 'm') drawMemory(c, t);
  }
  // lletres dels penediments desfets, que pugen com bombolles
  for (const L of G.letters) {
    const u = (t - L.t0) / L.life; if (u >= 1) { L.dead = true; continue; } const d = t - L.t0;
    g.save(); g.translate(L.x + L.vx * d, L.y + L.vy * d - 18 * d * d); g.rotate(L.rot * d); g.globalAlpha = (1 - u) * 0.8;
    text(L.ch, 0, 0, WORD_SIZE, COLD, { serif: true, italic: true, w: 600 }); g.restore();
  }
  G.letters = G.letters.filter(L => !L.dead);
  // «no» / «t'estimo» que diu ell
  if (G.say) { const u = (t - G.say.t) / (G.say.warm ? 1.6 : 0.8); if (u < 1) text(G.say.s, DIVER.x + 22, DIVER.y - 112 * SC - u * 14, 22, rgba(G.say.warm ? WARM : PALE, 0.85 * (1 - u)), { serif: true, italic: true, w: 600, align: 'left' }); }
  stageT(); drawSnow(t, true); drawVignette();
  // la llum ho omple tot
  if (white > 0) { screenT(); g.fillStyle = `rgba(255,255,255,${white.toFixed(3)})`; g.fillRect(0, 0, W, H); stageT(); }
  // avís i resposta (per sobre de la llum, perquè s'hi vegi fins al final)
  if (G.state === 'play' || G.state === 'pause') {
    for (const c of CUES) { if (c.w0 > t) break; if (t > c.w1 + 1) continue; drawRing(c, t, ui); if (c.g === 'a') drawAletaLabel(c, t, ui.col); }
    const cur = curCue(t);
    if (cur) drawRow(cur, t, ui);
    if (G.judge) { const u = (t - G.judge.t) / 0.7; if (u < 1) text(G.judge.s, G.judge.top ? 180 : 292, G.judge.top ? 120 : FINS.y + 26, 12, rgba(ui.col, (G.judge.dim ? 0.55 : 0.9) * (1 - u * u)), { w: 500, track: 0.06 }); }
    const h = hintFor(cur, t); if (h) text(h, 180, 64, 13, rgba(ui.col, 0.78), { w: 500 });   // a dalt: el dit no la tapa
    if (t < G.holdUntil) { const n = Math.ceil((G.holdUntil - C.time()) / (beatT(1) - beatT(0))); text(n <= 4 ? String(Math.max(1, n)) : 'Prepara\'t', 180, 205, n <= 4 ? 64 : 30, rgba(ui.col, 0.9), { w: 300 }); }
  }
}

/* ---------------- final ---------------- */
function scoreOf(list) { let tot = 0, pts = 0, perf = 0, hit = 0; for (const r of list) { if (r.res === 'skip') continue; tot++; if (r.res === 'p') { pts += 1; perf++; hit++; } else if (r.res === 'b') { pts += 0.75; hit++; } } return { tot, hit, perf, pct: tot ? pts / tot : 0 }; }
let finalRank = '';
function showEnd() {
  if (G.state === 'end') return;
  G.state = 'end'; C.stop(1.5); C.keepAwake(false);
  const all = scoreOf(RESP);
  const rank = all.tot && all.hit === all.tot && all.pct >= 0.97 ? 'Perfecte' : all.pct >= 0.85 ? 'Molt bé' : all.pct >= 0.65 ? 'Bé' : 'Torna-hi';
  finalRank = rank; $('rank').textContent = rank;
  $('endLine').textContent = { Perfecte: 'Ni un record perdut.', 'Molt bé': 'Has pujat amb força.', 'Bé': 'Ha valgut la pena.', 'Torna-hi': 'Respira i torna-hi.' }[rank];
  const m = scoreOf(RESP.filter(r => r.c.g === 'm')), n = scoreOf(RESP.filter(r => r.c.g === 'n' && !r.hold)), a = scoreOf(RESP.filter(r => r.c.g === 'a'));
  const te = RESP.find(r => r.c.g === 'n' && r.hold), teOk = te && ok(te) && !te.short;
  const lines = [];
  if (m.tot) lines.push(`Has guardat ${m.hit} de ${m.tot} records.`);
  if (n.tot) lines.push(`Has dit que no a ${n.hit} de ${n.tot} penediments${te && te.res !== 'skip' ? (teOk ? ", i has dit «t'estimo»." : '.') : '.'}`);
  if (a.tot) lines.push(`Aletes: ${a.hit} de ${a.tot}.`);
  lines.push(`Perfectes: ${all.perf} de ${all.tot}.`);
  $('games').innerHTML = lines.map(s => `<p>${esc(s)}</p>`).join('');
  show('end');
}

/* ---------------- lletra ---------------- */
let lyrShown = -2, lyrInk = false;
const lineEnd = i => i + 1 < lineT.length ? lineT[i + 1] : lineT[i] + 6;
function updateLyric(t) {
  const el = $('lyric');
  const ink = whiteAmt(t) > 0.45; if (ink !== lyrInk) { lyrInk = ink; el.classList.toggle('ink', ink); document.body.classList.toggle('ink', ink); }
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
  G.auto = $('optAuto').checked || P.demo; G.state = 'play'; lastDraw = from;
  show(null); C.play(from); C.keepAwake(true);
}
function pauseGame() {
  if (G.state !== 'play') return;
  G.state = 'pause'; G.pausedT = Math.max(C.time(), G.holdUntil); C.stop(0.15); C.keepAwake(false);
  if (G.holding) { G.holding = null; }
  $('adjV').textContent = C.ajust + ' ms'; show('pause');
}
function resumeGame() {
  if (G.state !== 'pause') return;
  C.unlock(); G.state = 'play'; G.holdUntil = G.pausedT; show(null);
  C.play(Math.max(0, G.pausedT - 4 * (beatT(1) - beatT(0)))); C.keepAwake(true);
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
    const url = location.href.split(/[?#]/)[0], txt = `He fet «${finalRank}» a «Queden 3 minuts» de U.P. Puja cap a la llum:`;
    try { if (navigator.share) { await navigator.share({ title: 'Queden 3 minuts', text: txt, url }); return; } } catch (e) { return; }
    try { await navigator.clipboard.writeText(txt + ' ' + url); $('btnShare').textContent = 'Enllaç copiat'; } catch (e) {}
  };
  const links = $('endLinks');
  if (LINKS.spotify) { const a = document.createElement('button'); a.className = 'sec'; a.textContent = 'Escolta-la a Spotify'; a.onclick = () => open(LINKS.spotify, '_blank', 'noopener'); links.appendChild(a); }
  if (LINKS.youtube) { const a = document.createElement('button'); a.className = 'sec'; a.textContent = 'Mira-la a YouTube'; a.onclick = () => open(LINKS.youtube, '_blank', 'noopener'); links.appendChild(a); }
  C.setFx(false);
  const ly = v => { G.showLyr = v; C.store.set('queden3.lyr', v); $('optLyr').checked = $('optLyr2').checked = v; lyrShown = -3; };
  ly(G.showLyr); $('optAuto').checked = P.demo;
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
  layout(); makeCaustics(); bindUi(); resetGame(0);
  try { const r = await fetch('lletra.txt', { cache: 'no-cache' }); if (r.ok) { const buf = await r.arrayBuffer(); let t2; try { t2 = new TextDecoder('utf-8', { fatal: true }).decode(buf); } catch (e) { t2 = new TextDecoder('windows-1252').decode(buf); } LYR = t2.split(/\r?\n/).map(s => s.trim()).filter(Boolean); } } catch (e) {}
  if (document.fonts && document.fonts.load) { try { await Promise.race([Promise.all(['500 20px Montserrat', '600 20px Montserrat', '300 20px Montserrat', 'italic 600 20px "Cormorant Garamond"'].map(f => document.fonts.load(f))), new Promise(r => setTimeout(r, 2500))]); } catch (e) {} }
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
  if (G.state === 'title' || G.state === 'load') { screenT(); g.fillStyle = '#020b16'; g.fillRect(0, 0, W, H); return; }
  draw(now);
}
window.JOC = { G, RESP, CUES, start: startGame, score: () => scoreOf(RESP), beatT, beatAt };
boot();
})();
