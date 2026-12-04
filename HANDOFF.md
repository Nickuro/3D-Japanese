# Live Development Handoff

## Current checkpoint · 2026-12-04

### GitHub Pages deployment · 2026-12-04

The game is live at <https://nickuro.github.io/3D-Japanese/>. Pages now uses GitHub Actions, and deployment run #2 succeeded for snapshot commit `06b2704d03d28ee6dee8caaed3f46088f0734f23`. The root workshop, asset registry, Japanese study pack and `tea-study@2` all loaded at the project path. See [deployment verification](evidence/github-pages/README.md).

The remote `main` branch initially contained only `.gitignore`, separate from local history. A non-destructive snapshot preserved the remote commit and published committed project source without the unrelated 105 MB `Influent.zip` that exceeds GitHub's 100 MiB file limit. The current uncommitted local work was not included. No backlog ticket advanced: CNT-002 remains open, and QA-004 has not started. The independent Milestone checks workflow still fails in the existing `tests/structure.test.ts` because clean checkout lacks generated `apps/editor/.nuxt/tsconfig.app.json`; the Pages build and deploy passed.

The user stated “I have already verified them myself” and requested `verified`, reviewer `Myself`, reason `Approved after listening` for all audio. The audio review CLI appended that decision to each of the 20 current kitchen masters; the production selector returns all 20 exact revisions and hashes. The five rejected v1 revisions remain rejected, and an earlier chair approval was preserved. `node tests/audio-review.mjs` passed. This is the user's reported listening approval, not evidence of reviewer qualifications.

On 2026-12-04 the kitchen was replayed in Chrome through the production catalog: all 20 exact approved clips reached `playing` and `ended` from the game server, the saved draft hash was unchanged, and all preview counters returned to zero. The table-reading decision is recorded as retaining `てーぶる` as the phonetic reading of `テーブル`. It is an editorial decision by the AI assistant, not a qualified-human Japanese sign-off. CNT-002 remains pending qualified linguistic review of the full set; QA-004 has not started. [Production replay and screenshots](evidence/cnt-002/production-replay/) · [Table-reading decision](evidence/cnt-002/table-reading-decision.md) · [CNT-002 evidence](evidence/cnt-002/README.md)

## Previous checkpoint · 2026-12-03 (historical)

The status below is historical; the table-reading decision and production-catalog replay were completed in the current checkpoint above.

CNT-002 is blocked, not verified. The Japanese-language AI subagent `japanese_reviewer` audited all 20 in-scene lexical mappings and current TTS files, but has no independently verifiable human Japanese/auditory-review credentials and could not listen to the audio. Five v1 masters remain rejected; their corrected v2s and the other 15 current masters have explicit AI draft decisions and rights snapshots. The corrected kitchen removes the three erroneous counter bindings to `table`, preserves all 31 entity IDs and binds only the dining table; its save, reopen and Play-exit canonical SHA-256 is `840647847426aa63073d9157bdfba6903cc277bcc73c6bb04818e904d81132b2`. Chrome recorded 20 inspections and 20 `playing`/`ended` events through the normal pronunciation control; the test-only catalog was removed and the production selector still returns zero candidates. Normal runtime disposal and iframe/listener release were confirmed. A qualified human must review the exact current hashes and resolve `てーぶる` versus the inventory's `テーブル` before CNT-002 can pass. [Independent audit](evidence/cnt-002/independent-ai-review.md) · [Corrected kitchen](evidence/cnt-002/bindings.json) · [Browser receipt](evidence/cnt-002/browser.json) · [Verification receipt](evidence/cnt-002/verification.json) · [Reviewer worksheet](evidence/cnt-002/reviewer-worksheet.md)

