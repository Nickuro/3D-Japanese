# Authorized task briefs

| Ticket and owner | Basis and prerequisite | Proposed change and verification |
|---|---|---|
| SYS-001 · platform | ADR-007, platform spec, FND-004 [schema run](../integrated-check.log) | Add guest IndexedDB v1 to the game. Change a reading preference and fixture study note, save and refresh. Abort an update and compare the retained form and previous committed values, then retry. |
| LRN-002 · learning | ADR-003, learning spec, kitchen mug, LRN-001 [editor receipt](../editor-drafts/languages.json) | Load ja-fixture@1 in the game through the existing vocabulary schema. Show the preferred mug sense, form, reading and English gloss. Substitute a bad gloss sense ID in the HTTP response and check the player diagnostic. |

Verification uses a fresh desktop browser context from the workshop. The platform and learning owners share the study page. The note is a manually edited fixture learning record. Existing content IDs and schema contracts carry forward.

## Verified handoff · 2026-12-02

The platform and learning owners verified the production game built from the working tree based on 56a9ef9 with Node 24.22.3, pnpm 11.25.0 and Chrome 158.0.8127.107. From the workshop header, **Japanese study** opens the study page. The browser used an isolated guest context.

- SYS-001 passed. Separate settings and learning stores reloaded the reading preference and mug note. A test-injected abort after the first successful put rolled back both edits. The player saw the error and retained both values. A second tab still read the prior commit. Retry and refresh produced the edited pair.
- LRN-002 passed for ja-fixture@1, vocabulary schema v1. The schema-validated preferred sense supplied the displayed form, reading and English gloss. A substituted HTTP response containing a missing sense ID produced a field-specific error. Restoring the fixture and clicking Retry load reopened the entry.
- Scope of verification was desktop Chrome and the Japanese mug fixture. Linguistic publication review is separate.

[Browser observations](browser.json) · [Replay script](../../tests/browser/local-study.mjs)

### Reproduce

From the repository root in PowerShell, build and serve the game in one terminal.

~~~powershell
pnpm --filter @room/game build
$env:NITRO_HOST='127.0.0.1'
$env:NITRO_PORT='4347'
node apps/game/.output/server/index.mjs
~~~

In a second terminal on the same host, run the browser checks. Chrome must be installed. Each replay starts with empty browser storage and writes the receipt after every assertion passes.

~~~powershell
$env:GAME_URL='http://127.0.0.1:4347'
node tests/browser/local-study.mjs
~~~

The browser replay, game production build, game typecheck, workspace lint and workspace test command all exited 0. The test run passed 29 unit tests and the asset CLI cases. The game typecheck emitted the existing Vue Router Volar warning. Build warnings covered CSS source maps, chunk size and a Rollup annotation.
