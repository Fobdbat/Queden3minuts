# Genera nivell.js de «Queden 3 minuts»: mapa de cops, inici de cada vers i partitura de senyals.
# Ús: python3 gen_nivell.py beatmap.json linies.json lletra.txt ../nivell.js
# Unitats: k = índex de cop (temps de negra, 141 BPM). Compàs n (1..) = cops 4(n-1) .. 4n-1.
import json, sys
beatmap, linies, lletra, out = sys.argv[1:5]
BEATS = json.load(open(beatmap)); LIN = json.load(open(linies))
LYR = [l.strip() for l in open(lletra, encoding='utf-8').read().splitlines() if l.strip()]
assert len(LIN) == len(LYR) == 69, (len(LIN), len(LYR))

def K(bar, beat=0.0): return 4 * (bar - 1) + beat
CUES = []
def cue(g, t, k, c, r, v='', **x):
    d = {'g': g, 't': t, 'k': k, 'c': c, 'r': r}
    if v: d['v'] = v
    d.update(x); CUES.append(d)

# --- Aletes: l'ordinador de busseig xiula i tu peteges ---
def aleta(bar, t='c', beat=0.0, v=''):
    k = K(bar, beat)
    if t == 'c': cue('a', t, k, [k, k + 1], [[k + 2]], v)
    elif t == 'x': cue('a', t, k, [k, k + 1], [[k + 2]], v or 'xiulet')
    elif t == 'l': cue('a', t, k, [k, k + 2], [[k + 4]], v)
    elif t == 'd': cue('a', t, k, [k, k + 0.5], [[k + 1]], v)
    elif t == 'g': cue('a', t, k, [k, k + 1, k + 2], [[k + 3]], v)

# --- Dir que NO: personatges dins de bombolles ---
def visita(bar, v, t='std', beat=0.0):
    k = K(bar, beat)
    if t == 'std': cue('n', t, k, [k, k + 1], [[k + 2]], v)
    elif t == 'fast': cue('n', t, k, [k, k + 0.5], [[k + 1]], v)
    elif t == 'slow': cue('n', t, k, [k, k + 2], [[k + 4]], v)
    elif t == 'sisi': cue('n', t, k, [k, k + 1, k + 2], [[k + 4], [k + 5], [k + 6]], v)
    elif t == 'estimo': cue('n', t, k, [k, k + 1], [[k + 2, k + 4]], v)

# --- Estels: un compàs de crida, un de resposta (posicions en corxeres 0..7) ---
def estel(bar, pat, v='', **x):
    k = K(bar)
    cue('e', 'eco', k, [k + o / 2 for o in pat], [[k + 4 + o / 2] for o in pat], v, **x)

# --- Cinc sentits ---
def sentit(bar, v, beat=0.0, pat=None):
    k = K(bar, beat)
    if v in ('gust', 'bombolla'): cue('s', v, k, [k, k + 1], [[k + 2]], v)
    elif v == 'olor': cue('s', v, k, [k], [[k + 1, k + 3]], v)
    elif v == 'so': cue('s', v, k, [k, k + 0.5], [[k + 2], [k + 2.5]], v)
    elif v == 'abracada': cue('s', v, k, [k, k + 2], [[k + 4]], v)
    elif v == 'foto': cue('s', v, k, [k, k + 1, k + 2], [[k + 3]], v)
    elif v == 'peto': cue('s', v, k, [k, k + 1], [[k + 1.5]], v)
    elif v == 'secrets': cue('s', 'eco', k, [k + o / 2 for o in pat], [[k + 4 + o / 2] for o in pat], v)

# 1) Aletes de prova (compassos 9-28): «Sona una alarma, un avís»
for b in (9, 11, 13, 14, 15, 16): aleta(b, 'c')
aleta(17, 'l'); aleta(19, 'l')
aleta(22, 'g', v='capamunt')            # «Cap amunt doncs»: es gira i comença a pujar
aleta(23, 'c'); aleta(24, 'c'); aleta(25, 'l'); aleta(27, 'c'); aleta(28, 'c')

# 2) Dir que NO (compassos 29-49): el que es penedeix
visita(30, 'nuvol'); visita(32, 'nuvol'); visita(33, 'nuvol')
visita(35, 'diners'); visita(36, 'diners', 'fast')
visita(37, 'calent'); visita(38, 'calent')
visita(39, 'por', 'slow')
visita(41, 'temps', 'fast'); visita(42, 'temps', 'fast', 2)
visita(43, 'dema'); visita(44, 'dema')
visita(46, 'sisi', 'sisi')
visita(48, 'estimo', 'estimo')

