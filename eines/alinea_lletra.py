# Alinea els 65 versos de la lletra amb la veu aïllada.
# 1) faster-whisper transcriu la veu (català) amb temps per paraula
# 2) s'alineen les paraules reconegudes amb les de la lletra (programació dinàmica)
# 3) l'inici de cada vers = primera paraula seva reconeguda; els forats s'interpolen
# Ús: python3 alinea.py veu.wav lletra.txt model_dir sortida.json
import sys, json, re, unicodedata, numpy as np
from faster_whisper import WhisperModel
wav, lyr_path, model_dir, out = sys.argv[1:5]

def norm(w):
    w = unicodedata.normalize('NFD', w.lower())
    w = ''.join(ch for ch in w if unicodedata.category(ch) != 'Mn')
    w = w.replace('99%', 'noranta-nou per cent')
    return re.sub(r"[^a-z0-9]+", ' ', w).strip()

lines = [l.strip() for l in open(lyr_path, encoding='utf-8').read().splitlines() if l.strip()]
LW = []   # (line index, word)
for i, l in enumerate(lines):
    for w in norm(l.replace("’", "'").replace("'", ' ')).split():
        LW.append((i, w))

model = WhisperModel(model_dir, device='cpu', compute_type='int8', cpu_threads=2)
import soundfile as sf
audio, _sr = sf.read(wav, dtype='float32')
assert _sr == 16000
segs, info = model.transcribe(audio, language='ca', word_timestamps=True, beam_size=5, vad_filter=True,
                              condition_on_previous_text=False,
                              initial_prompt='Estic 99% segur que no t\'estimo. Potser i només potser.')
RW = []
for s in segs:
    for w in (s.words or []):
        for p in norm(w.word.replace("'", ' ')).split():
            RW.append((p, w.start, w.end, w.probability))
    print(f'[{s.start:7.2f} {s.end:7.2f}] {s.text}', flush=True)
json.dump({'words': RW}, open(out + '.raw.json', 'w'))

def sim(a, b):
    if a == b: return 1.0
    # distància d'edició normalitzada
    la, lb = len(a), len(b); d = list(range(lb + 1))
    for i in range(1, la + 1):
        prev, d[0] = d[0], i
        for j in range(1, lb + 1):
            cur = min(d[j] + 1, d[j - 1] + 1, prev + (a[i - 1] != b[j - 1])); prev, d[j] = d[j], cur
    return 1 - d[lb] / max(la, lb)

n, m = len(LW), len(RW)
GAP = -0.35
S = np.zeros((n + 1, m + 1)); B = np.zeros((n + 1, m + 1), np.int8)
S[1:, 0] = GAP * np.arange(1, n + 1); S[0, 1:] = GAP * np.arange(1, m + 1); B[1:, 0] = 1; B[0, 1:] = 2
for i in range(1, n + 1):
    for j in range(1, m + 1):
        s = sim(LW[i - 1][1], RW[j - 1][0]); ms = (s - 0.5) * 2   # >0 si s'assemblen
        a, b, c = S[i - 1, j - 1] + ms, S[i - 1, j] + GAP, S[i, j - 1] + GAP
        if a >= b and a >= c: S[i, j], B[i, j] = a, 0
        elif b >= c: S[i, j], B[i, j] = b, 1
        else: S[i, j], B[i, j] = c, 2
i, j = n, m; match = {}
while i > 0 and j > 0:
    if B[i, j] == 0:
        if sim(LW[i - 1][1], RW[j - 1][0]) >= 0.5: match[i - 1] = j - 1
        i -= 1; j -= 1
    elif B[i, j] == 1: i -= 1
    else: j -= 1
start = [None] * len(lines); conf = [0] * len(lines)
for k, (li, w) in enumerate(LW):
    if k in match:
        conf[li] += 1
        if start[li] is None:
            # si no és la primera paraula del vers, s'hi resta una estimació (0,25 s per paraula anterior)
            first_k = next(q for q, (lj, _) in enumerate(LW) if lj == li)
            start[li] = RW[match[k]][1] - 0.25 * (k - first_k)
nwords = [sum(1 for (lj, _) in LW if lj == li) for li in range(len(lines))]
json.dump({'start': start, 'conf': conf, 'nwords': nwords, 'lines': lines}, open(out, 'w'), ensure_ascii=False, indent=0)
for li, l in enumerate(lines):
    s = start[li]
    print(f'{li+1:2d} {"   -   " if s is None else f"{int(s//60)}:{s%60:05.2f}"} {conf[li]}/{nwords[li]}  {l}')
