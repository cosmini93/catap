# Joc Roblox cu porumbei spioni: planul

Jocul e în engleză. Planul e în română; textele care apar în joc sunt în engleză.
Numerele sunt puncte de pornire, de reglat după primele runde jucate cu oameni.

## Ideea pe scurt

În lobby ești avatarul tău. La start devii porumbel, într-un stol în care majoritatea sunt porumbei adevărați, conduși de joc. Te porți ca ei, îi observi pe ceilalți și îi scoți pe agenții ascunși înainte să te găsească ei.

Nume de lucru: **GuGu Agents** (de verificat dacă e liber). „GuGu Pigeon Agents” conține întreg numele jocului Pigeon Agents de pe Steam, deci riscă o reclamație și confuzie la căutare.

## 1. Lobby: „Pigeon Plaza”

![Lobby](img/lobby.jpg)

Piață rotundă de oraș vechi, după-amiază caldă, culori vii. Totul stă pe un cerc în jurul fântânii, așa că nimeni nu se rătăcește. Macheta 3D e în `mockup/`, iar tonomatul de ouă se poate și încerca, în `mockup/eggs.html`.

- **Intrarea:** jucătorul apare în față, cu fântâna și cele patru portaluri drept înainte.
- **Fountain:** în mijloc, cu statuia porumbelului cu fedora, semnul jocului.
- **Portals:** patru căsuțe de porumbei, cu atât mai mari cu cât intră mai mulți. Deasupra scrie câți sunt și în cât timp pornește.
- **Award boards:** patru panouri, câte două de fiecare parte a portalurilor (punctul 6).
- **Hat Shop, Optics:** în stânga. **Armory, Gadget Lab:** în dreapta. Fiecare are pe acoperiș obiectul uriaș pe care îl vinde.
- **Pigeon School:** în stânga intrării, primul lucru lângă un jucător nou.
- **Agents of the Day:** podium în dreapta intrării, cu avatarele primilor trei.
- **Egg-o-Matic:** un ceas cu cuc uriaș, în spatele intrării, cu trei ouă pe pene într-o parte și trei pe Robux în cealaltă (punctul 8).
- **Porumbei adevărați** peste tot: fug când alergi prin ei, vin când le arunci pâine.
- Mai târziu: **Trophy Roof**, unde se ajunge sărind, și **Quest Board** cu misiunile zilei.

## 2. Portaluri

| Portal | Oameni | Total agenți, cu boți | Numărătoare |
|---|---|---|---|
| Solo | 1 | 8 | pornește imediat |
| Duo | 2 | 8 | 10 s |
| Squad | 3–6 | 8 | 15 s |
| Big Flock | până la 16 | 16 | 20 s |

- Locurile goale se umplu cu boți, deci nimeni nu rămâne blocat în așteptare.
- Prietenii intră împreună: conducătorul grupului pășește în portal, ceilalți vin cu el.
- Fiecare rundă rulează pe serverul ei, separat de lobby.
- La final: **Play again** cu același grup sau **Back to plaza**.

## 3. Votul

Două voturi scurte, unul după altul, câte 8 secunde: întâi harta, apoi modul. Se aleg din trei variante; harta tocmai jucată nu apare. La egalitate decide zarul. La Solo alegi direct.

### Hărți
Park, Old Square, Train Station, Rooftops, Harbor, Winter Market. Lansarea începe cu Park; restul vin pe rând.

### Moduri
- **Agents:** fiecare pentru el. Toți sunt agenți ascunși; câștigă ultimul rămas sau cel cu cele mai multe găsite când expiră timpul. La Duo și Squad se poate juca și **Co-op**, împreună împotriva boților.
- **Spies:** două echipe. Spionii adună în secret trei dosare; vânătorii au arme și trebuie să-i găsească. Un porumbel nevinovat împușcat îl costă pe vânător timp și un glonț.

