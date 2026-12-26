# Rules for every AI working on GuGu Agents

Read `PLAN.md` for what the game is and `TASKS.md` for what to do next. In-game text is English. Talk to the owner in Romanian, briefly.

**Before each task, tell the owner in one line which tool, which model tier and which effort fit it** (table in `TEAM.md`), naming the model that is current that day. Do the same for the next task when you finish.

## Roles and folders

| Role | Who | Owns |
|---|---|---|
| Engineer | Claude | `src/`, `tests/`, `tools/` |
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
4. Feathers are never sold for Robux. Nobody pays Robux before knowing exactly what they get: a Robux egg shows its pigeon and price first, then the player hatches it or leaves it. Free spins come only from playing; no purchase gives, unlocks or adds one. Current odds are always on the machine.
5. Every Robux price is between 10 and 90. A paid item is granted exactly once, and the receipt is confirmed only after the save succeeds. No countdown offers, no begging, no "almost won" tricks.
6. Phones first: large buttons, small messages at the side, nothing in the middle of the screen.
7. Rounds always end by themselves.
8. No copied names, models, music or art. No free models that contain scripts.
9. No betting: a ghost's guess has no stake. Nothing looks like a casino. Never write "hangout" in the title or description.

## Graphics level

Smooth cartoon: picture B in `img/graphics.jpg`, and `mockup/` for the exact look. Rounded shapes, bright colours, warm daylight. No blocky stand-ins, no photo textures.

| Thing | Budget |
|---|---|
| Plaza on a phone, most crowded view | 500 draw calls, 500,000 triangles |
| Round on a phone | 400 draw calls, 300,000 triangles |
| Flock pigeon: natural proportions, one mesh, the same for birds, bots and players | 1,500 triangles, one 256 texture |
| Buddy that follows you: small body, big head, big eyes | 3,000 triangles, one 256 texture |
| Hat or glasses | 1,500 triangles |
| Building | 8,000 triangles |
| Textures | 1024 for the shared atlas, 512 for signs, 256 for the rest |

- `LightingStyle` Realistic, `PrioritizeLightingQuality` off, at most four lights with shadows, `CastShadow` off on small parts.
- Streaming on, `RenderFidelity` Automatic, simple collision boxes, little transparency.
- At most one particle emitter per buddy. Effects stop when the owner is far away.
- Check with the MicroProfiler and the render stats in Studio, then on a real phone.

## Models

- One file per model: `assets/<group>/<Name>.rbxmx`, with a `PrimaryPart` and no scripts.
- Keep the source next to it (`.glb` or `.blend`, textures as `.png`): the `.rbxmx` only points to uploaded meshes.
- Every part anchored. Collision only where a player should be stopped. Reuse meshes and materials.
- Buddies have separate Body, Head, WingL, WingR, FootL, FootR and Tail, so that code can animate them.
- Avatars are about 5 studs tall; pigeons in a round are about 2. Front faces -Z.
- Attachment and item names come from `Contracts.luau`, spelled exactly the same.

## Done means

- The task's "Done when" line is true and was tried, not assumed.
- The pull request says what was tested, how, and what was not tested.
- The other role reviewed it once and the fixes were confirmed.

## Review guidelines

Report only real problems: broken game rules above, bugs, exploits, lost purchases, slowness on phones, wrong names. Skip matters of taste. If you still disagree after one round of fixes, each side writes two sentences and the owner decides.
