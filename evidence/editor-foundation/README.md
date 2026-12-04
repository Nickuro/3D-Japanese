# Editor foundation intake

| Ticket and owner | Prerequisite evidence | Acceptance at the entry point |
|---|---|---|
| EDT-001 · runtime | [RND-003 model cache](../milestone-2/models.json), [PHY-005 settled body](../foundation-browser.json) | Enter a second pinned world, reject an unknown asset by ID, fail partway through GLB loading, check resource counts and retry. |
| EDT-002 · editor | EDT-001 browser receipt | Select both ends of a parent relationship by stable ID and reject a cycle at the edited parentId field. |
| EDT-003 · editor and assets | EDT-002 browser receipt, [AST-002 validator](../asset-production/cli.log), [AST-005 approved prototypes](../ast-005/README.md) | Search the approved kitchen registry, place a revision in the draft, and inspect both entity and dependency pin. |

Basis: v0.4 editor and world contracts, ADR-013/014. These tickets supply world loading, hierarchy and palette. Editor drafts are session-local.

## Verified handoff · 2026-12-01

| Ticket | Observed behavior and evidence |
|---|---|
| EDT-001 | From the workshop, the Tea study link loaded world schema 1, tea-study@1, through GameRuntime. Its floor, table and tea-mug appeared in the running simulation. An extra declared dependency produced “Unavailable asset dependency unlisted-pot@1”. In a separate run the table GLB loaded before the mug request failed with HTTP 503. Scene, mesh, texture, body, input, container and handle counts all returned to zero. Retry received HTTP 200 for both GLBs and entered play. The production build repeated the error and retry with its QA API absent. [Development counts](world.json) · [Production requests](world-production.json) · [Game frame](tea-study.png) |
| EDT-002 | The editor starts with a draft of the study. Its table is at the identity origin, with tea-mug grouped beneath it. Selecting each row displayed its stable ID. Assigning the mug as the table's parent produced “entities.1.parentId · table: parent cycle through table”. The original relationships survived rejection. Detaching the mug succeeded and survived switching selections. [Browser receipt](hierarchy.json) |
| EDT-003 | The palette admits the 23 prototype revisions by matching ID, version and GLB digest in the AST-005 registry to the [approval list](../../apps/editor/app/approved-revisions.json). Search for kettle@2 returned no results. Two placements of kitchen.kettle@1 at (1.25, 0, −0.8) m created distinct stable IDs and one dependency entry. Changing the search and selecting a different catalog item preserved both placed references. The inspector, hierarchy and floor plan selected the same instance. [Placement receipt](palette.json) · [Editor screenshot](editor.png) · [23 GLB validation results](registry.log) |

### Reproduce

Use Node 24.22.3 and pnpm 11.25.0 from the repository root. The runs used installed Chrome 158.0.8127.38. The runner starts and stops each local server. In the interactive game choose **Tea study**. In the editor, select **table** or **tea-mug** in the hierarchy, or search the palette, select a revision, enter its coordinates and click **Place**.

```powershell
pnpm assets:validate apps/game/public/fixtures/kitchen-registry.json
pnpm check
node tests/browser/prototype-preview.mjs tests/browser/world-loading.mjs
$env:CHECK_PRODUCTION='1'
node tests/browser/prototype-preview.mjs --production tests/browser/world-loading.mjs
$env:PREVIEW_APP='editor'
node tests/browser/prototype-preview.mjs tests/browser/editor-hierarchy.mjs tests/browser/editor-palette.mjs
node tests/browser/prototype-preview.mjs --production tests/browser/editor-hierarchy.mjs tests/browser/editor-palette.mjs
```

Workspace lint, boundaries, 27 unit tests, CLI subprocess checks, type checking and three production builds passed. The game type checker emitted a Vue Router Volar plugin export warning and exited successfully. The final editor build and production browser replay passed. [Workspace log](check.log) · [Final editor build](editor-build.log)

### Compatibility and limits

The world and asset formats retain schema version 1. Legacy workshop primitives resolve through their known revision-1 IDs. Unknown revision-1 IDs now produce a dependency error. New worlds use an explicit revision in the URL and their manifest must match the requested pin. Asset approvals apply to project fixture use and pin the binary digest. An updated binary requires its own review.

The floor plan shows axis-aligned footprints. A placement creates an entity with the reviewed dimensions and the supplied local position. New instances start with an empty component list. Reloading resets the in-memory draft. Persistence, component editing, gizmos, snapping and editor playtest belong to later tickets. Verification covered one desktop Chrome installation.
