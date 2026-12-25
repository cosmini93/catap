# Operațiunea Gugu

Joc 3D pentru telefon, fără instalare: ești un spion ascuns într-un stol de porumbei și trebuie să-i descoperi pe cei șapte agenți rivali înainte să te descopere ei.

Rulează direct din fișiere statice, fără build:

    python3 -m http.server 8000

apoi deschide `http://localhost:8000/porumbei/` (din rădăcina repo-ului).

- `js/game.js`: regulile, stolul și agenții rivali; dificultatea se reglează în `LEVELS`
- `js/maps.js`: cele trei hărți și coliziunile
- `js/pigeons.js`: porumbeii, armele și pălăriile
- `js/fx.js`, `js/audio.js`: efecte și sunete sintetizate
- `js/main.js`: camera, comenzile și ecranele
- `vendor/`: three.js 0.180 (MIT) și fonturile (OFL)
