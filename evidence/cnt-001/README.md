# CNT-001 kitchen handoff

**Content owner → editor and learning owners, 2026-12-03.** The initial furnished-kitchen handoff passed the physical play checks but left the 20-concept vocabulary binding gate open. The editor and learning owners extended the validated registry and Japanese lookup; CNT-001 is now verified after all kitchen bindings, save/reopen, play and inspection checks passed. CNT-002 remains gated. [Completion verification](verification.json)

## Draft and layout

Open the editor, choose **Load draft** and select [kitchen.draft.json](kitchen.draft.json). **Construction → Open shell in game** opens the furnished world with inspection and vocabulary hunt controls. **Play** opens the isolated preview. The draft uses schema version 1 and the approved version-1 kitchen assets. The original, pre-binding draft had canonical SHA-256 `d57e1c8ba3d3a137a06054ccf528cf79f1fa3fdc1f702c1053a231613b7765f6`; the final bound draft hash is recorded below. [Earlier reopened editor capture](reopened.png) · [Kitchen from the entrance](kitchen.png)

From an empty construction scene the content owner drew a 4 × 4 m footprint, four walls, a 2.6 m ceiling and a 1 m south doorway. The north wall holds cold storage, cupboard, microwave, pull-out drawer and sink. Three table instances serve as work counters. The dining table and chair occupy the west side. The shelf holds a mug, bowl and cutlery. There are 31 physical instances including appliance cases and moving leaves, with all 20 prototype concepts represented. The floor, walls and ceiling are additional structural bodies. [Shell](shell.png) · [Instance IDs, placements and binding results](authoring.json)

All asset placements used the editor palette. The exported draft received rigid-body, collider, joint, container, grab and recovery settings as portable JSON data using the AST-005 prototype behavior and mass values. The editor validated that import and saved the attached file. This extra import was necessary because the placement inspector exposes a subset of the physics components. All work was confined to evidence and project tracking. Prerequisites were [AST-005 prototype results](../ast-005/README.md), [QA-003 editor regression](../qa-003/README.md) and [RND-005 outline results](../milestone-2/outlines.json).

## Browser verification

The original content-owner playtest ran in Chrome 158.0.8127.107 on Windows with Node 24.22.3 at 1440 × 960. The all-20 binding and inspection continuation below was rerun in Chrome 158.0.8127.107 with Node 26.14.0 / pnpm 11.25.0. The repository still requires Node 24.22.x; the current `pnpm check` passed with an engine warning. The latest browser receipt exercises the reopened kitchen through the editor-to-game transfer. [Complete observations and latest disposal receipt](browser.json)

| Check | Observed outcome |
|---|---|
| Door travel | Refrigerator 104.96°, cupboard 104.97°, microwave 104.95° against 105° stops. Each returned within 0.20° of closed. |
| Drawer and aisle | Drawer extended 0.3200 m and closed within 0.005 mm of its start. With the drawer extended, W moved the player 2.67 m from the entrance towards the north work area. The drawer still measured 0.3200 m open at the end. [Aisle](aisle.png) |
| Reach | The normal interaction ray identified all 28 non-case instances from standing or crouched probe positions. The receipt includes each ID and pose, including a crouched sightline to the cupboard mug. |
| Mug movement | E acquired the shelf mug. The physics grip carried it clear of the cupboard and over the dining table. After release and 150 simulation steps its position was (−1.1545, 0.7664, 0.4576) m over the 0.72 m tabletop. [Transferred mug](transferred-mug.png) |
| Individual recovery | Moving the same mug below the world at Y = −10 m triggered recovery on the next physics step. It returned to its authored shelf position (−0.42, 0.50, −1.44) m. The second mug stayed in place. |
| Vocabulary hunt | F opened the table mug's Japanese entry. Starting a hunt and selecting the mug with E produced “Hunt complete! マグカップ · 1 selection.” The sequence used no room reset. [Inspection](inspection.png) · [Hunt](hunt.png) |
| Isolated exit | The editor draft hash and view matched on exit. All nine reported resource and listener counts fell to zero. |

This is an instrumented browser playtest. The aisle, inspection, hunt selection and mug acquisition used keyboard or UI input. Runtime diagnostics applied measured joint impulses, set observation and carry poses, advanced Havok steps, released the held mug, and injected the out-of-bounds loss. The reach probes checked line of sight and interaction distance from the recorded poses. The walking check covered the entrance-to-work-area aisle.

