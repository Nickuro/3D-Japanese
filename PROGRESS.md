# Milestone 1

## FND-001 intake

Owner: foundation engineer. Prerequisites: none. Baseline: v0.4, ADR-008 and docs/setup.md. The game, editor and admin each expose a Nuxt shell. The game owns the temporary compatibility probe. Verify real WebGL 2 and asynchronous Havok, record dependency versions, then start each shell after a fresh frozen install. QA reviews the resulting evidence before FND-002 begins.

All 19 Milestone 1 tickets passed local verification on 2026-12-01. The evidence index below records the observed scope.

## Interface ownership and verification sequence

| Interface | Accountable owner | Consumer and evidence |
|---|---|---|
| Workspace exports and dependency rules | Foundation | Three shells, strict compilation and a prohibited-import check |
| WorldManifest and component configuration | Schemas | Runtime loader, positive and field-specific negative cases |
| GameRuntime and world resource lifetime | Runtime | Game app, failed initialization/load, reset and disposal |
| Camera, canvas and render lifecycle | Rendering | Runtime, pointer focus and reload diagnostics |
| Bodies, filters, constraints and fixed step | Physics | Sandbox fixtures, measured contacts, joint limits and safe recovery |
| Mapped input, ray hits and GrabSession | Interaction | Controller and physics, browser action sequences |
| Regression observations | QA | Normal game entry, screenshots, repeatable tests and live resource counts |

The FND-001 handoff uses the machine-readable probe result, screenshot and browser recipe in [evidence](evidence/spike.md). QA reviews the clean-shell result separately. Subsequent tickets take the observable checks from their rows in [the backlog](docs/backlog.md). All world geometry in this milestone is temporary development content.

## Verified foundation tickets

| Ticket | Observed result | Evidence |
|---|---|---|
| FND-001 | A real WebGL 2/Havok drop passed before pinning versions. A fresh frozen install served three working Nuxt shells. | [Browser capture](evidence/spike.md), [clean install](evidence/foundation-shells.md) |
| FND-002 | Strict shared package compilation passed. A seeded import from schemas into runtime stopped the boundary check. | [Result](evidence/fnd-002.txt) |
| FND-003 | Clean local checks passed and the seeded failure blocked the pipeline. | [CI checks](evidence/fnd-003.md) |
| FND-004 | A versioned fixture parsed and invalid fields produced path-specific diagnostics. | [Contract tests](tests/world.test.ts), [test run](evidence/integrated-check.log) |
| FND-005 | Repeated initialization, failed load, retry and disposal passed. | [Lifecycle tests](tests/lifecycle.test.ts), [browser reloads](evidence/foundation-browser.json) |
| RND-001, RND-002 | Client render, unsupported WebGL message and ten camera/scene reloads passed. | [Render capture](evidence/renderer.png), [reload counts](evidence/foundation-browser.json) |
| PHY-001 | Failed WASM fetch could be retried from the UI. | [Controls and retry](evidence/controls.json) |
| PHY-002, PHY-003 | Capsule movement, wall contact, crouch, jump, focus handling and remap passed. | [Movement](evidence/foundation-browser.json), [controls](evidence/controls.json) |
| PHY-004, PHY-005 | Filter pairs passed. A dynamic mug settled on the physical floor. | [Filter assertions](tests/filters.test.ts), [drop](evidence/foundation-browser.json) |
| PHY-006, PHY-007, PHY-008 | Ray grab, wall contact, rotation, distance, drop, throw and restricted throw passed. | [Grab replay](evidence/grab.json), [capture](evidence/grab.png) |
| PHY-009, PHY-010 | Two hinge configurations and the drawer passed stop tests. The same systems responded to player drag input. | [Stops](evidence/articulation.json), [drags](evidence/playable-drags.json) |
| PHY-011 | Out-of-bounds mug returned to its authored pose with zero velocity. Reset restored joints. | [Recovery and reset](evidence/articulation.json) |
| QA-001 | Integrated browser regressions, direct Edge inspection, production smoke and two frame-timing samples completed. | [Handoff](evidence/milestone-1.md) |

## Milestone 2

