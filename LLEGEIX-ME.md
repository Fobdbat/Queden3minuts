# Queden 3 minuts (U.P) · el joc — versió 2

Joc musical per al navegador (mòbil vertical i ordinador), en català. Un apneista es queda sense aire i puja cap a la llum, com a la portada. Té tres minijocs que funcionen igual: «1, 2… i toca». La llum creix fins que la pantalla es torna blanca del tot, com a la cançó.

## Què canvia respecte de la versió 1

- **Cap so afegit.** No hi ha bips, xiulets ni campanetes, i tampoc hi ha l'opció «Efectes». L'avís és només visual, i el moment de tocar sempre cau en un atac de la cançó **mesurat sobre l'àudio**, no en un tempo calculat.
- **Un sol llenguatge:** dos avisos (els números 1 i 2 a la fila de baix) i, al tercer temps, toques. Un anell es tanca just en aquell moment. Si cal mantenir, l'anell s'omple mentre deixes el dit. A sota sempre hi ha escrit què toca fer.
- **Tres minijocs en lloc de quatre** i sense remix. Els estels i els cinc sentits ja no hi són.
- **Gràfics nous i sobris:** la silueta i l'aigua de la portada, la llum que creix a mesura que puja, la tipografia Montserrat per a la interfície (com el títol de la portada) i Cormorant Garamond en cursiva per a les paraules de la cançó.

## Canvis de la versió 2.3

- **Les cames es mouen:** batuda alterna al ritme de la cançó (un cicle cada dos temps). La cama que torna enrere plega el genoll i l'aleta s'escurça. A la intro és suau; des de «Cap amunt», plena. Quan planeja (mantenir), les cames van juntes.
- **Les indicacions ja no queden sota el dit:**
  - el text d'ajuda surt **a dalt** de la pantalla;
  - a les aletes, la guia «1 2 ○» i el «perfecte» surten **al costat** de l'anell, a la dreta;
  - als penediments i als records continuen a dalt, sobre el que s'ha de tocar.
- **Records seguits:** el record següent s'espera a un costat fins que l'anterior ja s'ha resolt. Així els noms no se sobreposen.

## Canvis de la versió 2.2 (el fons marí)

- **Es veu que puja:** el fons ara té capes que es mouen a velocitats diferents:
  - parets de roca llunyanes i properes, amb algues que es mouen amb l'aigua;
  - bancs de peixos;
  - partícules;
  - **la corda guia de l'apnea**, amb una marca a cada metre i un rètol cada 5 m (40 m, 35 m…). Substitueix el medidor de profunditat de la dreta.
- **Moviment de la pujada:** ara va a 67 píxels de món per segon. Segueix la profunditat de la cançó (40 m → 0 m) i cada aleta encertada li dona una empenta. Mai no torna enrere.
- **Animals que passen lluny, amb una vora de llum:**
  - una balena a la intro;
  - una tortuga a la 2a estrofa;
  - una manta a la 1a tornada;
  - meduses lluminoses al tram tranquil (1:51–2:05);
  - una balena a la 2a tornada;
  - una balena amb la cria als «moments de felicitat»;
  - una tortuga i una manta a la 3a tornada.
- **La llum de la superfície:** a partir dels ~14 m es veuen les càustiques (el dibuix de llum de les onades). Els raigs de llum es mouen més a poc a poc, els colors de les profunditats són una mica més clars i hi ha una vinyeta suau a les vores.

## Canvis de la versió 2.1

- **Es nota que puja:** les partícules de l'aigua baixen més de pressa i s'allarguen segons la velocitat, i les bombolles que deixa queden enrere.
- **Cada aleta l'empeny:** el cos fa una estrebada amunt i torna a poc a poc. Les aletes s'allarguen i deixen una estela de bombolles. Els genolls ja no es pleguen.
- **La guia «1 2 ○» surt a dalt** quan el que s'ha de tocar és a dalt (penediments i records), i a baix en les aletes. El «perfecte» surt al costat de la guia.
- **Anell verd = toca; anell vermell = toca i mantén premut.** El cercle de la guia té el mateix color.

## Els minijocs

| Minijoc | Quan | Què fas |
|---|---|---|
| **Aletes** | Pràctica a l'estrofa 1 i les tres tornades | A cada toc, una aleta i puja. «Cap amunt», «ara i aquí» i «cap a la llum» es mantenen premuts (planeja amb els braços amunt). A cada tornada hi ha el número de minuts, gran i suau, al fons |
| **Dir que no** | Estrofa 2 | Baixen els penediments de la lletra («somnis per diners», «dir-ho en calent», «el temps malgastat»…). Toques i es desfan en lletres que pugen com bombolles. L'últim, «t'estimo», neix d'ell i es manté |
| **Records** | Estrofes 3 i 4 | S'acosten llums càlides amb el nom d'un record («els estels que l'han guiat», «l'olor dels fills», «el primer petó»…). Cada record guardat queda girant al seu voltant fins al final. Es mantenen «l'amor incondicional», «la que dona sentit a tot», «l'olor dels fills» i «abraçades» |

