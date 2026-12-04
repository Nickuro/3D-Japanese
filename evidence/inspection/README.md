# LRN-003 task brief

| Field | Intake |
|---|---|
| Ticket and ownership | P0 manual inspection, learning owner with interaction and game integration. Verification against AC-L02. |
| Prerequisites | LRN-002 [schema-validated Japanese game lookup](../local-study/browser.json), PHY-003 [mapped input and focus](../controls.json), EDT-001 [world loading](../editor-foundation/world.json). |
| Basis | v0.4, ADR-001 and ADR-003, game design, learning, physics/input, kitchen inventory and existing inspectable contract. |
| Player path | Enter the workshop, aim, grab and inspect a mug. Resume holding. Inspect the fixed table and resolve a distinct preferred Japanese entry. |
| Contract and scope | World entity IDs stay stable. The inspectable component supplies concept and range. Deliver a versioned fixture with mug and table; retain the study page's v1 pack. Count distinct successful Japanese lexeme resolutions in the current workshop session. |
| Verification plan | Use desktop Chrome from the workshop entrance. Record counts before/after grab and inspection, lexical fields, repeated inspection, fixed-target behavior and failure recovery. No journal, persistence or audio acceptance in this ticket. |
| Open issue | Japanese additions are fixture content awaiting publication review. |

## Verified handoff

Learning and interaction to QA, 2026-12-02. LRN-003 passed its ticket criterion and the AC-L02 check for these two fixtures. The tested production build used the working tree based on 56a9ef9, workshop@3, world schema v1 and ja-fixture@2. The existing study page also resolved its pinned v1 mug entry in the replay.

The grab system now exposes the held entity or first visible target to the inspection action. The world supplies the entity's inspectable concept and reach. The workshop pauses simulation during lookup and returns control on close. Successful lookup counts the lexeme once per session. The mapped keyboard default is F. Right click also inspects, with right drag reserved for looking in fallback mode.

| Chrome observation | Session discoveries |
|---|---|
| Aimed at the mug, then grabbed it with E. The Japanese entry was absent in both states. | 0 → 0 |
| Pressed F while holding the mug. A substituted HTTP 503 displayed an unavailable message and retry control. | 0 |
| Retried the lookup. The held mug showed マグカップ, まぐかっぷ, “drinking cup with a handle”, noun and drinkware. | 1 |
| Closed inspection, observed the held indicator and inspected the same mug again. | 1 |
| Released the mug, moved sideways and aimed at the fixed worktop. E left it fixed. | 1 |
| Right-clicked the worktop. Its table concept resolved to テーブル, てーぶる, “table”, noun and furniture. Closed inspection and returned to the aimed worktop. | 2 |

[Browser receipt](browser.json) · [Held mug](held-mug.png) · [Fixed table](fixed-table.png) · [Replay](../../tests/browser/inspection.mjs)

### Reproduction and limits

From the repository root, run the following commands with the workspace dependencies and Chrome installed. The replay starts the built game on a dedicated loopback port, opens a fresh browser context, uses the visible controls, records observations and shuts down the server. It substitutes the failed pack response only for the first lookup.

~~~powershell
pnpm --filter @room/game build
node tests/browser/inspection.mjs
~~~

The replay exited 0 on Chrome 158.0.8127.107, Node 24.22.3 and pnpm 11.25.0. Workspace lint, all 29 unit tests, asset CLI checks, game typecheck and production game build exited 0. The game typecheck emitted the existing Vue Router Volar warning. The build reported existing source-map, chunk-size and annotation warnings.

QA can repeat the replay for acceptance. Discovery counts cover a single workshop session. Screenshots and lexical checks cover the two fixture entries in Chrome. Human publication review of Japanese and broader kitchen content remain separate.