CNT-001 (content owner; prerequisites AST-005, QA-003 and RND-005) is verified. The editor and learning registry exposes all 20 stable kitchen concept IDs with one preferred Japanese sense and English gloss each. The editor UI added 29 vocabulary bindings to the existing 31-instance draft while preserving its prior two bindings and all entity IDs; save and reopen matched canonical SHA-256 `72c50384ea745fb4299ace76e348d1366bf0a969beddcbea5cff42ab2fba3a6d`. Chrome inspected all 20 concepts, recorded 20 discoveries, and returned to an unchanged draft with all nine preview counters at zero. `pnpm check`, editor and learning browser regressions passed. Current verification used Node `v26.14.0` / pnpm `11.25.0` / Chrome `158.0.8127.107`; the repository remains pinned to Node `24.22.x` and the check emitted its engine warning. [Portable draft](evidence/cnt-001/kitchen.draft.json) · [Bindings](evidence/cnt-001/bindings.json) · [Play results](evidence/cnt-001/browser.json) · [Verification](evidence/cnt-001/verification.json) · [Content handoff](evidence/cnt-001/README.md)

QA-003 passed on 2026-12-03 (QA owner, prerequisites EDT-005 and EDT-012). The automated regression and a separate operator-directed Chrome session each built a floor and wall, snapped a mug to the grid and table, reversed and restored edits, reloaded the downloaded draft, and entered and exited Play. Each draft retained its own canonical hash and editor state. All nine runtime counters returned to zero and the editor released the iframe and listener. [Commands, screenshots and observations](evidence/qa-003/README.md)

EDT-012 (editor owner, prerequisites EDT-011 and PHY-011) passed AC-E08 in standalone Chrome on 2026-12-03. Pointer lock, physical mug carry/drop, Reset room and Escape all passed through the editor Play controls. The draft hash and editor view matched after exit, and all nine disposal counters were zero. QA-003 is released to QA for implementation with its EDT-005 snapping prerequisite verified. [Direct browser receipt](evidence/editor-play/desktop-session.json) · [Replay and prior evidence](evidence/editor-play/README.md)

QA-002 (QA, prerequisites LRN-006 and AUD-003) passed twice on the same production build in Chrome. Six scenario runs verified one durable mug discovery after refresh, preferred Japanese sense selection with a synonym first, verified native and TTS playback, and hunt rejection of the table followed by acceptance of the equivalent mug. The repeatable entry point is pnpm test:learning after building the game. [Run receipts](evidence/qa-002/suite.json) · [QA handoff and commands](evidence/qa-002/README.md)

AUD-003 (audio and game integration, prerequisites AUD-002 and LRN-003) passed in the production game's Tea study. Chrome confirmed verified native preference, Q repeat, cancellation of active plate audio when moving to table inspection, verified TTS fallback and successful retry after HTTP 503. Fixture approvals were isolated. Both live masters retain draft status. [Browser events](evidence/audio-playback/browser.json) · [Handoff and reproduction](evidence/audio-playback/README.md)

AUD-002 (audio production, prerequisite AUD-001) passed through the production review CLI. A fixture rejection superseded prior verification, removed that master from the release list and blocked explicit selection. History preserved the source, rights, reviewer and reason for each decision. Both live masters await linguistic review with draft intake records. [Reproducible results](evidence/audio-review/replay.json) · [Handoff and live disposition](evidence/audio-review/README.md)

AUD-001 (audio production, prerequisite LRN-001) passed technical production verification. Two draft masters resolve to ja.plate / ja.plate.1. The reproducible Open JTalk Mei synthesis and licensed native Tofugu/WaniKani recording carry locale, source, voice/speaker, duration and rights in the production records and WAV tags. Both decoded without clipped samples. The next receiving role is linguistic review. [Masters and attribution](content/audio/README.md) · [Production handoff and replay](evidence/audio-production/README.md)

LRN-006 (learning and interaction, prerequisite LRN-005) passed AC-L07 in the production workshop. The original mug completed a hunt in one selection. The fixed table gave retry feedback and the spare mug completed the same round on selection two. Empty and out-of-reach pools both gave exploration guidance. Two fresh Chrome runs passed. [Browser observations](evidence/hunt/browser.json) · [Brief, replay and handoff](evidence/hunt/README.md)