Mai târziu, câte unul pe actualizare:
- **Chameleon:** un singur agent care își schimbă penele.
- **Protect the Pigeon:** un porumbel alb de apărat.
- **Double Agent:** în echipa ta, unul lucrează pentru ceilalți.
- **Infection:** cine e găsit trece de partea vânătorilor.

## 4. Runda

1. Trei secunde în care vezi cum arăți: culoarea penelor și inelul.
2. 3 minute, 34 de porumbei adevărați. Când rămâne un sfert din timp, stolul începe să plece.
3. Ultimele 20 de secunde sunt duelul final, apoi **runda se termină singură**.
4. Reluare cu încetinitorul a ultimului agent găsit, apoi recompensele.

- **Butoane:** Peck, Coo, Fly, Binoculars, Shoot și două gadgeturi. Gândite întâi pentru telefon.
- **Suspiciunea** crește când alergi, stai nemișcat prea mult sau nu faci ce face stolul. Demascarea ține 3,5 secunde.
- **Evenimente** care îi dau de gol pe agenți: guguit în cor, zborul stolului, pâinea, uliul, pisica.
- **Mesaje** mici, pe margine, niciodată în centrul ecranului.
- **Gazda unei runde private** alege cu sau fără indicii ajutătoare.
- **Cine e scos alege:** **Stay as ghost** sau **Back to plaza**. Butonul de ieșire rămâne la vedere tot timpul cât ești fantomă, iar penele câștigate până atunci se păstrează.
- **Fantoma** zboară liber, ghicește câștigătorul (fără miză), votează cel mai convingător porumbel și poate speria stolul o singură dată. Nu poate vorbi cu cei vii și nu află cine e agent, ca să nu-i poată spune unui prieten.

## 5. Antrenamentul: „Pigeon School”

Cinci lecții scurte, fiecare cu recompensă o singură dată:
1. **Walk like a pigeon:** mers, pauze, ciugulit.
2. **Follow the flock:** răspunzi la timp la guguit și la zbor.
3. **Spot the fake:** trei porumbei, unul e agent.
4. **Target practice:** ținte de carton.
5. **Final exam:** te ascunzi 30 de secunde de un instructor.

Alături, un colț liber unde încerci orice gadget înainte să-l cumperi. Lecțiile nu sunt obligatorii; prima rundă a unui jucător nou are oricum boți ușori și indicii pornite.

## 6. Premii și clasamente

La sfârșitul rundei se dau premii, cu numele câștigătorilor. Fiecare premiu câștigat adună un punct în clasamentul lui.

| Premiu | Pentru |
|---|---|
| Best Actor | cel mai convingător porumbel, votat de fantome; fără destule fantome, cel cu suspiciunea cea mai mică |
| Sharpest Eye | cei mai mulți agenți găsiți |
| Deep Cover | nedemascat toată runda |
| Pigeon Friend | niciun porumbel nevinovat împușcat și cel puțin un agent găsit |
| Fortune Teller | fantoma care a ghicit câștigătorul |

- Panourile arată locul, numele jucătorului și scorul, cu **This week** și **All time**. Locul tău apare mereu jos, chiar dacă nu ești între primii.
- În lobby stau la început Best Actor, Sharpest Eye, Deep Cover și Top Supporters.
- Se numără doar rundele cu cel puțin patru oameni, altfel clasamentul s-ar umple jucând singur cu boții.
- Primii trei ai zilei au avatarul pe podium.

## 7. Pene și magazin

Moneda se numește **Feathers** și se câștigă jucând.

| Faptă | Feathers |
|---|---|
| Rundă terminată | 15 |
| Agent găsit | 10 |
| Victorie | 20 |
| Nedemascat toată runda | 10 |
| Porumbel nevinovat împușcat | −5, niciodată sub zero pe rundă |
| Prima rundă terminată a zilei | 50 |

După o simulare cu jucători închipuiți, o rundă aduce cam 18 Feathers unui începător, 32 unui jucător mediu și 52 unuia foarte bun. Fiecare rundă terminată dă și o învârtire gratuită la ouăle cu Robux (punctul 8).

