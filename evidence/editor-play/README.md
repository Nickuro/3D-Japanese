# Editor play verification

## Accepted · 2026-12-03

EDT-012 passed AC-E08 on the Tea study draft, working tree based on `56a9ef9`. Standalone Chrome 158.0.8127.107 on Windows ran the editor and game from this checkout using Node v24.22.3. Playwright supplied browser mouse and keyboard input. The runtime diagnostics only observed state. Windows desktop capture showed the lock screen, so this run supplies browser-driven evidence without a human operator.

Select tea-mug, click Play and enable pointer lock if prompted. Aim down at the mug, press E, strafe right with D and press E to drop. Open the pause overlay with Tab, click Reset room, resume, then press Escape. The canvas owned pointer lock and mouse look changed pitch from −0.34 to −0.58 rad. The grip identified tea-mug during the 0.815 m carry and cleared on drop. After reset and settling, all three mug coordinates matched their initial values. Escape restored the draft hash, selection, camera, undo history and asset references. The iframe and editor listener were released and every runtime counter returned to zero. [Timestamped receipt](desktop-session.json)

To replay from the repository root, set `NUXT_PUBLIC_GAME_URL=http://127.0.0.1:4360` in the editor environment. Start the game and editor from their respective app directories with `node node_modules/nuxt/bin/nuxt.mjs dev --host 127.0.0.1 --port 4360 --no-fork` for the game and port 4361 for the editor. Run `node evidence/editor-play/observe-desktop.mjs` from the root with installed Chrome. The observed run exited 0. [Replay script](observe-desktop.mjs)

The editor owner releases QA-003 to QA on the strength of this receipt, the earlier failure/recovery suite and the EDT-005 snapping evidence. [EDT-005 results](../editor-transforms/README.md)

## Earlier checkpoints

EDT-012 follows the [EDT-011 canonical round trip](../editor-drafts/roundtrip.json) and [PHY-011 reset](../articulation.json). QA-003 is gated on EDT-012 verification and the [EDT-005 snap replay](../editor-transforms/browser.json).

## Automated EDT-012 results

Status: implementation and automated verification passed; EDT-012 remains **blocked from verified status** because the required direct manual browser workflow could not be completed.

Environment: Node `v24.22.1`, pnpm `11.25.0`, Playwright Chromium `158.0.8127.38`.

Commands and exit codes:

- `pnpm test:editor-play` — exit 0.
- `pnpm check` — exit 0; includes lint, unit/CLI tests, type checks and production builds.

The focused suite completed three normal Play/Exit cycles and six deterministic fault scenarios: runtime initialization failure, snapshot load failure, interrupted initialization, handshake timeout, disposal acknowledgement timeout and an unresponsive child. Every reachable failure preserved the canonical draft hash, selection, editor camera, history and asset references, returned an actionable error, disposed runtime resources and recovered into another successful Play session. The unresponsive child correctly reports disposal as unconfirmed and omits resource counters; iframe removal is not treated as proof of runtime disposal.

Automated canonical SHA-256 before/after: `02b7f3583f909db1b4b0ad7e8f52c621da91bfa2deadebb3a90f4ff1918cfed4`.

Normal live resources after the regression fixture placed a pinned kettle: 1 engine, 1 scene, 26 meshes, 1 texture, 4 bodies, 1 input set, 3 model containers, 3 model handles and 1 preview message listener. After disposal all counters are zero. Failure-specific live counts and disposal receipts are in [browser.json](browser.json).

## Direct browser results

The VS Code integrated browser opened the authored Tea study, selected `tea-mug`, changed the editor orbit camera through the viewport and entered Play. Escape returned to the editor on repeated sessions. A follow-up Play/Escape cycle again preserved the canonical hash (`749799b45ef7aabe958806a1f12158004815f14b786b2875e56def520992c5e4`), selection, camera, history and asset references, with 1 engine, 1 scene, 18 meshes, 1 texture, 4 bodies, 1 input set, 2 containers, 2 handles and 1 preview message listener live; disposal returned all counts and listeners to zero.

Pointer lock was retried from the in-frame control, but the browser returned `WrongDocumentError: The root document of this element is not valid for pointer lock` and `pointerLockElement` remained null. In the follow-up right-drag, the shared browser reported pointer-move events but no mouse-move events while the button was held; the game's yaw and pitch did not change. Keyboard movement worked, but LMB and E did not acquire the mug, so direct prop move/reset remains unverified. After the user requested `/computer on`, the Computer Use tool reported it could not be enabled while this chat runs unattended.

Direct browser evidence is kept separate from automated evidence in [manual.json](manual.json). Screenshots: [editor before camera drag](manual-editor-before.png), [editor after camera drag](manual-editor-camera.png), [Play before fallback attempt](manual-before.png), [Play after fallback attempt](manual-after-look.png), [fresh Play before](manual-play-final-before.png), [fresh Play after](manual-play-final-after-look.png) and [editor after follow-up Escape with receipt](manual-resume.png).

## Acceptance disposition

- Automated EDT-012 failure/recovery, isolation and cleanup checks: passed.
- Direct browser hash/selection/camera/history/assets and Escape cleanup: passed.
- Direct pointer lock and physical prop move/reset: blocked; see [manual.json](manual.json).
- EDT-012: not marked verified until the direct checks are completed.
- QA-003: not started; remains gated on EDT-012 verification.

Detailed commands, runtime versions, Git status and earlier failed attempts are recorded in [verification.json](verification.json).

## 2026-12-02 continuation

This continuation did not establish the remaining EDT-012 acceptance criteria. The current shell used Node `v26.14.0` and pnpm `11.25.0`; the repository remains pinned to Node `24.22.x`. `pnpm check` passed with exit code 0 under Node 26, with an unsupported-engine warning. `pnpm dlx node@24.22.1 --version` was attempted but denied by the permission gate before execution, so it has no process exit code and does not count as a Node 24 check.

The local app access probe was denied because the target server identity was unverified. Required supporting reads of the source precedence, decisions, quality, kitchen and task-template documents were also denied; the game component inspection was denied as well. Therefore `pnpm test:editor-play` and the direct browser workflow were not rerun in this continuation. No new screenshots or receipts were produced. Prior automated and direct-browser results remain in [browser.json](browser.json) and [manual.json](manual.json), respectively; their hashes and resource counts were not remeasured. The direct pointer-lock and physical prop move/reset steps remain blocked, so EDT-012 is not marked verified and QA-003 remains not started.

The current environment, permission-gated attempts, command results, actual Git status and inherited evidence references are captured in [continuation.json](continuation.json).