| Ticket | Verified through the game | Evidence |
|---|---|---|
| AST-001 | The asset records route resolved named render meshes, hidden collider geometry, material slots and pivots against both GLB binaries, including the cabinet part hierarchy. Missing licence, unknown pivot and wrong digest were rejected. | [Recorded results](evidence/milestone-2/asset-records.json) · [Screenshot](evidence/milestone-2/asset-records.png) |
| RND-003 | Two canisters shared actual Babylon geometry and material IDs, returned different ray-picked entity IDs and moved independently. Four handles resolved from two GLB requests and returned to zero on unload. A 503 after a partial load cleaned up and retry succeeded. | [Resource and pick observations](evidence/milestone-2/models.json) · [Workshop frame](evidence/milestone-2/instances.png) |
| RND-004 | Reviewed all six profiles on the same sample geometry at both render scales. The glass transmitted the reference stripe and cookware silhouette, metal showed distinct reflection bands, and ceramic and plastic had different highlight shapes. | [High](evidence/milestone-2/materials-High.png) · [Low](evidence/milestone-2/materials-Low.png) · [Frame intervals](evidence/milestone-2/materials.json) |
| RND-005 | At the 1920 × 1080 desktop viewport the contour followed the mug and its handle, switched to the fixed worktop, and cleared on empty aim. The worktop rejected grab and its rear contour was occluded by foreground props. Repeated at both quality settings. | [Switch observations](evidence/milestone-2/outlines.json) · [High](evidence/milestone-2/outline-High-worktop.png) · [Low](evidence/milestone-2/outline-Low-mug.png) |

## Asset production

| Ticket | Owner and prerequisites | Verified outcome |
|---|---|---|
| AST-002 | Asset tooling · AST-001 | Local CLI accepted both pinned GLBs and returned exit 1 with asset and field for each seeded defect. [Process results](evidence/asset-production/cli.log) |
| AST-003 | Asset production · AST-002 | Blender 4.5 reimport and GLB validation passed for door@3. Measured panel, collider, left pivot, front pull and part hierarchy matched. [Round trip](evidence/asset-production/blender.log) · [CLI](evidence/asset-production/door-cli.log) |
| AST-004 | Asset production and rendering · RND-004, AST-003 | Six exported Blender material names validated against the runtime profiles and rendered under kitchen lighting at High and Low. [Visual review and rights](evidence/asset-production/README.md) |
| AST-005 | Asset production with world and physics owners · AST-004, QA-001 | Verified the exported hinge and contacts through the workshop, including a displaced GLB control. All 20 concept rows passed GLB and rights validation, silhouette review and physical replay across 23 pinned assets. [Per-row results, migration and limits](evidence/ast-005/README.md) · [Production run](evidence/ast-005/production.json) |

## Editor foundation

| Ticket | Owner and prerequisites | Verified outcome |
|---|---|---|
| EDT-001 | Runtime · RND-003, PHY-005 | Entered tea-study@1 through the workshop, identified an unknown dependency, observed zero resources after partial load failure and retried successfully. [Browser receipt](evidence/editor-foundation/world.json) |
| EDT-002 | Editor · EDT-001 | Selected parent and child by ID, rejected a cycle at entities.1.parentId without mutating the draft, then detached the child successfully. [Browser receipt](evidence/editor-foundation/hierarchy.json) |
| EDT-003 | Editor and assets · EDT-002, AST-002, AST-005 registry | Searched 23 approved revisions and placed two independently selectable kettle instances with one exact kitchen.kettle@1 dependency. Replayed on the built editor. [Placement](evidence/editor-foundation/palette.json) · [Handoff](evidence/editor-foundation/README.md) |

## Editor transforms, snapping and history

| Ticket | Owner and prerequisites | Verified outcome |
|---|---|---|
| EDT-004 | Editor · EDT-003 | Viewport selection resolved the nested mug by ID. Six numeric replays matched move, rotation and scale gizmos in local and world space under a translated and rotated parent. [Before/after transforms](evidence/editor-transforms/browser.json) |
| EDT-005 | Editor · EDT-004 | Coarse and fine translation and rotation snapped to their increments. The upright bowl cleared the interior shelf plane by 0.000000043 m. A 35° tilted bowl contacted the same face within 0.000000017 m. [Shelf capture](evidence/editor-transforms/bowl-on-shelf.png) |
| EDT-006 | Editor · EDT-004 | One undo reverted a 12-move drag. Redo restored it, a divergent edit cleared redo, and cancelling a drag preserved history. Refresh reset the session. Stable IDs and exact dependency revisions survived replay. [Handoff and captures](evidence/editor-transforms/README.md) |