### Două serii în fiecare magazin

Fiecare magazin are raftul **Classic**, cu pene, și raftul **Premium**, cu Robux. Ambele există de la prima versiune. Premium e raftul spectaculos: haios sau periculos la vedere, cu animații, sunete și efecte.

| Magazin | Classic, în Feathers | Premium, în Robux |
|---|---|---|
| Hat Shop | Fedora (gratuită), Beret, Chef, Top Hat, Crown: 100–1500 | Funny: Flying Pizza, Toilet Paper Turban. Dangerous: Shark Bite, Flaming Skull: 15–75 |
| Optics | Aviators, Monocle, 3D Glasses: 100–800 | Funny: Googly Eyes, Disco Shades. Dangerous: Laser Eyes, Cyber Visor: 10–59 |
| Armory (aspectul armei) | Wooden, Water Pistol, Umbrella, Golden: 200–1200 | Funny: Banana Blaster, Rubber Chicken. Dangerous: Dragon Cannon, Plasma Beak: 25–89 |
| Gadget Lab (aspectul gadgetului) | Tin Radar, Striped Smoke: 150–500 | Funny: Disco Radar, Confetti Firecracker. Dangerous: Dragon Smoke, Shark Decoy: 10–59 |
| Egg-o-Matic | Classic, Farm și Dino Egg: 100, 250 și 500 | Snack, Hero și Legend Egg: 20, 50 și 90 |
| Pene și gesturi | Snow White, Midnight, Moonwalk, Opera Coo: 150–2000 | Funny: Rainbow Glitter. Dangerous: Lava Feathers: 19–79 |

- **Periculos la vedere, egal în rundă.** Un Dragon Cannon arată și sună altfel, dar trage exact ca pistolul simplu. Gadgeturile în sine se iau numai cu pene. Dacă Robux ar aduce victorii, ceilalți jucători ar pleca.
- În lobby poți proba orice obiect 30 de secunde înainte să-l cumperi.
- Mai târziu: obiecte Premium noi și pachete, care rămân apoi în magazin. Fără oferte cu ceas: îi grăbesc pe copii și ridică vârsta recomandată în Europa.

### Gadgeturi, cel mult două pe rundă

| Gadget | Ce face | Preț |
|---|---|---|
| Radar | câți agenți sunt aproape | gratuit |
| Bread | porumbeii adevărați vin la masă | gratuit |
| Firecracker | sperie stolul; cine fuge târziu e suspect | 150 |
| Informant | arată trei păsări, una sigur e agent | 300 |
| Smoke | te ascunde câteva secunde | 450 |
| Decoy | porumbel de tablă care atrage focuri | 700 |
| X-Ray | spune sigur ce e pasărea din țintă | 1000 |

Pălăriile văzute de toți ar da agenții de gol. De aceea, **în rundă le vezi doar tu**; ceilalți le văd în lobby, la demascare, în reluare și pe podiumul câștigătorilor.

### Robux, de la început
- Raftul Premium din fiecare magazin și ouăle Snack, Hero și Legend. La lansare: câte două obiecte Premium de magazin; restul vin pe rând.
- **Penele nu se vând pe Robux.** Altfel și ouăle cu pene ar deveni noroc plătit, cu regulile lui.
- **Supporter Statue:** donații cu mulțumire în lobby și locul în Top Supporters, fără avantaje.
- Server privat pentru prieteni.
- **Toate prețurile sunt între 10 și 90 Robux**, inclusiv donațiile (10, 25, 50, 90) și serverul privat. Cumpărăturile se pot încerca în Roblox Studio fără Robux adevărați.
- Un obiect plătit trebuie să ajungă la jucător o singură dată și să rămână al lui, chiar dacă serverul cade în acel moment. De aceea salvarea vine odată cu magazinul, la pasul 1.

## 8. Egg-o-Matic: porumbelul care te urmează

![Egg-o-Matic](img/clock.jpg)

