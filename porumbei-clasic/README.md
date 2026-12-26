# Operațiunea Gugu clasic

Varianta cu grafica dinaintea celei realiste (desen animat, culori vii), păstrată separat. Regulile, misiunile și comenzile sunt aceleași ca în `../porumbei/`, care e varianta realistă. Progresul și camerele sunt ale ei: nu se amestecă cu cealaltă, iar prietenii trebuie să deschidă aceeași variantă.

Joc 3D pentru telefon, fără instalare: ești un spion ascuns într-un stol de porumbei și trebuie să-i descoperi pe agenții rivali înainte să te descopere ei. Se joacă singur sau cu până la opt oameni, într-o cameră cu cod, unul contra altuia ori împreună.

- Campanie cu 18 misiuni pe șase hărți, fiecare cu trei stele, plus o misiune nouă în fiecare zi.
- Șase feluri de misiuni: găsește-i pe toți, găsește un anumit agent, strânge dosare, apără un porumbel, rezistă fără armă, prinde un agent care își schimbă penele.
- Dosar automat: pui ținta pe un porumbel și vezi ce ai observat despre el. Poți însemna suspecții și nevinovații.
- Șapte gadgeturi, dintre care iei două în rundă.
- Evenimente care îi dau de gol pe agenți: uliul, pisica, pâinea, zborul stolului.
- Pălării, inele și ranguri care se deblochează cu penele strânse.

Rulează direct din fișiere statice, fără build:

    python3 -m http.server 8000

apoi deschide `http://localhost:8000/porumbei-clasic/` (din rădăcina repo-ului). Cu `#test` la sfârșitul adresei, consola primește `window.__g`, cu care se pot porni și controla rundele.

## Unde e fiecare lucru

Regulile

- `js/game.js`: stolul, agenții rivali, suspiciunea și focurile; dificultatea se reglează în `LEVELS`
- `js/missions.js`: misiunile, stelele și misiunea zilei
- `js/clues.js`: dosarul (ce se observă și cât cântărește)
- `js/gadgets.js`, `js/beasts.js`: gadgeturile; uliul, pisica și vrabia
- `js/save.js`, `js/cloud.js`: ce ține minte telefonul și copia din contul Claude al jucătorului

Ecranul

- `js/main.js`: pornește rundele, mută camera, desenează
- `js/ui.js`, `js/hud.js`, `js/input.js`, `js/app.js`: meniurile, afișajul din joc, comenzile, starea comună
- `js/marks.js`, `js/fx.js`, `js/audio.js`: semnele de pe porumbei, efectele, sunetele (sintetizate, fără fișiere)

Grafica

- `js/stage.js`: lumini, umbre, reflexii și cele patru trepte de calitate, alese automat după telefon
- `js/look.js`, `js/textures.js`: materialele, cerul, frunzișul, apa, vremea și post-procesarea
- `js/geo.js`, `js/pigeons.js`, `js/life.js`: modelarea, porumbeii, oamenii și animalele
- `js/world.js`, `js/maps.js`, `js/maps2.js`: constructorul de hărți și cele șase hărți
- `img/`: timbrele din campanie și pălăriile, fotografiate din joc

Cu prietenii

- `js/party.js`: camera; gazda ține runda, ceilalți trimit doar ce fac
- `js/net.js`: legătura; în pagina Claude prin `room`, pe un site obișnuit prin WebRTC (serverul public PeerJS face doar legătura)
- `js/mirror.js`, `js/wire.js`: jocul văzut de invitați și formatul mesajelor

`vendor/` conține three.js 0.180 (MIT), PeerJS 1.5.4 (MIT) și fonturile (OFL).