## Structural editor

| Ticket | Owner and prerequisites | Verified outcome |
|---|---|---|
| EDT-007 | Editor and rendering · EDT-006 | Drew a continuous slab from empty, resized it in one reversible command, and verified both physical faces and eight UV repeats across each 4 m axis. [Editor and game measurements](evidence/editor-structures/browser.json) |
| EDT-008 | Editor and runtime · EDT-007 | Traced four connected walls, added a ceiling and edited shell dimensions. All six faces and four corners stopped game-space probes before adding openings. [Shell capture](evidence/editor-structures/closed-shell.png) |
| EDT-009 | Editor and QA · EDT-008 | Edited door and window apertures. Seven visual/physical edge measurements agreed within 0.008 mm. The player passed through the door and stopped at the sill. Three invalid edits retained the prior revision. Undo and redo reproduced the exact draft and compiled geometry. [Handoff, replay and captures](evidence/editor-structures/README.md) |

AC-E02, AC-E03 and the structural part of AC-E06 were exercised on this rectangular fixture. Persistent draft save/load remains EDT-011.

## Vocabulary and editor drafts

| Ticket | Owner and prerequisites | Verified outcome |
|---|---|---|
| LRN-001 | Learning · FND-004 | Japanese and English fixture packs mapped the same mug concept to readings and English glosses. The editor accepted an alternate sense alongside one preferred sense, and rejected six invalid cases. [Browser receipt](evidence/editor-drafts/languages.json) |
| EDT-010 | Editor · EDT-006, LRN-001, PHY-010 | Configured a pinned door hinge, 0.37 m drawer slider, local container volume and mug concept. Four invalid references identified the entity and field and preserved its accepted components. [Inspector replay](evidence/editor-drafts/components.json) |
| EDT-011 | Editor and schemas · EDT-009, EDT-010 | Exported and reloaded schema v1 in production Chrome. Canonical structure, openings, transforms, parts, pins, components, volumes and vocabulary matched. Six failed imports preserved the last valid draft. [Saved fixture](evidence/editor-drafts/authored-room.draft.json) · [Before/after values](evidence/editor-drafts/roundtrip.json) · [Handoff](evidence/editor-drafts/README.md) |

## EDT-012 verification checkpoint

EDT-012 passed on 2026-12-03. `pnpm check` and `pnpm test:editor-play` exited 0 under Node `v26.14.0` / pnpm `11.25.0`; the repository remains pinned to Node `24.22.x` and the check emitted its engine warning. Playwright Chromium `158.0.8127.38` covered three normal sessions and deterministic initialization failure, snapshot-load failure, interrupted initialization, handshake timeout, disposal-acknowledgement timeout and unresponsive-child recovery. Automated canonical hashes, selection, camera, history and asset references remained unchanged. Confirmed disposal returned all reported resources and listeners to zero; the unreachable-child case reports disposal unconfirmed and supplies no fabricated resource counters. Results are in [evidence/editor-play/browser.json](evidence/editor-play/browser.json).

Direct browser interaction passed in standalone Chrome: pointer lock, first-person mouse movement, physical mug carry/drop, Reset room and Escape all worked through the editor Play controls. The draft hash and editor view matched after exit, and all nine disposal counters were zero. The initial VS Code integrated-browser attempt returned `WrongDocumentError` for pointer lock and could not verify prop movement; that blocked result was superseded by the standalone Chrome run. See [direct-browser receipt](evidence/editor-play/desktop-session.json) and [evidence/editor-play/README.md](evidence/editor-play/README.md).

At the 2026-12-02 checkpoint, EDT-012 was **not marked verified** because direct pointer-lock and move/reset checks remained blocked; QA-003 was then gated. This status was superseded by the 2026-12-03 acceptance records below.