Un ceas cu cuc uriaș. Cadranul e o roată cu 20 de semințe de floarea-soarelui și cu portretele porumbeilor. În căsuța cucului stă **Mama Gugu**, cu bigudiuri și ochelari.

1. Alegi un ou, iar roata se învârte.
2. Mama Gugu pândește semințele, ciugulește una și o înghite. GULP!
3. Se umflă și, BLOP, oul cade în cuib.
4. Oul crapă într-un nor de pene, iar porumbelul se ține după tine prin piață.

Totul ține cam 7 secunde, sau 3 dacă atingi ecranul. Serverul trage la sorți înainte să pornească roata, deci animația doar arată rezultatul. Nu are trucuri de tipul „aproape ai câștigat”.

![Povestea unui ou](img/story.jpg)

### Șase ouă, câte cinci porumbei

![Cei 30 de porumbei](img/buddies.jpg)

| Ou | Preț | Porumbei |
|---|---|---|
| Classic Egg | 100 Feathers, primul e gratuit | Dusty, Ginger, Freckles, Snowy, Golden Gugu |
| Farm Egg | 250 Feathers | Moo, Oinker, Woolly, Cluck, Uni-Coo |
| Dino Egg | 500 Feathers | Stego-Coo, Tricera-Peck, Raptor Ray, Ptero-Pidge, Pidge Rex |
| Snack Egg | 20 Robux | Toasty, Sprinkles, Pizza Pidge, Popcorn Pete, Burger Baron |
| Hero Egg | 50 Robux | Sheriff Beak, Astro Coo, Captain Peck, Shadow Ninja, Baron von Coo |
| Legend Egg | 90 Robux | Robo Beak, Thunder Talon, Frost Phoenix, Lava Drake, Galaxy Gugu |

- **Șanse:** 35% Common, 30% Uncommon, 20% Rare, 10% Epic, 5% Mythic, adică 7, 6, 4, 2 și 1 din cele 20 de semințe. Se văd mereu sub roată.
- **Fără dubluri:** porumbelul pe care îl ai dispare de pe roată, iar șansele rămase se arată la zi. După cinci ouă ai toată seria.
- **Fiecare are un număr al lui:** Shadow Ninja dispare într-un nor, Lava Drake suflă foc fără să lovească, Popcorn Pete pocnește când sari.
- **Seria completă** îți dă toată gașca: cei cinci merg după tine în șir.
- În rundă porumbelul așteaptă acasă, altfel te-ar da de gol. Când ești fantomă, îți ține companie.
- Mai târziu, teme noi la aceleași prețuri: Ocean, Candy, Spooky, Snow.

### Cât adună un jucător

| Jucător, 6 runde pe zi | Classic, 100 | Farm, 250 | Dino, 500 | Toate cele 15 |
|---|---|---|---|---|
| Începător | 15 minute | 41 de minute | 85 de minute | 27 de zile |
| Mediu | 10 minute | 29 de minute | 56 de minute | 18 zile |
| Foarte bun | 7 minute | 20 de minute | 37 de minute | 12 zile |

Numerele vin din aceeași simulare; se reglează după primele runde adevărate.

### Ouăle cu Robux: întâi roata, apoi plata

- **Cu pene:** plătești, roata se învârte, oul crapă pe loc.
- **Cu Robux:** roata e gratuită. Primești o învârtire la fiecare rundă terminată și poți strânge trei. Oul e transparent: vezi cine doarme în el și cât costă. Îl scoți cu 20, 50 sau 90 Robux ori îl lași în cuib, unde te așteaptă până învârți iar același ou.
- După 10 învârtiri la un ou îți alegi singur porumbelul.
- Învârtirile nu se vând și nu vin la pachet cu nicio cumpărătură.

**De ce așa.** Când plătești înainte să știi ce iese, Roblox îl numește „paid random item”, iar în Europa jocul primește din oficiu PEGI 16. Ar rămâne pe dinafară chiar copiii pentru care sunt gândite ouăle. Cu roata întâi, fiecare cumpără un porumbel pe care îl vede.