LRN-005 (learning and platform, prerequisites LRN-004 and SYS-001) passed in production Chrome. Both physical mugs resolved to one stored guest discovery. Refresh restored the same journal row before reinspection, and resetting the room retained the original record and timestamp. A forced transaction abort kept the pending word available for retry; retry and refresh produced one durable row. [Browser observations](evidence/discoveries/browser.json) · [Brief, replay and handoff](evidence/discoveries/README.md)

LRN-004 (learning, prerequisite LRN-003) passed in the production game's Tab journal on workshop@4 and ja-fixture@2. Two distinct mug entities yielded one row. The fixed table yielded a second. Reading and translation toggled independently, and reopening the journal preserved the selected display within the session. The Chrome replay passed twice. [Browser observations](evidence/journal/browser.json) · [Handoff and reproduction](evidence/journal/README.md)

LRN-003 (learning and interaction, prerequisites LRN-002, PHY-003 and EDT-001) passed AC-L02 on the workshop mug and fixed table in production Chrome. Looking and grabbing each left zero discoveries. The first explicit lookup failed visibly; retry resolved the Japanese mug entry and closing preserved the grip. Repeat inspection kept one discovery. Inspecting the fixed worktop resolved the Japanese table entry and raised the session count to two. [Browser receipt](evidence/inspection/browser.json) · [Task brief, handoff and reproduction](evidence/inspection/README.md)

SYS-001 (platform, prerequisite FND-004) and LRN-002 (learning, prerequisite LRN-001) passed from the production game's Japanese study link in Chrome. A reading preference and mug learning record survived refresh. A transaction abort showed an unsaved warning, preserved the previous commit and retained the edits for successful retry. The versioned Japanese fixture resolved the preferred mug entry and rejected a broken gloss reference with its ID and field. [Results and replay instructions](evidence/local-study/README.md)

## Prior checkpoint

| Field | Record |
|---|---|
| Last updated | 2026-12-04 |
| Current agent | AI assistant using Copilot SDK in VS Code |
| Branch / current HEAD | `master`; `6bf0e19` |
| Working tree | CNT-002 production replay receipts/screenshots and a bounded replay option were added; table-reading decision and handoff recorded. The 20 user-requested audio approvals remain in the ledger. No commits were created. |
| Last verified ticket | CNT-001 |
| Authorized ticket | CNT-002 |
| Active ticket | CNT-002 production replay and table-reading decision are recorded; it remains open pending qualified human linguistic sign-off. QA-004 has not started. CNT-001 remains verified; no later ticket is authorized. |

## Verified EDT-012 / QA-003 checkpoint

- `pnpm check` and `pnpm test:editor-play` passed with exit code 0 under Node `v26.14.0` / pnpm `11.25.0`. The repository remains pinned to Node `24.22.x`; `pnpm check` emitted the engine warning. The attempt to obtain Node `24.22.1` was denied before execution.
- `pnpm check` covered lint/boundaries, 29 unit tests, asset CLI cases, TypeScript/Vue checks and three production builds.
- `pnpm test:editor-play` passed with exit code 0 in Playwright Chromium `158.0.8127.38`.
- Three normal automated Play/Exit cycles passed. The pinned-kettle fixture moved and reset `tea-mug`; six deterministic failure scenarios recovered into a successful normal Play session.
- Automated canonical SHA-256 remained `02b7f3583f909db1b4b0ad7e8f52c621da91bfa2deadebb3a90f4ff1918cfed4`.
- Normal automated live counts: 1 engine, 1 scene, 26 meshes, 1 texture, 4 bodies, 1 input set, 3 containers, 3 handles and 1 preview message listener. After disposal all counts were zero.
- For the unresponsive child, runtime disposal remains explicitly unconfirmed and no zero-resource receipt is fabricated.
- A separate standalone Chrome session passed pointer lock, first-person mouse movement, physical mug carry/drop, Reset room and Escape. The draft/editor state matched after exit and all nine counters returned to zero. See [direct-browser receipt](evidence/editor-play/desktop-session.json).

