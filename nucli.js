/* nucli.js — base comuna dels jocs musicals d'EMS
   Rellotge d'àudio (AudioContext), càrrega de l'MP3 amb progrés, correcció del desfasament
   de descodificació, calibratge per tocs, pausa en canviar d'app i paràmetres de prova.
   © EMS – www.europemultimediaservice.com */
'use strict';
window.NUCLI = (function () {
  const qs = new URLSearchParams(location.search);
  const store = {
    get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- paràmetres de prova ----------
     ?demo        el joc juga sol
     ?t=SEG       comença al segon SEG
     ?rapid=N     rellotge virtual N vegades més ràpid, sense so (proves)
     ?dt          mostra l'error de cada toc en ms
     ?lletra      eina per marcar l'inici de cada vers */
  const P = {
    demo: qs.has('demo'),
    t: qs.has('t') ? parseFloat(qs.get('t')) || 0 : 0,
    rapid: qs.has('rapid') ? Math.max(0.1, parseFloat(qs.get('rapid')) || 1) : 0,
    dt: qs.has('dt'),
    lletra: qs.has('lletra')
  };

  let cfg = { mp3: '', bytes: 0, refFirst: 0, key: 'joc' };
  const A = { ctx: null, gain: null, fx: null, buf: null, src: null, startAt: 0, playing: false, decodeOff: 0 };
  const live = new Set();       // sons programats (es tallen en aturar la cançó)
  let ajust = 0;              // ms: retard propi de l'aparell (calibratge), positiu = se sent més tard
  // rellotge virtual (proves sense so)
  const V = { on: false, base: 0, perf0: 0, run: false, speed: 1 };

  function init(c) { cfg = Object.assign(cfg, c); ajust = store.get(cfg.key + '.ajust', 0) || 0; fxOn = store.get(cfg.key + '.fx', true); if (P.rapid) { V.on = true; V.speed = P.rapid; } }

  function ensureCtx() {
    if (A.ctx) return A.ctx;
    const AC = window.AudioContext || window.webkitAudioContext;
    A.ctx = new AC({ latencyHint: 'interactive' });
    A.gain = A.ctx.createGain(); A.gain.connect(A.ctx.destination);
    A.fx = A.ctx.createGain(); A.fx.gain.value = fxOn ? 1 : 0; A.fx.connect(A.ctx.destination);
    return A.ctx;
  }
  function unlock() { // cal cridar-ho dins d'un gest de l'usuari (iOS)
    const c = ensureCtx();
    if (c.state !== 'running') { try { c.resume(); } catch (e) {} }
    try { const b = c.createBuffer(1, 1, 22050), s = c.createBufferSource(); s.buffer = b; s.connect(c.destination); s.start(0); } catch (e) {}
  }
  const outLat = () => A.ctx ? clamp(A.ctx.outputLatency || A.ctx.baseLatency || 0, 0, 0.35) : 0;

  async function load(onProg) {
    if (V.on) { onProg && onProg(1); return true; }
    ensureCtx();
    const res = await fetch(cfg.mp3);
    if (!res.ok) throw new Error('http ' + res.status);
    const total = +res.headers.get('content-length') || cfg.bytes || 1;
    let ab;
    if (res.body && res.body.getReader) {
      const rd = res.body.getReader(), parts = []; let got = 0;
      for (;;) { const { done, value } = await rd.read(); if (done) break; parts.push(value); got += value.length; onProg && onProg(Math.min(0.99, got / total)); }
      const all = new Uint8Array(got); let o = 0; for (const p of parts) { all.set(p, o); o += p.length; } ab = all.buffer;
    } else ab = await res.arrayBuffer();
    A.buf = await new Promise((ok, ko) => { const r = A.ctx.decodeAudioData(ab, ok, ko); if (r && r.then) r.then(ok, ko); });
    A.decodeOff = measureDecodeOffset(A.buf);
    onProg && onProg(1);
    return true;
  }
  // Alguns navegadors afegeixen el retard del codificador MP3 (~25 ms). Es compara on comença el primer so
  // del buffer descodificat amb el valor mesurat a l'estudi (refFirst) i es corregeix.
  function measureDecodeOffset(buf) {
    if (!cfg.refFirst) return 0;
    const d = buf.getChannelData(0); let pk = 0;
    for (let i = 0; i < d.length; i += 4) { const a = Math.abs(d[i]); if (a > pk) pk = a; }
    const thr = pk * Math.pow(10, -50 / 20), lim = Math.min(d.length, buf.sampleRate * 3);
    for (let i = 0; i < lim; i++) if (Math.abs(d[i]) > thr) return clamp(i / buf.sampleRate - cfg.refFirst, -0.08, 0.08);
    return 0;
  }

  function play(from) {
    from = Math.max(0, from);
    if (V.on) { V.base = from; V.perf0 = performance.now(); V.run = true; A.playing = true; return; }
    stop(0);
    const c = A.ctx, s = c.createBufferSource(); s.buffer = A.buf; s.connect(A.gain);
    const now = c.currentTime;
    A.gain.gain.cancelScheduledValues(now); A.gain.gain.setValueAtTime(1, now);
    s.start(now + 0.06, Math.max(0, from + A.decodeOff));
    A.src = s; A.startAt = now + 0.06 - from; A.playing = true;
    s.onended = () => { if (A.src === s) A.playing = false; };
  }
  function stop(fade) {
    if (V.on) { if (V.run) V.base = rawTime(); V.run = false; A.playing = false; return; }
    if (A.ctx) { const n = A.ctx.currentTime; for (const x of live) { try { x.stop(n + 0.01); } catch (e) {} } live.clear(); }
    if (!A.src) return;
    const c = A.ctx, now = c.currentTime, f = Math.max(0.01, fade || 0);
    try { A.gain.gain.cancelScheduledValues(now); A.gain.gain.setValueAtTime(A.gain.gain.value, now); A.gain.gain.linearRampToValueAtTime(0, now + f); A.src.stop(now + f + 0.02); } catch (e) {}
    A.src = null; A.playing = false;
  }
  function rawTime() {
    if (V.on) return V.run ? V.base + (performance.now() - V.perf0) / 1000 * V.speed : V.base;
    if (!A.ctx) return 0;
    return A.ctx.currentTime - A.startAt - outLat();
  }
  const time = () => rawTime() - ajust / 1000;   // el temps de la cançó que s'està sentint ara
  // temps de la cançó en el moment d'un esdeveniment (e.timeStamp, en ms de performance.now)
  function timeAt(perfMs) {
    const now = performance.now(), dt = (now - perfMs) / 1000;
    return time() - clamp(dt, 0, 0.25) * (V.on ? V.speed : 1);
  }
  const duration = () => A.buf ? A.buf.duration - A.decodeOff : 0;

  /* ---------- sons curts (efectes) ---------- */
  let fxOn = store.get(cfg.key + '.fx', true);
  function blip(freq, dur, vol, type) {
    if (!fxOn || V.on || !A.ctx) return;
    const c = A.ctx, o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(40, freq * 0.5), t + dur);
    g.gain.setValueAtTime(vol || 0.05, t); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
  }
  function setFx(v) { fxOn = !!v; store.set(cfg.key + '.fx', fxOn); if (A.fx) A.fx.gain.value = fxOn ? 1 : 0; }
  // moment (temps del context d'àudio) en què sonarà el segon «ts» de la cançó; null si no sona
  function at(ts) { if (V.on || !A.ctx || !A.playing) return null; return A.startAt + ts; }
  function track(node, end) { live.add(node); node.onended = () => live.delete(node); }
  // to sintètic: {t (temps de context), f, f2, dur, type, vol, att, q (filtre passa-banda), vib}
  function tone(o) {
    if (!A.ctx || o.t == null) return;
    const c = A.ctx, t = Math.max(c.currentTime, o.t), d = o.dur || 0.1, osc = c.createOscillator(), g = c.createGain();
    osc.type = o.type || 'sine'; osc.frequency.setValueAtTime(o.f, t);
    if (o.f2) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.f2), t + d);
    let out = g;
    if (o.q) { const bp = c.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = o.qf || o.f * 2; bp.Q.value = o.q; g.connect(bp); out = bp; }
    if (o.vib) { const l = c.createOscillator(), lg = c.createGain(); l.frequency.value = o.vib; lg.gain.value = o.f * 0.04; l.connect(lg); lg.connect(osc.frequency); l.start(t); l.stop(t + d + 0.05); track(l); }
    const v = o.vol || 0.12, a = o.att || 0.004;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    osc.connect(g); out.connect(A.fx); osc.start(t); osc.stop(t + d + 0.03); track(osc);
  }
  let noiseBuf = null;
  function noise(o) {
    if (!A.ctx || o.t == null) return;
    const c = A.ctx, t = Math.max(c.currentTime, o.t), d = o.dur || 0.08;
    if (!noiseBuf) { noiseBuf = c.createBuffer(1, c.sampleRate, c.sampleRate); const x = noiseBuf.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain();
    s.buffer = noiseBuf; f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1000, t); if (o.f2) f.frequency.exponentialRampToValueAtTime(o.f2, t + d); f.Q.value = o.q || 1;
    const v = o.vol || 0.1; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + (o.att || 0.004)); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(f); f.connect(g); g.connect(A.fx); s.start(t); s.stop(t + d + 0.03); track(s);
  }
  const now = () => A.ctx ? A.ctx.currentTime : 0;

  /* ---------- calibratge: 16 cops a 120 BPM, la persona toca quan els sent ---------- */
  function calibrate(ui) {
    // ui: {onBeat(i), onTap(i), onDone(ms|null)}
    unlock(); const c = ensureCtx();
    const N = 16, gap = 0.5, t0 = c.currentTime + 0.8, clicks = [], taps = [];
    for (let i = 0; i < N; i++) {
      const t = t0 + i * gap, o = c.createOscillator(), g = c.createGain();
      o.type = 'square'; o.frequency.value = i % 4 ? 880 : 1320;
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + 0.08); clicks.push(t);
    }
    const lat = outLat();
    let alive = true, shown = -1;
    function tick() {
      if (!alive) return;
      const heard = c.currentTime - lat, i = Math.floor((heard - t0) / gap + 0.5);
      if (i !== shown && i >= 0 && i < N && heard >= clicks[i] - 0.03) { shown = i; ui.onBeat && ui.onBeat(i); }
      if (heard > clicks[N - 1] + 0.7) return finish();
      requestAnimationFrame(tick);
    }
    function tap(perfMs) {
      const now = performance.now(), tt = c.currentTime - (now - perfMs) / 1000 - lat;
      taps.push(tt); ui.onTap && ui.onTap(taps.length);
    }
    function finish() {
      alive = false;
      const d = [];
      for (const t of taps) { let best = 9; for (const k of clicks) { const x = t - k; if (Math.abs(x) < Math.abs(best)) best = x; } if (Math.abs(best) < 0.3) d.push(best); }
      if (d.length < 8) { ui.onDone && ui.onDone(null); return; }
      d.sort((a, b) => a - b);
      const ms = Math.round(d[Math.floor(d.length / 2)] * 1000);
      setAjust(ms); ui.onDone && ui.onDone(ms);
    }
    requestAnimationFrame(tick);
    return { tap, cancel() { alive = false; } };
  }
  function setAjust(ms) { ajust = clamp(Math.round(ms), -300, 400); store.set(cfg.key + '.ajust', ajust); }

  /* ---------- pausa automàtica i pantalla encesa ---------- */
  let onHide = null, wake = null;
  document.addEventListener('visibilitychange', () => { if (document.hidden && onHide) onHide(); });
  window.addEventListener('pagehide', () => { if (onHide) onHide(); });
  async function keepAwake(on) {
    try {
      if (on && 'wakeLock' in navigator && !wake) { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); }
      if (!on && wake) { await wake.release(); wake = null; }
    } catch (e) { wake = null; }
  }

  return {
    P, store, init, unlock, load, play, stop, time, timeAt, duration, blip, setFx, at, tone, noise, now,
    get fx() { return fxOn; }, get ajust() { return ajust; }, setAjust,
    get playing() { return A.playing; }, get virtual() { return V.on; }, get decodeOff() { return A.decodeOff; },
    calibrate, onHidden(fn) { onHide = fn; }, keepAwake,
    info() { return { outLat: outLat(), decodeOff: A.decodeOff, ajust, sr: A.ctx && A.ctx.sampleRate }; }
  };
})();