The 2026-12-02 continuation used Node `v26.14.0` / pnpm `11.25.0`; its `pnpm check` passed with the unsupported-engine warning. The attempt to obtain Node `24.22.1` and local app access were denied before execution. These are historical outcomes; the 2026-12-03 direct-browser receipts below supersede the prior block. See [continuation record](evidence/editor-play/continuation.json).

On 2026-12-02 the user asked to skip EDT-012; that historical direction was superseded when the user authorized continuation. EDT-012 and QA-003 were verified on 2026-12-03 as recorded below.

## Local guest study · 2026-12-02

| Ticket | Owner and prerequisite | Verified in the production game |
|---|---|---|
| SYS-001 | Platform · FND-004 | The reading preference and mug note survived refresh in separate IndexedDB stores. An aborted transaction left the previous pair readable in another tab. The game displayed the failure, retained both edits and saved them on retry. [Browser receipt](evidence/local-study/browser.json) |
| LRN-002 | Learning · LRN-001 | The game resolved mug to ja.mug.1, マグカップ, まぐかっぷ and the English gloss in ja-fixture@1. It rejected ja.mug.absent at packs.0.glosses.0.senseId and recovered after restoring the pack. [Replay and evidence](evidence/local-study/README.md) |

## LRN-003 · Manual inspection

Learning and interaction · prerequisites LRN-002, PHY-003 and EDT-001. In production Chrome, aiming at and grabbing the mug each left discoveries at zero. A failed pack request also left zero. Explicit inspection resolved the held mug in Japanese, preserved the grip on close and counted a repeat once. Right-click inspection of the fixed worktop resolved its table entry and brought the session count to two. [Browser receipt](evidence/inspection/browser.json) · [Task brief, handoff and replay](evidence/inspection/README.md)

## LRN-004 · Vocabulary journal

Learning · prerequisite LRN-003. In production Chrome, inspecting mug and mug-spare produced one マグカップ journal row; inspecting the table added a second row. All four reading and English translation combinations displayed the expected fields, and the selected combination survived closing and reopening the journal. Looking alone and a failed lookup left the journal empty. AC-L03, AC-L05 and AC-L06 passed on the workshop fixture. [Browser receipt](evidence/journal/browser.json) · [Brief, replay and handoff](evidence/journal/README.md)

## LRN-005 · Local discovery persistence

Learning and platform · prerequisites LRN-004 and SYS-001. Production Chrome retained exactly one マグカップ journal row and one IndexedDB discovery after inspecting mug and mug-spare, refreshing the page, and resetting the room. The original sense, timestamp and previously saved study note survived. A separate failed-write replay retained the pending word and successfully saved it on retry. [Browser receipt](evidence/discoveries/browser.json) · [Reproduction and handoff](evidence/discoveries/README.md)

## LRN-006 · Vocabulary hunt

Learning and interaction · prerequisite LRN-005. In production Chrome the discovered mug completed a one-word hunt. Selecting the fixed table gave retry feedback, and selecting the previously uninspected spare mug completed the same round on selection two. A fresh guest and a guest with only out-of-reach matches both received exploration guidance. Moving back into reach via room reset allowed another round. AC-L07 passed. [Browser receipt](evidence/hunt/browser.json) · [Handoff and replay](evidence/hunt/README.md)

## AUD-001 · Pronunciation production

Audio production · prerequisite LRN-001. Produced two tagged ja-JP masters for the kitchen plate lexeme ja.plate. Open JTalk Mei synthesized 皿（さら）; the licensed Tofugu/WaniKani native Tokyo recording was ingested with CC BY-SA attribution and an adaptation notice. The production verifier confirmed 19,969 and 21,178 frames respectively at 48 kHz mono PCM, matching tags, durations, stable sense and rights references, and zero clipped samples. Repeat generation reproduced both file hashes. [Masters and credits](content/audio/README.md) · [Reproduction and handoff](evidence/audio-production/README.md)

## AUD-002 · Pronunciation review metadata

Audio production · prerequisite AUD-001. The production CLI retained reviewer, outcome, reason, source and rights in versioned review histories. In the isolated replay, rejecting a previously verified native master removed it from automatic selection and blocked its explicit release request with exit 1. The verified TTS fixture remained eligible. The live masters have draft intake decisions and zero release candidates. [Review records and selection results](evidence/audio-review/replay.json) · [Handoff and reproduction](evidence/audio-review/README.md)