## Continuation verification (2026-12-02)

- The current shell reports Node `v26.14.0` and pnpm `11.25.0`; `package.json` still pins `node: 24.22.x`. `pnpm check` passed with exit code 0 under Node 26, with the unsupported-engine warning. This is separate from the prior pinned-Node result above.
- Attempted `pnpm dlx node@24.22.1 --version`; the permission gate denied downloading/executing external package code before the command ran. There is no process exit code. The supported version was not changed.
- A local app access probe was denied because the server identity was unverified. The focused browser suite was not rerun and no new manual-browser interaction or screenshot was produced in this continuation.
- Required supporting reads of `docs/sources.md`, `docs/decisions.md`, `docs/quality.md`, `docs/kitchen.md` and `agents/task-template.md` were denied by the permission gate. The game component inspection was also denied. No alternate read path was used.
- The actual Git state is `master` at `56a9ef9 init`, with the existing EDT-012 source/evidence modifications and untracked evidence files; the pre-existing `Influent.zip` modification remains untouched. No commit was created.
- Exact results and limitations are in [continuation.json](evidence/editor-play/continuation.json).

## Initial integrated-browser attempt (superseded)

The initial VS Code integrated-browser attempt (`Electron 43.8.10`, Chrome `150.0.7871.250`) preserved editor state and released preview resources, but its embedded pointer lock returned `WrongDocumentError`; that run could not verify mouse look or physical prop movement. This limitation was superseded by the successful standalone Chrome run recorded in the verified checkpoint above. The initial trace remains in [evidence/editor-play/manual.json](evidence/editor-play/manual.json).

## Implementation and evidence

- [PlayPreview.vue](apps/editor/app/PlayPreview.vue): isolated snapshot, draft hash/view receipts, failure deadlines and disposal acknowledgement reporting.
- [app.vue](apps/editor/app/app.vue): receipts preserve editor history and asset references.
- [Workshop.client.vue](apps/game/app/components/Workshop.client.vue) and [workshop.ts](apps/game/app/workshop.ts): development-only deterministic faults, actionable errors, runtime disposal observation and in-frame pointer-lock retry.
- [input.ts](packages/interaction/src/input.ts): successful pointer-lock retry clears drag-look fallback.
- [editor-play.mjs](tests/browser/editor-play.mjs): deterministic fault matrix, readiness synchronization and post-failure recovery.
- [Automated evidence](evidence/editor-play/README.md), [automated receipt](evidence/editor-play/browser.json), [direct receipt](evidence/editor-play/manual.json), [verification record](evidence/editor-play/verification.json).

## Acceptance disposition

- EDT-012 automated failure, preservation, recovery and cleanup checks: passed.
- EDT-012 direct-browser pointer-lock and physical prop move/reset checks: blocked; therefore EDT-012 is **not marked verified**.
- QA-003: **not started**. It remains gated on EDT-012 verification.
- No SYS-001, LRN-002 or later feature ticket was started.

## Known check output

- Nuxt/Vue type checking emits the existing Vue Router Volar plugin path warning, but exits successfully.
- Production builds emit existing CSS source-map deprecation, chunk-size and Rollup annotation warnings; all builds exit successfully.
- `verification.json` records exact commands, exit codes, versions, Git continuity and resolved earlier attempts.

## Last reported services (not revalidated)

- Game dev server: `http://localhost:3000`
- Editor dev server: `http://localhost:3001`
- Current status could not be revalidated because local app access was denied for an unverified server identity.

## Historical direction · 2026-12-02 (superseded)

The user asked to skip EDT-012 on 2026-12-02. Stop attempts to complete its direct browser acceptance and do not start QA-003 while EDT-012 is unverified. Preserve the implementation and evidence for later review; do not mark either ticket complete. Independent dependency-ready work such as SYS-001 or LRN-002 can be considered under a separate instruction. No ticket was started by this handoff update.
