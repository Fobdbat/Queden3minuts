# Genera nivell.js de «Queden 3 minuts» (versió 2: avís i resposta, sense sons afegits).
# Cada senyal: dos avisos visuals (cops R-4 i R-2) i la resposta al cop R. R sempre és un 1r o 3r temps
# (els cops forts de la cançó) i, dins de cada tram, el que té l'atac més clar a la base (eines/accents.json).
# El temps de la resposta és l'atac mesurat a l'àudio, no el mapa de tempo.
# Ús (des de la carpeta del joc): python3 eines/gen_nivell.py nivell.js
import json, sys
out = sys.argv[1]
BEATS = json.load(open('eines/beatmap.json')); LIN = json.load(open('eines/linies.json'))
ACC = json.load(open('eines/accents.json')); ON, AT = ACC['on'], ACC['t']
assert len(LIN) == 69

def K(bar, beat=0): return 4 * (bar - 1) + beat
def t_of(k):                       # atac real si és clar; si no, el mapa (+12 ms, el retard mitjà mesurat)
    return round(AT[k] - 0.002, 4) if ON[k] >= 0.45 else round(BEATS[k] + 0.012, 4)

CUES = []
def last_end(): return max([c['R'] if 'e' not in c else c['e'] for c in CUES], default=-99)
def add(g, R, lab='', e=None):
    assert R % 2 == 0, R
    assert R - 4 >= last_end() - 0.01, ('solapament', g, R, lab, last_end())
    c = {'g': g, 'k': R - 4, 'c': [R - 4, R - 2], 'R': R, 'rt': t_of(R)}
    if lab: c['lab'] = lab
    if e: c['e'] = e
    CUES.append(c)
def best(target, span=2):
    """cop fort (parell) a prop de target amb l'atac més clar, sense trepitjar la senyal anterior"""
    lo = max(int(target) - span, last_end() + 4)
    ks = [k for k in range(lo, int(target) + span + 1) if k % 2 == 0]
    assert ks, ('no hi ha lloc', target)
    return max(ks, key=lambda k: ON[k] - 0.12 * abs(k - target))
def kof(t):
    import bisect
    j = bisect.bisect_right(BEATS, t) - 1
    return j + (t - BEATS[j]) / (BEATS[j + 1] - BEATS[j])
def chain(g, bars):
    """compassos seguits amb la resposta sempre al mateix temps (1r o 3r), escollit pel conjunt"""
    sc = lambda v: (min(v) + sum(v) / len(v)) / 2          # que el més fluix també se senti
    s0 = sc([ON[K(b)] for b in bars]); s2 = sc([ON[K(b, 2)] for b in bars])
    pos = 0 if s0 >= s2 else 2
    if K(bars[0], pos) - 4 < last_end(): pos = 2
    for b in bars: add(g, K(b, pos))
def line(g, i, lab, hold=0, delay=4):
    R = best(kof(LIN[i - 1]) + delay)
    add(g, R, lab, R + hold if hold else None)

# ---------- 1) Aletes: pràctica (compassos 14-28) ----------
add('a', K(15)); add('a', K(17)); add('a', K(19, 2))
add('a', K(21, 2), 'cap amunt', e=K(23, 2))            # «Cap amunt doncs»: es gira i puja (mantén)
add('a', K(26)); add('a', K(28))

# ---------- 2) Dir que no (estrofa 2, versos 11-20) ----------
add('n', best(124), 'penediments')
line('n', 13, 'el que es penedeix')
line('n', 14, 'somnis per diners')
line('n', 15, 'dir-ho en calent')
line('n', 16, 'no ser prou valent')
line('n', 17, 'el temps malgastat')
line('n', 18, 'no haver-ho intentat')
add('n', K(46, 2), 'dir més sovint que no')           # el «NO» cantat cau a k 182,5
add('n', K(48, 2), "t'estimo", e=K(50))               # «T'estimo» (k 189,6): mantén fins a la tornada

# ---------- 3) Tornada 1 · queden 3 minuts ----------
chain('a', [51, 52, 53]); chain('a', [55, 56, 57]); chain('a', [59, 60, 61]); chain('a', [63])
add('a', best(K(65)), 'ara i aquí', e=K(67))