**Cealaltă variantă,** plata înainte de roată, se poate face, cu prețul acesta: 16+ în Europa și oul ascuns în țările unde nu e permis. Amândouă se pot încerca în machetă; decizia e a ta.

## 9. Grafica

![Trei niveluri de grafică](img/graphics.jpg)

**Nivelul ales: B, cartoon neted.** Forme rotunjite, culori vii, lumină caldă de zi, umbre moi.

- Se potrivește cu avatarurile Roblox. Lângă un porumbel realist, avatarul pare lipit peste poză.
- Merge pe telefoane modeste. 150 de porumbei realiști trec singuri de un milion de triunghiuri, cât dă ghidul Roblox ca exemplu pentru toată scena.
- Violența desenată primește de obicei o clasificare mai mică decât cea realistă.

**Două feluri de porumbei.** În rundă, proporții naturale și același model pentru toți, ca agentul să nu se vadă. În lobby, porumbelul care te urmează e mic, cu cap mare și ochi mari.

| Ce | Limită |
|---|---|
| Piața pe telefon, în cel mai aglomerat unghi | 500 de desenări, 500.000 de triunghiuri |
| Runda | 400 de desenări, 300.000 de triunghiuri |
| Porumbel din stol | 1.500 de triunghiuri, o formă, o textură de 256 |
| Porumbel care te urmează | 3.000 de triunghiuri, o textură de 256 |
| Pălărie sau ochelari | 1.500 de triunghiuri |
| Clădire | 8.000 de triunghiuri |
| Texturi | 1024 pentru cea comună, 512 pentru firme, 256 pentru rest |

O „desenare” e o comandă dată plăcii grafice; obiectele identice se desenează împreună. Limitele sunt cel mult jumătate din exemplul Roblox pentru un telefon modest, ca să rămână loc pentru jucători și efecte. Am verificat în machetă că porumbeii reduși la aceste limite arată aproape la fel; în Roblox încă nu.

## 10. Alte idei adunate

**Ca să revină**
- Trei misiuni pe zi: „Get 2 agents without missing”, „Survive the hawk twice”. Cine lipsește o zi nu pierde nimic.
- Ranguri: Hatchling, Courier, Field Agent, Spymaster, Head Pigeon.
- Album de timbre: câte trei stele pe fiecare hartă, din campania existentă.
- Sezoane: Winter Market iarna, dovleci toamna.

**Ca să râdă și să povestească**
- **Transformarea:** un nor de pene la intrarea în portal, din avatar în porumbel, iar la demascare invers.
- **Entrance of the winner:** câștigătorul se întoarce în lobby purtat de stol, cu numele lui deasupra pieței.
- **Coo button:** în lobby poți gugui; dacă guguie zece jucători deodată, tot stolul își ia zborul.
- **Pet pigeon:** porumbelul tău din Egg-o-Matic poate purta o pălărie de-a ta.
- **Hidden crumbs:** cinci firimituri ascunse în lobby în fiecare zi, câteva Feathers.
- **Group photo** înainte de start, cu toți cei din portal.
- Titlu amuzant la final: „Shot 4 innocent pigeons”, „Ate for 90 seconds”.
- Oameni pe hartă care dau de mâncare porumbeilor sau îi aleargă.

**Ca hărțile să conteze**
- Park: bătrâna cu pâinea. Train Station: trenul sperie stolul. Rooftops: vântul mută porumbeii.
- Harbor: pescăruși care fură pâinea. Winter Market: urme în zăpadă. Old Square: clopotul face stolul să zboare.

**De evitat**
- Prea multe butoane pe telefon.
- Eliminare urmată de plictiseală: runde scurte și fantome cu rol.
- Cozi goale: de aceea patru portaluri, nu șapte.

## 11. Cum se construiește

