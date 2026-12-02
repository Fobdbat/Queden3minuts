# Queden 3 minuts (U.P) · el joc

Joc de ritme per al navegador a l'estil Rhythm Heaven (mòbil vertical i ordinador), en català. Un submarinista es queda sense aire i puja. Quatre minijocs i un remix final; la llum creix fins que la pantalla es torna blanca del tot, com a la cançó.

## Com es juga

Tota la pantalla és el botó (a l'ordinador, espai). Primer t'avisen i tu respons al mateix ritme. La música no s'atura mai.

| Minijoc | Quan | Senyal → resposta |
|---|---|---|
| **Aletes** | Estrofa 1 i les tornades (rellotge «3:00», «2:00») | Bip, bip → aleta al tercer temps. Bips lents → aleta lenta. Tres bips → aleta grossa. A «No té pròrroga aquest partit», el xiulet de l'àrbitre |
| **Dir que NO** | Estrofa 2 | Cada record arriba dins d'una bombolla i fa la seva proposta en dos temps; al tercer, «NO». El cap amb els diners, l'enfadat, la por (lenta), la tele (ràpida), el «demà», els «sí? sí? sí?» (tres NO seguits) i, al final, «T'estimo» mantenint premut |
| **Els estels** | Estrofa 3 | L'estel guia fa un ritme d'un compàs; el repeteixes al compàs següent i es dibuixa una constel·lació. A «Els miralls», el reflex fa la crida |
| **Els cinc sentits** | Estrofa 4 | La cullera (al tercer temps), el nadó (mantenir), les rialles (dos tocs), l'abraçada (lenta), la foto (1, 2, 3… clic) i el petó, que arriba a mig temps |
| **Remix** | Tornada 3 («1:00») | Tot barrejat; a «Ha de ser ara i aquí», l'aleta final i la llum ho omple tot |

Les dues primeres senyals de cada minijoc mostren «ARA!». Al final surt la nota a l'estil Rhythm Heaven («Torna-hi», «Bé», «Molt bé», «Perfecte») i el percentatge de cada minijoc.

## Fitxers

| Fitxer | Què és |
|---|---|
| `index.html` | Pàgina, estils i pantalles |
| `nucli.js` | Base comuna: rellotge d'àudio, càrrega de l'MP3, sons programats, calibratge, pausa |
| `joc.js` | Els minijocs i els dibuixos |
| `nivell.js` | Mapa de cops, inici de cada vers i partitura de senyals (generat amb `eines/gen_nivell.py`) |
| `lletra.txt` | La lletra (69 versos) |
| `queden-3-minuts.mp3` | La cançó (MP3 256 kbps a partir del WAV v9, 9,5 MB) |
| `art/portada.jpg`, `og.jpg`, `icona-*.png`, `manifest.webmanifest` | Portada, imatge per compartir, icones |
| `fonts/` | Fredoka (llicència OFL) |
| `eines/` | Scripts d'anàlisi i de la partitura (no cal pujar-los, però és bo tenir-los al repositori) |

## Publicar-lo a GitHub Pages

1. Crea un repositori **públic** que es digui `queden-3-minuts`.
2. **Add file → Upload files**: arrossega-hi tot el contingut d'aquesta carpeta, carpetes incloses. **Commit changes**.
3. **Settings → Pages**: *Deploy from a branch*, `main`, `/ (root)`.
4. Serà a **https://fobdbat.github.io/queden-3-minuts/**. Si el repositori es diu d'una altra manera, canvia `og:image` i `og:url` a l'`index.html`.

No porta comptador de visites. Els enllaços de Spotify i YouTube són a dalt de `joc.js` (`LINKS`).

## Sincronia

- **El tempo no és del tot constant.** De mitjana va a 141 BPM, però a la primera meitat els cops arriben fins a 0,13 s abans que en una graella de 141 exacte (sobretot del 0:30 a l'1:25 i cap als 2:00), i a partir del 2:25 hi encaixen. Per això el joc fa servir un **mapa de cops** mesurat sobre l'àudio (bateria, caixa i xarxets coincideixen) en lloc d'un tempo fix.
- **Inici dels versos:** veu aïllada (model Kim_Vocal_2) + reconeixement de veu (faster-whisper) alineat amb la lletra. 58 de 69 versos trobats pel reconeixement; els 11 restants, per les pauses de la veu (marge de mig segon). La lletra només es mostra; les senyals del joc van lligades als cops, no als versos.
- **Calibra el ritme** (pantalla d'inici) per compensar el retard de cada aparell; a la pausa hi ha ±10 ms.

## Canviar la partitura

Les senyals són a `eines/gen_nivell.py`, una línia per senyal i per compàs (per exemple `aleta(52, 'x')` o `visita(39, 'por', 'slow')`). Després: `python3 eines/gen_nivell.py eines/beatmap.json eines/linies.json lletra.txt nivell.js`.

Finestres de temps (a dalt de `joc.js`, `WIN`): perfecte ±60 ms, bé ±125 ms.

## Proves

- `index.html?demo` — es juga sol (també amb «Mode passeig»).
- `index.html?t=150` — comença al segon 150.
- `index.html?dt` — mostra l'error de cada toc en ms.
- `index.html?demo&rapid=4` — partida sencera sense so, 4 vegades més ràpida.

## Què està comprovat i què no

**Comprovat** (Chrome sense pantalla, 390 × 844 i 1280 × 800): partida automàtica sencera fins a la pantalla final (155 de 155 respostes), sense errors de consola; captures de cada personatge i de cada sentit; so real amb l'MP3 (desfasament de descodificació 0 ms), tres tocs de pantalla tàctil i una pulsació mantinguda just als cops, tots «perfectes».

**No comprovat — cal que ho miris tu:**
- Cap mòbil real ni Safari. Els sons de les senyals es programen amb el rellotge d'àudio; si en algun aparell se senten desfasats respecte de la cançó, digues-m'ho.
- Si les senyals se senten prou per sobre de la cançó (volum dels efectes) i si la dificultat és la bona per a una persona.
- El mapa de cops de la primera meitat: l'he mesurat, però no l'he escoltat.

© EMS – www.europemultimediaservice.com · Cançó: «Queden 3 minuts» © U.P
