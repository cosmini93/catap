# Rules for every AI working on GuGu Agents

Read `PLAN.md` for what the game is and `TASKS.md` for what to do next. In-game text is English. Talk to the owner in Romanian, briefly.

## Roles and folders

| Role | Who | Owns |
|---|---|---|
| Engineer | Claude | `src/`, `tests/` |
| Builder | ChatGPT / Codex | `assets/`, `art/` |
| Shared | either, with the other's review | `src/shared/Contracts.luau`, `TASKS.md` |

- Change only files you own. If you need something elsewhere, add a task for the other role.
- One task, one branch, one pull request. Never push to the main branch. Only the owner merges.
- Only one agent works in Roblox Studio at a time. Write `Studio: <role>` at the top of `TASKS.md` when you start and clear it when you finish.
- Studio is not the source of truth. Export models to `assets/` before you finish, or the work does not count.

## Game rules nobody may break

1. The server decides movement, shots, suspicion, Feathers and purchases. Never trust the client.
2. Nothing sent to a client may reveal who is an agent: no attributes, names, tags, distinct models or extra remotes.
3. Robux buys looks only. Same damage, speed, size and sound range as the free item.
4. Feathers are never sold for Robux. Nothing random is sold for Robux. Egg odds are shown on the machine.
5. Every Robux price is between 10 and 90. A paid item is granted exactly once, and the receipt is confirmed only after the save succeeds.
6. Phones first: large buttons, small messages at the side, nothing in the middle of the screen.
7. Rounds always end by themselves.
8. No copied names, models, music or art. No free models that contain scripts.

## Models

- One file per model: `assets/<group>/<Name>.rbxmx`, with a `PrimaryPart` and no scripts.
- Every part anchored. Collision only where a player should be stopped. Reuse meshes and materials.
- Avatars are about 5 studs tall; pigeons in a round are about 2. Front faces -Z.
- Attachment and item names come from `Contracts.luau`, spelled exactly the same.

## Done means

- The task's "Done when" line is true and was tried, not assumed.
- The pull request says what was tested, how, and what was not tested.
- The other role reviewed it once and the fixes were confirmed.

## Review guidelines

Report only real problems: broken game rules above, bugs, exploits, lost purchases, slowness on phones, wrong names. Skip matters of taste. If you still disagree after one round of fixes, each side writes two sentences and the owner decides.
