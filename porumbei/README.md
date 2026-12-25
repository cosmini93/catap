# Operațiunea Gugu

Joc 3D pentru telefon, fără instalare: ești un spion ascuns într-un stol de porumbei și trebuie să-i descoperi pe cei șapte agenți rivali înainte să te descopere ei. Se joacă singur sau cu până la opt oameni, într-o cameră cu cod.

Rulează direct din fișiere statice, fără build:

    python3 -m http.server 8000

apoi deschide `http://localhost:8000/porumbei/` (din rădăcina repo-ului).

- `js/game.js`: regulile, stolul și agenții rivali; dificultatea se reglează în `LEVELS`
- `js/maps.js`: cele trei hărți și coliziunile
- `js/pigeons.js`: porumbeii, armele și pălăriile
- `js/look.js`: materialele, cerul, frunzișul, apa și post-procesarea
- `js/net.js`: camerele cu cod; în pagina Claude prin `room`, pe un site obișnuit prin WebRTC (serverul public PeerJS face doar legătura)
- `js/mirror.js`, `js/wire.js`: jocul văzut de invitați și formatul mesajelor; gazda calculează stolul și focurile
- `js/fx.js`, `js/audio.js`: efecte și sunete sintetizate
- `js/main.js`: camera, comenzile și ecranele
- `vendor/`: three.js 0.180 (MIT), PeerJS 1.5.4 (MIT) și fonturile (OFL)