## AUD-003 · Inspection pronunciation playback

Audio and game integration · prerequisites AUD-002 and LRN-003. In production Chrome, inspecting the plate preferred the verified native fixture. Q replayed it, and switching to the table released the active clip before it finished. Verified TTS played when native was rejected or its file failed. A failed TTS request kept the entry visible and retry played it to completion. The live draft-only catalog showed pronunciation unavailable. [Media trace](evidence/audio-playback/browser.json) · [Brief, screenshot and replay](evidence/audio-playback/README.md)

## QA-002 · Learning regression suite

QA · prerequisites LRN-006 and AUD-003. Two production Chrome passes each verified preferred Japanese sense resolution, duplicate mug inspection, persistence through refresh and reset, verified native audio and TTS fallback, and wrong/equivalent hunt grading. All six scenario runs exited 0. [Commands and observed outcomes](evidence/qa-002/README.md) · [Build fingerprint and run receipts](evidence/qa-002/suite.json)

## EDT-012 accepted and QA-003 released · 2026-12-03

EDT-012 (editor owner, prerequisites EDT-011 and PHY-011) passed AC-E08 in standalone Chrome on 2026-12-03. Pointer lock, physical mug carry/drop, Reset room and Escape all passed through the editor Play controls. The draft hash and editor view matched after exit, and all nine disposal counters were zero. QA-003 is released to QA for implementation with its EDT-005 snapping prerequisite verified. [Direct browser receipt](evidence/editor-play/desktop-session.json) · [Replay and prior evidence](evidence/editor-play/README.md)

## QA-003 verified · 2026-12-03

QA-003 passed on 2026-12-03 (QA owner, prerequisites EDT-005 and EDT-012). The automated regression and a separate operator-directed Chrome session each built a floor and wall, snapped a mug to the grid and table, reversed and restored edits, reloaded the downloaded draft, and entered and exited Play. Each draft retained its own canonical hash and editor state. All nine runtime counters returned to zero and the editor released the iframe and listener. [Commands, screenshots and observations](evidence/qa-003/README.md)

## CNT-001 verified · 2026-12-03

CNT-001 (content owner; prerequisites AST-005, QA-003 and RND-005) is verified. The editor component validator uses the version-pinned `ja-fixture@3` registry with 20 stable concept IDs and exactly one preferred Japanese sense and English gloss per concept. The editor UI bound the 31-instance authored kitchen, adding 29 bindings while preserving two existing bindings; stable entity IDs and all other exported document data matched the expected result. The schema-v1 draft was saved and reopened with identical canonical SHA-256 `72c50384ea745fb4299ace76e348d1366bf0a969beddcbea5cff42ab2fba3a6d` (pre-binding hash `d57e1c8ba3d3a137a06054ccf528cf79f1fa3fdc1f702c1053a231613b7765f6`).

Chrome `158.0.8127.107` inspected all 20 unique concepts through the kitchen UI and displayed the Japanese form, reading and English gloss for each; the session recorded 20 discoveries. The final Play exit retained the same draft hash and released all nine counters (live: 1 engine, 1 scene, 260 meshes, 2 textures, 40 bodies, 1 input set, 23 containers, 31 handles, 1 preview message listener; after exit: all zero). `pnpm check`, the focused editor vocabulary validation, the integrated editor regression and two six-scenario production learning-suite passes exited 0. Current checks used Node `v26.14.0` / pnpm `11.25.0`; the repository's Node `24.22.x` pin was not changed and pnpm reported its engine warning. [Portable draft](evidence/cnt-001/kitchen.draft.json) · [Bindings](evidence/cnt-001/bindings.json) · [Browser receipt](evidence/cnt-001/browser.json) · [Verification commands and versions](evidence/cnt-001/verification.json) · [Handoff](evidence/cnt-001/README.md)

## CNT-002 user audio approvals · 2026-12-04 (before production replay)

