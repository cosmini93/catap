# Tasks

Studio: free

Status: open, working, review, owner test, done.

## Step 0: try the workflow

| # | Task | Role | Done when | Status |
|---|---|---|---|---|
| 0.1 | Project skeleton and `Contracts.luau`: names of items, places, attachments | Engineer | the project opens in Studio without errors | open |
| 0.2 | Park bench model | Builder | it loads, stands on the ground and can be walked around | open |
| 0.3 | Script that places the bench from the contract | Engineer | the bench appears when the game starts | open |

## Step 1A: one good round

| # | Task | Role | Needs | Done when | Status |
|---|---|---|---|---|---|
| 1.1 | Pigeon model with walk, peck, coo, fly | Builder | 0.1 | 34 of them move smoothly on a phone | open |
| 1.2 | Park map | Builder | 0.1 | a player can cross it without getting stuck | open |
| 1.3 | Flock behaviour and bots | Engineer | 0.1 | bots can be told apart only by behaviour | open |
| 1.4 | Round: start, shooting, suspicion, end, results | Engineer | 1.3 | ten rounds in a row end by themselves | open |
| 1.5 | Phone controls and small side messages | Engineer | 1.4 | the owner finishes a round on a phone | open |

## Step 1B: the plaza

| # | Task | Role | Needs | Done when | Status |
|---|---|---|---|---|---|
| 1.6 | Plaza, following `mockup/` and `img/` | Builder | 1A | it matches the pictures and runs smoothly on a phone | open |
| 1.7 | Solo portal, turning into a pigeon, return | Engineer | 1.4 | there and back five times without errors | open |
| 1.8 | Saving Feathers and items | Engineer | 1.4 | nothing is lost after leaving and rejoining | open |

## Step 1C: shops

| # | Task | Role | Needs | Done when | Status |
|---|---|---|---|---|---|
| 1.9 | First Classic and Premium items, six Premium pets, first egg pets | Builder | 1.6 | each looks right on an avatar and on a phone | open |
| 1.10 | Shop screens, try-on, Feathers purchases | Engineer | 1.8 | an item bought with Feathers stays bought | open |
| 1.11 | Robux purchases and donations | Engineer | 1.10 | test purchases are granted once, also when the server stops midway | open |
| 1.12 | Egg-o-Matic, hatching, follower pet | Engineer | 1.9, 1.10 | odds over 10,000 test eggs match the table | open |
