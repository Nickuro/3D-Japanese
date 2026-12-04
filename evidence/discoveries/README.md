# LRN-005 task brief

Learning and platform own guest discovery persistence. LRN-004 verified [two mug instances in the journal](../journal/browser.json). SYS-001 verified [separate IndexedDB stores, rollback and retry](../local-study/browser.json). ADR-007, the learning and platform specs, and AC-L08 / AC-P09 govern the game path.

Persist the first resolved entry per guest, language and lexeme in the existing local repository. Preserve its sense, content revision and first discovery time. Restore journal rows and counts when the production workshop opens. Keep existing study notes, settings and room reset behavior compatible. Verify equivalent instances, refresh, reset, and a retryable failed write through player controls. Capture journal text and committed records in a fresh Chrome context.

## Verified handoff · 2026-12-02

Learning and platform to QA. LRN-005 passed through the production workshop on Chrome 158.0.8127.107, Node 24.22.3 and pnpm 11.25.0, from the working tree based on 56a9ef9. Content pins were workshop@4 and ja-fixture@2.

| Player action | Journal rows | Committed discovery records |
|---|---:|---:|
| Inspect mug | 1 | 1 |
| Inspect mug-spare in the same room | 1 | 1 |
| Refresh the page, enter the game and open the journal before inspecting again | 1 | 1 |
| Carry the mug, open the journal, click Reset room, resume and reopen the journal | 1 | 1 |

All four checkpoints showed マグカップ, まぐかっぷ and “drinking cup with a handle”. Each stored record matched the first record in full, including its UTC discovery time, Japanese lexeme, preferred sense and pack version. A study note saved through the Japanese study page before the first inspection retained its text throughout. AC-L08 and the discovery-retention part of AC-P09 passed.

The workshop restores snapshots from the local repository during startup. The existing guest database v1 learning store uses a compound key for discoveries and string keys for study notes. The repository checks for an existing record and inserts the first snapshot in the same read-write transaction. The room reset operates on the physical world.

In a fresh guest context the replay aborted the transaction after the first insert request succeeded. Chrome showed the unsaved count and Retry save. The journal retained the word while IndexedDB held zero records. Clicking retry and refreshing yielded exactly one saved discovery and one journal row.

[Browser results with committed record and timestamp](browser.json) · [Journal after reset](after-reset.png) · [Replay](../../tests/browser/discoveries.mjs)

### Reproduce

From the repository root, with workspace dependencies and Chrome installed, run these commands.

~~~powershell
pnpm --filter @room/game build
node tests/browser/discoveries.mjs
~~~

The replay starts and stops the production game on a dedicated loopback port. It exercises both fixtures via the normal game controls and reads IndexedDB to compare the committed records with the visible journal. Both browser contexts start with clean storage. The browser replay, game production build, game typecheck, workspace lint, and workspace tests (29 unit tests and asset CLI cases) exited 0. Verification covers local guest storage in Chrome.