- **Echipa:** Claude, ChatGPT și tu; cine ce face scrie în `TEAM.md`.
- **Limbaj:** Luau, ținut ca fișiere aici și trimis în Roblox Studio cu Rojo.
- **Locuri:** Plaza și Match, în același joc. Match încarcă harta votată.
- **Serverul decide tot:** mișcare, focuri, suspiciune, pene, cumpărături.
- **Secretul rămâne secret.** Tot ce ajunge pe telefonul unui jucător poate fi citit de trișori. De aceea:
  - toți porumbeii sunt modele la fel, mutate de server;
  - avatarul adevărat e scos din scenă pe durata rundei;
  - telefonul primește doar poziții și gesturi, niciodată cine e agent;
  - numele, bulele de chat și vocea nu apar deasupra porumbeilor.
- **Telefoane:** mișcările fine ale porumbeilor se calculează pe telefon, iar serverul trimite doar strictul necesar.
- **Grafica:** cartoon neted, cu limitele de la punctul 9.

### Pași

| Pas | Ce iese | Când e gata |
|---|---|---|
| 1A | Harta Park, o rundă Agents cu boți, comenzi de telefon | o rundă întreagă merge pe telefon |
| 1B | Plaza, portalul Solo, salvarea penelor | intri, joci, te întorci cu penele câștigate |
| 1C | Magazinele cu Classic și Premium, Egg-o-Matic, porumbelul care te urmează | un obiect cumpărat de probă rămâne după ieșire |
| 2 | Duo, Squad, Big Flock, votul, fantomele, servere separate | șase oameni joacă trei runde la rând |
| 3 | Pigeon School, premii și clasamente, podiumul | numele corecte apar pe panouri |
| 4 | Modul Spies și încă două hărți | votul are ce alege |
| 5 | Misiuni zilnice, firimituri, sezoane, obiecte noi | oamenii revin a doua zi |

Pasul 1 răspunde la singura întrebare care contează la început: e distractiv să te prefaci că ești porumbel?

## 12. Lansarea: ce cere Roblox

Regulile Roblox sunt din documentația lor oficială (`github.com/Roblox/creator-docs`), citită pe 26 decembrie 2026. Cele PEGI vin din rezultate de căutare, fiindcă pegi.info nu s-a putut deschide de aici.

| Cine poate juca | Ce trebuie |
|---|---|
| 16+ și prietenii de încredere | cont în regulă, cu vârsta verificată; gratuit |
| 9–15 ani (Roblox Select) | identitate verificată, verificare în doi pași, chestionarul de conținut, 1.000 Robux returnabili sau abonament de cel puțin două luni, apoi 100 de jucători implicați de 16+ în 60 de zile |
| 5–8 ani (Roblox Kids) | la fel, iar conținutul să fie Minimal sau Mild |

- **Deci jocul pornește la 16+** și se deschide pentru copii după ce strânge jucătorii ceruți.
- **Pistoalele** pot ridica clasificarea. Variantă pregătită: aruncătoare de semințe sau de vopsea, cu porumbelul găsit care pleacă într-un nor de pene. Fără sânge oricum.
- **Pariurile sunt interzise**, iar decorul de cazinou ridică vârsta. De aceea fantoma ghicește fără miză, iar roata e un ceas cu cuc.
- **Fără cuvântul „hangout”** în titlu și descriere: jocurile sociale primesc 16+ din oficiu. La noi lobby-ul e sala de așteptare, jocul e runda.
- **Ouăle cu Robux:** la chestionar se întreabă dacă cumperi ceva la întâmplare. Cu roata întâi, răspunsul nostru e nu; de confirmat atunci.
- **Prețuri regionale:** Roblox poate cobori automat prețul în unele țări, cu cel mult 70%. Se poate opri dacă vrei minimum 10 Robux peste tot.
- **Telefoane slabe:** câți jucători și porumbei duce un server se măsoară la pasul 1.
- **Numele și imaginile** trebuie să fie ale noastre, fără nimic din Pigeon Agents.
