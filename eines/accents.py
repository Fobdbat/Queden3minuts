# Mesura, per a cada cop del mapa de tempo, quant se sent l'atac de la base (sense la veu) i on és exactament.
# Ús: python3 accents.py mescla.wav veu.wav beatmap.json accents.json
#   mescla.wav: la cançó (44,1 kHz) · veu.wav: la veu aïllada amb separa_veu.py (mateixa durada i fase)
# Sortida: {"on":[força de l'atac 0..~2 per cop], "bat":[força del bombo/caixa], "t":[temps exacte de l'atac (s)]}
# L'atac exacte és el pic de l'envolupant d'atacs dins de ±40 ms del cop del mapa.
import json, sys, numpy as np, librosa, soundfile as sf
mix, veu, bm, out = sys.argv[1:5]
a, sr = sf.read(mix); v, _ = sf.read(veu); n = min(len(a), len(v))
x = (a[:n] - v[:n]); x = x.mean(1) if x.ndim > 1 else x              # base instrumental
B = np.array(json.load(open(bm)))
hop = 128; fr = sr / hop
on = librosa.onset.onset_strength(y=x.astype(np.float32), sr=sr, hop_length=hop); on = on / np.percentile(on, 99.5)
P = librosa.effects.hpss(x.astype(np.float32), margin=2.0)[1]               # part percussiva
S = np.abs(librosa.stft(P, n_fft=2048, hop_length=hop)); f = librosa.fft_frequencies(sr=sr, n_fft=2048)
def flux(lo, hi):
    e = S[(f >= lo) & (f < hi)].sum(0); e = e / np.percentile(e, 99.5)
    return np.maximum(0, np.diff(e, prepend=e[0]))
bat = np.maximum(flux(35, 130), flux(1200, 6000))
def peak(sig, t, w):
    i0, i1 = max(0, int(round((t - w) * fr))), int(round((t + w) * fr)) + 1
    seg = sig[i0:i1]
    if len(seg) == 0: return 0.0, t
    j = int(np.argmax(seg)); return float(seg[j]), (i0 + j) / fr
ON, BAT, T = [], [], []
for t in B:
    s, tt = peak(on, t, 0.04); ON.append(round(s, 3)); T.append(round(tt, 4)); BAT.append(round(peak(bat, t, 0.03)[0], 3))
json.dump({'on': ON, 'bat': BAT, 't': T}, open(out, 'w'))
d = np.array(T) - B; m = np.array(ON) > 0.6
print('cops', len(B), 'amb atac clar (>0,6):', int(m.sum()), '· desviació atac − mapa: mitjana %.1f ms, p5 %.1f, p95 %.1f' % (d[m].mean() * 1e3, np.percentile(d[m], 5) * 1e3, np.percentile(d[m], 95) * 1e3))