# 3) Tornada 1 · queden 3 minuts (compassos 50-65)
for b, t in ((50, 'c'), (51, 'c'), (52, 'x'), (53, 'x'), (54, 'l'), (56, 'c'), (57, 'c'), (58, 'c'), (59, 'd'),
             (60, 'l'), (62, 'c'), (63, 'c'), (64, 'g')):
    aleta(b, t)

# 4) Els estels (compassos 68-93): crida i resposta, una constel·lació per vers
PATS = [[0, 2, 4], [0, 2, 4, 6], [0, 4, 6], [0, 2, 3, 4], [0, 1, 2, 4], [0, 2, 4, 5, 6], [0, 3, 4, 6],
        [0, 2, 4, 6], [0, 1, 2, 3, 4], [0, 2, 3, 5, 6], [0, 3, 6], [0, 2, 4, 6, 7], [0, 2, 4, 6]]
for i, p in enumerate(PATS):
    bar = 68 + 2 * i
    estel(bar, p, v='c%d' % i, mirall=(bar == 84))

# 5) Tornada 2 · queden 2 minuts (compassos 94-109) i transició
for b, t in ((94, 'c'), (95, 'c'), (96, 'x'), (97, 'x'), (98, 'l'), (100, 'd'), (101, 'c'), (102, 'c'), (103, 'd'),
             (104, 'l'), (106, 'c'), (107, 'c'), (108, 'g'), (110, 'l'), (112, 'l')):
    aleta(b, t)

# 6) Els cinc sentits (compassos 116-145)
sentit(118, 'bombolla'); sentit(120, 'bombolla')
sentit(123, 'gust'); sentit(124, 'gust')                    # «El gust dels àpats familiars»
sentit(125, 'olor')                                         # «L'olor recent nascuts els fills»
sentit(127, 'so'); sentit(128, 'so')                        # «El so de rialles amb amics»
sentit(129, 'abracada', 2)                                  # «Abraçades, la tendresa»
sentit(131, 'foto', 1)                                      # «Veure fotos de la infantesa»
sentit(133, 'peto', 1); sentit(134, 'peto')                 # «El tacte del primer petó»
sentit(135, 'secrets', pat=[0, 2, 3])                       # «Tots els secrets de l'amor»
sentit(138, 'gust'); sentit(139, 'so'); sentit(140, 'foto'); sentit(141, 'peto')
sentit(142, 'olor'); sentit(144, 'abracada')

# 7) Remix · queda 1 minut (compassos 146-161)
aleta(146, 'c'); aleta(147, 'c')
visita(148, 'diners'); visita(149, 'calent', 'fast')
estel(150, [0, 2, 4, 6], v='r1')
sentit(152, 'gust'); sentit(153, 'foto')
aleta(154, 'd'); visita(155, 'estimo', 'estimo')
estel(156, [0, 2, 3, 4], v='r2')
sentit(158, 'so'); sentit(159, 'peto')
aleta(160, 'g', v='ara'); aleta(161, 'g', v='final')

CUES.sort(key=lambda c: c['k'])
# pistes «ARA!»: els dos primers de cada minijoc
seen = {}
for c in CUES:
    key = c['g'] if c['g'] != 's' else c['v']
    if seen.get(key, 0) < (2 if c['g'] != 's' else 1): c['h'] = 1; seen[key] = seen.get(key, 0) + 1
# comprovació: cap resposta pot coincidir amb una altra
R = sorted(r[0] for c in CUES for r in c['r'])
for a, b in zip(R, R[1:]): assert b - a >= 0.5, ('respostes massa juntes', a, b)

SCENES = [[0, 'intro', ''], [32, 'a', 'ALETES'], [112, 'n', 'DIR QUE NO'], [196, 'a', 'QUEDEN 3 MINUTS'],
          [260, 'e', 'ELS ESTELS'], [372, 'a', 'QUEDEN 2 MINUTS'], [460, 's', 'ELS CINC SENTITS'],
          [580, 'r', 'QUEDA 1 MINUT'], [644, 'fi', '']]
N = {'bpm': 141.0, 'dur': 296.731, 'refFirst': 1.53713, 'beats': BEATS, 'linies': LIN, 'escenes': SCENES, 'senyals': CUES}
open(out, 'w', encoding='utf-8').write(
    "/* Queden 3 minuts · nivell (generat amb eines/gen_nivell.py).\n"
    "   beats: temps de cada cop (141 BPM de mitjana; a la primera meitat els cops s'avancen fins a 0,13 s).\n"
    "   linies: inici de cada vers (veu aïllada + reconeixement de veu). senyals: crida (c) i respostes (r) en cops. */\n"
    "window.NIVELL=" + json.dumps(N, ensure_ascii=False, separators=(',', ':')) + ";\n")
print('senyals', len(CUES), 'respostes', len(R))
