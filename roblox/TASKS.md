# Tasks

Studio: free

Status: open, working, review, owner test, done.

Model tiers, explained in `TEAM.md`: fast = rapid, main = principal, strong = puternic. Tell the owner the current name of the model before starting.

## Step 0: try the workflow

| # | Task | Role | Model, effort | Done when | Status |
|---|---|---|---|---|---|
| 0.1 | Project skeleton and `Contracts.luau`: names of items, places, attachments | Engineer | main, medium | the project opens in Studio without errors | open |
| 0.2 | Park bench model | Builder | main, low | it loads, stands on the ground and can be walked around | open |
| 0.3 | Script that places the bench from the contract | Engineer | main, low | the bench appears when the game starts | open |

## Step 1A: one good round

| # | Task | Role | Model, effort | Needs | Done when | Status |
|---|---|---|---|---|---|---|
| 1.1 | Flock pigeon with walk, peck, coo, fly | Builder | strong, medium | 0.1 | 50 of them move smoothly on a phone, within the budget | open |
| 1.2 | Park map | Builder | main, medium | 0.1 | a player can cross it without getting stuck | open |
| 1.3 | Flock behaviour and bots | Engineer | main, high | 0.1 | bots can be told apart only by behaviour | open |
| 1.4 | Round: start, shooting, suspicion, end, results | Engineer | main, high | 1.3 | ten rounds in a row end by themselves | open |
| 1.5 | Phone controls and small side messages | Engineer | main, medium | 1.4 | the owner finishes a round on a phone | open |

## Step 1B: the plaza

| # | Task | Role | Model, effort | Needs | Done when | Status |
|---|---|---|---|---|---|---|
| 1.6 | Plaza, following `mockup/` and `img/` | Builder | strong, medium | 1A | it matches the pictures and stays within the budget on a phone | open |
| 1.7 | Solo portal, turning into a pigeon, return | Engineer | main, medium | 1.4 | there and back five times without errors | open |
| 1.8 | Saving Feathers, items, buddies and free spins | Engineer | main, high | 1.4 | nothing is lost after leaving and rejoining | open |

## Step 1C: shops and eggs

| # | Task | Role | Model, effort | Needs | Done when | Status |
|---|---|---|---|---|---|---|
| 1.9 | Tool that turns the buddies in `mockup/js/buddies.js` into `.glb` files with separate parts and one baked 256 texture | Engineer | main, high | 0.1 | Dusty and Galaxy Gugu look like `img/buddies.jpg` in Studio, within the budget | open |
| 1.10 | All 30 buddies, six eggs, the clock with Mama Gugu | Builder | strong, medium | 1.6, 1.9 | they match `img/clock.jpg` and `img/buddies.jpg` on a phone | open |
| 1.11 | First Classic and Premium shop items | Builder | main, medium | 1.6 | each looks right on an avatar and on a phone | open |
| 1.12 | Shop screens, try-on, Feathers purchases | Engineer | main, medium | 1.8 | an item bought with Feathers stays bought | open |
| 1.13 | Robux purchases and donations | Engineer | main, high; the other role reviews with strong, high | 1.12 | test purchases are granted once, also when the server stops midway | open |
| 1.14 | Egg-o-Matic, as in `mockup/eggs.html`: wheel, free spins, album | Engineer | main, high | 1.10, 1.13 | odds over 10,000 test eggs match the table; no path pays Robux before the pigeon is shown; no purchase adds a spin | open |
| 1.15 | Buddies that follow you, one or the whole gang | Engineer | main, medium | 1.10 | 16 players with five buddies each stay within the plaza budget | open |