The user stated “I have already verified them myself” and requested that each audio decision be recorded as `verified`, reviewer `Myself`, reason `Approved after listening`. The production review CLI appended that decision to all 20 current kitchen master revisions. `node tools/audio/review.mjs select` returned those 20 exact hashes and no rejected v1 revisions; `node tests/audio-review.mjs` passed. This records the user's listening approval without asserting unprovided reviewer qualifications. At this checkpoint the table-reading decision and production-catalog replay were pending; see the following current entry. [Review records](content/audio/reviews/) · [Evidence and receiver action](evidence/cnt-002/README.md)

## CNT-002 production-catalog replay and reading decision · 2026-12-04

The editor reopened the corrected kitchen and replayed all 20 preferred `ja-fixture@3` entries through the normal inspection and pronunciation controls in Chrome `158.0.8127.107`. The game server's production `/pronunciation/catalog.json` matched all 20 exact revisions from `node tools/audio/review.mjs select`; no temporary catalog or test approvals were used. Each clip reached `playing` and `ended`, matched its reviewed duration and rights display, and received successful same-origin audio responses. The run had zero page errors, preserved draft SHA-256 `840647847426aa63073d9157bdfba6903cc277bcc73c6bb04818e904d81132b2`, and returned all nine preview counters to zero. `node evidence/cnt-001/play.mjs --production-catalog` exited 0 under Node `v26.14.0` / pnpm `11.25.0`. [Browser receipt and screenshots](evidence/cnt-002/production-replay/) · [Reproduction and limitations](evidence/cnt-002/README.md)

The table reading decision is to retain `てーぶる` as the phonetic reading for written form `テーブル`; the decision and scope are recorded in [table-reading-decision.md](evidence/cnt-002/table-reading-decision.md). It is an AI editorial decision, not a qualified-human Japanese sign-off. The user's `Myself` approvals cover listening to the exact audio masters, not qualification or all 20 linguistic combinations. CNT-002 therefore remains pending qualified human linguistic sign-off; do not start QA-004.

## CNT-002 reviewer handoff · 2026-12-03 (historical)

CNT-002 (linguistic review, prerequisites CNT-001 and AUD-003) is blocked pending qualified human Japanese and auditory review. All 20 current draft masters have exact revision hashes, rights snapshots and explicit AI draft decisions; five v1 clips remain rejected, with corrected v2 clips still drafts. Chrome inspected all 20 preferred senses and played all 20 current WAVs to `playing` and `ended` through the normal pronunciation control using isolated test-only approvals. The production selector still returns zero release candidates. Qualified human per-entry decisions, sign-off and production-catalog playback remain pending. [Listening worksheet](evidence/cnt-002/reviewer-worksheet.md) · [Browser receipt](evidence/cnt-002/browser.json) · [Machine-readable verification](evidence/cnt-002/verification.json) · [Rights and handoff](evidence/cnt-002/README.md)

## CNT-002 AI review and corrected kitchen · 2026-12-03 (historical)

The Japanese-language AI subagent `japanese_reviewer` audited the 20 in-scene object/sense/form/reading/gloss combinations and synthesis traces. It has no independently verifiable human qualifications and could not listen to the clips, so its assessment is not qualified sign-off. The review found three counter surfaces incorrectly bound to `table`; the corrected kitchen removes those bindings, preserves all 31 entity IDs, and leaves only the dining table bound to `table`. The corrected saved/reopened/Play-exit draft hash is `840647847426aa63073d9157bdfba6903cc277bcc73c6bb04818e904d81132b2`, with 28 inspectable instances covering all 20 concepts. The AI also flagged pack reading `てーぶる` against the inventory's `テーブル`; this remains for human confirmation. The browser receipt records 20 inspections, 20 completed UI plays, rights display, zero page errors and zero runtime resource counts after confirmed disposal; all approvals were isolated test fixtures, not production release decisions. CNT-002 remains blocked and unverified until a qualified reviewer signs off each exact current master and resolves the notation discrepancy. [Independent AI audit](evidence/cnt-002/independent-ai-review.md) · [Saved binding receipt](evidence/cnt-002/bindings.json) · [Browser receipt](evidence/cnt-002/browser.json) · [Machine-readable verification](evidence/cnt-002/verification.json) · [Human worksheet](evidence/cnt-002/reviewer-worksheet.md)