# ---------- 4) Records (estrofa 3, versos 31-40) ----------
add('m', best(294), 'aquells que ha estimat')
line('m', 32, 'el cor no oblida')
line('m', 33, "els estels que l'han guiat")
line('m', 34, "l'amor incondicional", hold=4, delay=2)
line('m', 35, 'els que sempre hi són')
line('m', 36, 'la que dona sentit a tot', hold=4, delay=1)
line('m', 37, 'els miralls')
line('m', 38, 'haver viscut')
line('m', 39, "un bon grapat d'anys")
line('m', 40, "n'hi ha uns quants", delay=3)

# ---------- 5) Tornada 2 · queden 2 minuts ----------
chain('a', [95, 96, 97]); chain('a', [99, 100, 101]); chain('a', [103, 104, 105])
add('a', K(108), 'ara i aquí', e=K(110))
for b in (112, 114, 116): add('a', best(K(b)))

# ---------- 6) Records: moments de felicitat (estrofa 4, versos 51-61) ----------
add('m', K(121, 2), 'moments de felicitat')         # tram sense bateria: acords al 1r/3r temps
add('m', K(124), 'el gust dels àpats')
add('m', K(125), "l'olor dels fills", e=K(126))
line('m', 54, 'rialles amb amics')
line('m', 55, 'abraçades', hold=4)
line('m', 56, 'fotos de la infantesa')
line('m', 57, 'el primer petó', delay=2)
line('m', 58, "els secrets de l'amor")
line('m', 59, 'haver viscut')
line('m', 60, "un bon grapat d'anys")
line('m', 61, 'no es pot queixar', delay=2)

# ---------- 7) Tornada 3 · queda 1 minut, i la llum ----------
chain('a', [147, 148, 149]); chain('a', [151, 152, 153]); chain('a', [155, 156, 157]); chain('a', [159])
R = best(K(161)); add('a', R, 'ara i aquí', e=R + 8)
for b in (164, 166): add('a', best(K(b)))
R = best(K(168)); add('a', R, 'cap a la llum', e=R + 8)

# ---------- comprovacions ----------
for a, b in zip(CUES, CUES[1:]): assert b['k'] >= a.get('e', a['R']) - 0.01, ('solapament', a, b)
weak = [(c['R'], c.get('lab', ''), ON[c['R']]) for c in CUES if ON[c['R']] < 0.45]
SCENES = [[0, 'intro', '', ''], [44, 'a', 'Aletes', '1, 2… i toca: una aleta cap amunt'],
          [112, 'n', 'Dir que no', "1, 2… i toca: digues que no a cada penediment"],
          [196, 'a', 'QUEDEN 3 MINUTS', ''], [262, 'm', 'Records', '1, 2… i toca: guarda cada record'],
          [372, 'a', 'QUEDEN 2 MINUTS', ''], [468, 'm', 'Moments de felicitat', ''],
          [580, 'a', 'QUEDA 1 MINUT', '']]
N = {'bpm': 141.0, 'dur': 296.731, 'refFirst': 1.53713, 'beats': BEATS, 'linies': LIN, 'escenes': SCENES, 'senyals': CUES}
open(out, 'w', encoding='utf-8').write(
    "/* Queden 3 minuts · nivell v2 (generat amb eines/gen_nivell.py).\n"
    "   beats: temps de cada cop (141 BPM de mitjana; el tempo no és del tot constant). linies: inici de cada vers.\n"
    "   senyals: c = els dos avisos (cops), R = cop de la resposta, rt = atac mesurat (s), e = final si s'ha de mantenir. */\n"
    "window.NIVELL=" + json.dumps(N, ensure_ascii=False, separators=(',', ':')) + ";\n")
g = {}
for c in CUES: g[c['g']] = g.get(c['g'], 0) + 1
print('senyals', len(CUES), g, 'mantenir', sum('e' in c for c in CUES))
print('respostes al 1r temps', sum(c['R'] % 4 == 0 for c in CUES), 'al 3r', sum(c['R'] % 4 == 2 for c in CUES))
print('respostes sense atac clar a la base:', weak)