Early layouts revealed interference at the fridge and microwave stops. Moving the fridge away from the side wall, bringing the cupboard forward and shifting the microwave right provided the measured clearances. Cutlery moved to the cupboard shelf after initial drawer placements failed reach checks.

## All-20 vocabulary bindings and inspections · 2026-12-03

The editor validates component references against the full version-pinned `ja-fixture@3` registry in `apps/game/public/packs/ja-fixture-3.json`. It contains the same 20 stable concept IDs used by the authored kitchen, with 20 preferred Japanese senses and English glosses. The editor component UI bound all 31 authored instances: 29 new inspectable components and two pre-existing bindings. Entity IDs and the rest of the draft matched the expected document. [Binding receipt](bindings.json) · [Saved draft](kitchen.draft.json)

The editor saved and reopened schema v1 with canonical hash `72c50384ea745fb4299ace76e348d1366bf0a969beddcbea5cff42ab2fba3a6d`; the unbound draft hash was `d57e1c8ba3d3a137a06054ccf528cf79f1fa3fdc1f702c1053a231613b7765f6`. On the reopened kitchen Chrome inspected every unique concept and asserted the displayed word, reading and gloss, recorded 20 discoveries, and found no page errors. Play exit retained the same canonical hash and released the editor iframe, message listener and all nine runtime counters. Live preview counts were 1 engine, 1 scene, 260 meshes, 2 textures, 40 bodies, 1 input set, 23 containers, 31 handles and 1 preview listener; after exit all were zero. [Browser receipt and screenshots](browser.json)

## CNT-001 verification and reproduction

Status: **verified**. Prerequisites AST-005, QA-003 and RND-005 were verified. Commands in this continuation ran on Node `v26.14.0`, pnpm `11.25.0`, Chrome `158.0.8127.107` on Windows. The repository still requires Node `24.22.x`; `pnpm check` exited 0 with an unsupported-engine warning. No supported version was changed.

| Command | Exit | Result |
|---|---:|---|
| `node evidence/cnt-001/bind.mjs` | 0 | Bound and saved the authored kitchen through the editor UI; reload and full-document comparison passed. |
| `node evidence/cnt-001/play.mjs` | 0 | Physical kitchen checks, all 20 Japanese inspections, discovery count, isolated Play exit, hash preservation and zero-resource receipt passed. |
| `$env:GAME_URL='http://127.0.0.1:4361'; node tests/browser/editor-vocabulary.mjs` | 0 | Vocabulary schema positive, invalid-reference, preferred-sense and Japanese-reading cases passed. |
| `$env:QA_EVIDENCE_DIR='evidence/cnt-001/editor-regression'; pnpm test:editor-regression` | 0 | Existing integrated editor regression passed; evidence was kept separate from the prior QA-003 record. |
| `pnpm check` | 0 | Lint/boundaries, 29 unit tests, asset CLI, TypeScript/Vue checks and three production builds passed. |
| `$env:QA_EVIDENCE_DIR='evidence/cnt-001/learning-checks'; pnpm test:learning` | 0 | Six production browser scenarios passed across two fresh passes. |

The first all-20 replay attempt exited 1 because the updated expectation tuple was destructured with an extra field, making the test expect the reading as the heading. The harness was corrected and the complete replay rerun successfully; this was a test expectation alignment issue, not a lookup failure. The exact commands, exit codes, hashes, versions and receipts are in [verification.json](verification.json). Existing QA-002 evidence was preserved by writing the fresh learning runs under `learning-checks/`.

The separate authoring command remains `node evidence/cnt-001/author.mjs`; it constructs a new kitchen and allocates new instance IDs. Do not use it to refresh this stable-ID artifact. [Authoring replay](author.mjs) · [Editor binding replay](bind.mjs) · [Browser play replay](play.mjs)

```powershell
Set-Location apps/game
node node_modules/nuxt/bin/nuxt.mjs dev --host 127.0.0.1 --port 4360 --no-fork
```

```powershell
Set-Location apps/editor
$env:NUXT_PUBLIC_GAME_URL='http://127.0.0.1:4360'
node node_modules/nuxt/bin/nuxt.mjs dev --host 127.0.0.1 --port 4361 --no-fork
```

Run `node evidence/cnt-001/play.mjs` from the root to verify the attached file and refresh the browser evidence. The original authoring command was `node evidence/cnt-001/author.mjs`. That command builds another kitchen from empty and replaces the draft and authoring receipt with newly allocated instance IDs. Use a separate checkout to retain this exact artifact. [Authoring replay](author.mjs) · [Browser replay](play.mjs)