Hi ha 74 senyals: 44 d'aletes, 9 de dir que no i 21 de records. 10 es mantenen premudes. Al final surt «Ha valgut la pena?», la nota (Torna-hi, Bé, Molt bé, Perfecte) i els records que has guardat.

## Sincronia (com s'ha fet)

- **Mapa de cops** de l'anàlisi anterior: de mitjana 141 BPM, amb el tempo que es mou a la primera meitat.
- **Atacs mesurats:** he restat la veu aïllada de la mescla per obtenir la base i, a cada cop, he mesurat la força de l'atac i el moment exacte (`eines/accents.py`). A la major part de la cançó, el 1r i el 3r temps de cada compàs són els que més se senten. Per això totes les respostes (i també els dos avisos) cauen en aquests temps. Dins de cada tram, el programa tria el que té l'atac més clar.
- Els atacs reals arriben uns **12 ms després** del mapa de cops (mesurat en la pujada de l'ona dels 120 cops més forts). El joc fa servir l'atac mesurat de cada resposta.
- **Trams sense bateria** (intro, 1:51–2:05 i 3:19–3:33): a l'intro no hi ha senyals. Al primer tram tranquil surt el cartell «Records». Al segon només hi ha tres senyals, posades sobre els acords que se senten (força de l'atac entre 0,96 i 1,23; l'atac més fort d'aquell tram en un 1r o 3r temps és 1,23).
- Totes les 74 respostes cauen en un atac clar de la base: la força mínima és 0,56 i la mitjana 1,10 (la mitjana de tots els cops de la cançó és 0,72).
- Finestres (a dalt de `joc.js`, `WIN`): perfecte ±60 ms, bé ±125 ms.

## Fitxers

| Fitxer | Què és |
|---|---|
| `index.html` | Pàgina, estils i pantalles |
| `nucli.js` | Base comuna: rellotge d'àudio, càrrega de l'MP3, calibratge, pausa |
| `joc.js` | Els minijocs i els dibuixos |
| `nivell.js` | Mapa de cops, inici de cada vers i partitura (generat) |
| `lletra.txt` | La lletra (69 versos) |
| `queden-3-minuts.mp3` | La cançó (9,5 MB) |
| `art/portada.jpg`, `og.jpg`, `icona-*.png`, `manifest.webmanifest` | Portada, imatge per compartir, icones |
| `fonts/` | Montserrat i Cormorant Garamond (llicència OFL) |
| `eines/` | Anàlisi i partitura: `accents.py`, `gen_nivell.py`, `beatmap.json`, `accents.json`, `linies.json`, `separa_veu.py`, `alinea_lletra.py` |

## Publicar-lo (substituint la versió 1)

1. Al repositori `Queden3minuts`, **esborra** `fonts/fredoka-*.woff2` i `fonts/OFL-Fredoka.txt` (ja no s'utilitzen).
2. **Add file → Upload files**: arrossega-hi tot el contingut d'aquesta carpeta, carpetes incloses. **Commit changes**.
3. Serà a **https://fobdbat.github.io/Queden3minuts/** (si el repositori canvia de nom, canvia `og:image` i `og:url` a l'`index.html`).

No porta comptador de visites. Els enllaços de Spotify i YouTube són a dalt de `joc.js` (`LINKS`).

## Canviar la partitura

Les senyals són a `eines/gen_nivell.py`, una línia per senyal: per exemple `line('m', 33, "els estels que l'han guiat")` (record lligat al vers 33) o `chain('a', [51, 52, 53])` (tres aletes seguides). Després, des de la carpeta del joc: `python3 eines/gen_nivell.py nivell.js`. El script s'atura si dues senyals es trepitgen.

## Proves

- `index.html?demo` — es juga sol (també amb «Mode passeig»).
- `index.html?t=150` — comença al segon 150.
- `index.html?dt` — mostra l'error de cada toc en ms en lloc de «perfecte».
- `index.html?demo&rapid=10` — partida sencera sense so, 10 vegades més ràpida.

## Què està comprovat i què no

**Comprovat** (Chrome sense pantalla, 390 × 844, 360 × 640 i 1280 × 720):
- Partida automàtica sencera fins a la pantalla final: 74 de 74 perfectes, 22 llums guardades (21 records i «t'estimo») i cap error de consola.
- Captures de cada minijoc, de les tornades, del final blanc i de totes les pantalles.
- Reproducció real de l'MP3 amb el rellotge d'àudio: 6 segons, sense errors.

**No comprovat — cal que ho miris tu:**
- Cap mòbil real ni Safari.
- No he escoltat la cançó amb el joc: els atacs els he mesurat, però no sé si «se senten» prou al 1r i al 3r temps en tots els trams, sobretot als dos trams tranquils.
- Si la dificultat és la bona per a una persona i si l'avís visual s'entén sense cap so.

© EMS – www.europemultimediaservice.com · Cançó: «Queden 3 minuts» © U.P
