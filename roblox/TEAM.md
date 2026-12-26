# Cum lucrăm: tu, Claude și ChatGPT

## Regula de bază

Proiectul din GitHub e singurul adevăr. Claude și ChatGPT nu își vorbesc prin tine, cu texte copiate dintr-o parte în alta. Amândoi citesc aceleași fișiere: planul, regulile și lista de sarcini.

## Cine ce face

| | Răspunde de | Verifică |
|---|---|---|
| **Tu** | ce e distractiv, ce arată bine, prețuri, da sau nu la fiecare pas | jocul, pe telefon |
| **Claude** | codul: runda, boții, serverul, salvarea, cumpărăturile, comenzile | ce construiește ChatGPT: mărime, nume, viteză pe telefon |
| **ChatGPT** | construcția: Plaza, hărți, clădiri, pălării, porumbei speciali, iconițe, afișe | codul lui Claude: greșeli, trișat, cumpărături pierdute |

De ce așa: codul și construcția se ating în puține locuri, deci pot merge în paralel. Cine face nu e cel care verifică, așa că greșelile unuia le vede celălalt.

## Drumul unei sarcini

1. Sarcina stă în `TASKS.md`, cu un singur responsabil și cu „gata când…”.
2. Responsabilul lucrează pe ramura lui și atinge numai folderele lui.
3. Celălalt verifică o dată. Responsabilul repară, iar celălalt confirmă.
4. Tu încerci în Roblox Studio și spui da sau nu.
5. Abia atunci intră în versiunea bună.

**Dacă nu se înțeleg** după o rundă de reparații, îți scriu fiecare varianta lui în două propoziții și alegi tu. Fără discuții lungi între ei.

## Legătura cu Roblox Studio

Studio are o legătură oficială cu Claude Code și cu Codex, partea de programare din ChatGPT. Prin ea pot construi, rula cod și porni o probă direct în Studio. Merge doar pe calculatorul pe care rulează Studio, nu din telefon și nici din pagina web.

O singură regulă: **în Studio lucrează unul singur odată.** Codul și planurile pot merge în paralel.

## Ce model și ce efort

Regula: **pornești pe medium** și urci un singur nivel când o sarcină nu iese din prima sau când o greșeală costă scump. Efort mai mare înseamnă mai lent și mai mult din abonament, nu automat mai bun.

| Sarcina | Claude Code | ChatGPT, în Codex |
|---|---|---|
| Obișnuită: ecrane, comenzi, obiecte, clădiri | Opus 5.6, medium | GPT-6.2 Sol, medium |
| Grea: runda și boții; piața, porumbelul animat | Opus 5.6, high | GPT-6.3 Astra, medium |
| Riscantă: salvare, Robux, trișat | Opus 5.6, high | GPT-6.3 Astra, high, ca verificator |
| Măruntă: texte, prețuri, redenumiri | Sonnet 5.6, low sau medium | GPT-6.2 Sol, low |
| Compară poza din Studio cu macheta | nu e nevoie | GPT-6.1 Terra, medium |
| Blocaj după două încercări | Opus 5.6, xhigh | GPT-6.3 Astra, xhigh |

- Fără `max`, `ultra`, `ultracode` și `persistent`: consumă mult și nu ajută la sarcini mici și clare.
- În Claude Code: `/model opus`, apoi `/effort medium`. În Codex: `/model`, unde alegi și modelul, și efortul.
- O conversație nouă la fiecare sarcină. Una lungă consumă mai mult și încurcă lucrurile.
- La o sarcină grea ceri întâi planul, îl aprobi, apoi lași lucrul.
- Coloana Level din `TASKS.md` spune ce efort cere fiecare sarcină.

Modelele se schimbă des. Dacă unul nu apare la tine, îl iei pe cel recomandat din aceeași listă și păstrezi efortul.

## Pornirea

1. Un proiect GitHub nou și privat, numai pentru joc.
2. Pe calculator: Roblox Studio, Claude Code și Codex.
3. În Studio, la Assistant, în setările MCP: pornești legătura și alegi Claude Code și Codex.
4. În ChatGPT, la Codex: legi proiectul din GitHub.
5. Primul mesaj către ChatGPT:

> Read AGENTS.md, PLAN.md and TASKS.md in this repository. You are the Builder. Start with the first open task assigned to Builder. Before building, tell me in three sentences what you will make and which files you will touch.

## Prima probă

O sarcină mică pentru fiecare, înainte de cele mari: ChatGPT face banca din parc, Claude face codul care o pune la locul ei. Dacă drumul merge cap-coadă, îi dăm drumul la restul.
