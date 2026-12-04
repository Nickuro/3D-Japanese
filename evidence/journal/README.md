# LRN-004 task brief

Learning owns the P0 vocabulary journal. Its prerequisite, LRN-003, has a [production browser receipt](../inspection/browser.json) for held and fixed inspection and a failed lookup. The v0.4 learning and game design and ADR-001/003 establish explicit discovery and language-specific senses.

Keep the resolved Japanese entry from each successful inspection in the workshop session. Use the existing language and lexeme identity for both the session count and journal list. Add a second physical mug to the workshop fixture using the same asset and concept. Let players show or hide readings and English translations independently in the Tab journal.

Acceptance covers AC-L03, AC-L05 and AC-L06. Verify in desktop Chrome from the production game entrance. Inspect both mugs, check actual journal rows, exercise all four display combinations, and reopen the journal after resuming play. Include the empty journal and failed lookup as negative controls. Cross-refresh discovery persistence belongs to LRN-005.

## Verified handoff · 2026-12-02

Learning to QA. LRN-004 passed AC-L03, AC-L05 and AC-L06 for workshop@4 with ja-fixture@2. The production game came from the working tree based on 56a9ef9 and ran in Chrome 158.0.8127.107 under Node 24.22.3. The workshop now has two instances of mug@1 with distinct entity IDs and the same mug concept. The journal and discovery count use the same collection of successfully resolved entries.

| Action from the workshop entrance | Observed journal |
|---|---|
| Look at the first mug and press Tab. Repeat after a simulated HTTP 503 during inspection. | Empty in both cases, zero discoveries. |
| Inspect mug with F, close inspection and press Tab. Resume, strafe right and repeat on mug-spare. | Both inspection panels identified their respective entity. The journal contained the same single マグカップ row after each. |
| Change Show reading and Show translation. | Each of the four combinations displayed exactly the selected fields. The written form stayed visible throughout. |
| Resume play and reopen the journal. | Reading remained enabled and translation remained hidden. Restoring translation displayed the original gloss. |
| Inspect the fixed worktop and open the journal again. | テーブル appeared as a second row. Hiding both fields left the two Japanese written forms. |

[Browser receipt](browser.json) · [Journal after inspecting both mugs](two-mugs.png) · [Replay script](../../tests/browser/journal.mjs)

### Reproduction

From the repository root, with the workspace dependencies and Chrome installed, run:

~~~powershell
pnpm --filter @room/game build
node tests/browser/journal.mjs
~~~

The replay serves the built game on its own loopback port, enters through the workshop homepage, and uses player controls and visible UI. It records the inspection source IDs, exact visible rows and HUD counts. Each run uses a fresh Chrome context and closes its server. The final replay passed twice consecutively, with no uncaught page errors. An earlier run missed the second mug during strafing; the replay now observes the target label each animation frame.

Workspace lint, 29 unit tests and asset CLI cases, game typecheck, and the production game build exited 0. Typecheck emitted the existing Vue Router Volar warning. Build warnings covered CSS source maps, chunk size and a Rollup annotation. The journal and its display choices are scoped to the current workshop session.
