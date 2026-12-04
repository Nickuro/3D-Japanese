# Asset production intake and handoff

Asset tooling owns AST-002, AST-003 and AST-004. QA receives the CLI and export checks, rendering receives the browser review. Basis: v0.4, ADR-005/013, docs/assets.md, docs/kitchen.md and docs/rendering.md. The schema owner retains version 1 and the workshop retains its pinned revisions.

| Ticket | Prerequisite evidence | Proposed path and completion check |
|---|---|---|
| AST-002 | [AST-001 registry and GLB checks](../milestone-2/asset-records.json) | Validate a local registry and its binaries. Exercise successful input and licence, node and collider failures through the shell. |
| AST-003 | AST-002 shell results below | Use Blender to export an articulated metre-scale fixture. Reimport and compare geometry, orientation, hierarchy and pivot to the authoring contract. |
| AST-004 | AST-003 round trip and [RND-004 swatch review](../milestone-2/README.md) | Export six named materials and check their bindings in the game lighting. Capture the preview and document source rights. |

## Verified handoff · 2026-12-01

Asset tooling and rendering verified all three ticket checks locally. The registries use schema 1. The workshop still references door@2 and cylinder@2. The authoring registry pins door@3 and the material study pins material-study@1. Node 24.22.3, pnpm 11.25.0, Blender 4.5.0 and desktop Chrome 158.0.8127.38 on Windows were used for this run.

| Entry point | Observed result |
|---|---|
| `node tests/asset-cli.mjs` | Both workshop assets passed. Missing licence, unresolved mesh, empty collider list and unresolved collider each exited 1 with the asset and field on stderr. Tests create isolated temporary registries. [Shell output](cli.log) |
| `blender -b --factory-startup --python-exit-code 1 -P tools/assets/door.py` | Imported door@2, saved the Blender master, exported door@3 and reimported into an empty metric scene. The panel and collider both measured 1.29 × 1.36 × 0.08 m in runtime XYZ order. The pivot measured (−0.645, 0, 0) m. The named chain, vertical axis, positive-X pull on the front face and both material names passed before and after export. [Measured bounds and node lists](blender.log) |
| `pnpm assets:validate apps/game/public/fixtures/door-export.json` | Exit 0. Digest, render slots, collider geometry, pivot and part references resolved in the exported binary. [Result](door-cli.log) |
| `blender -b --factory-startup --python-exit-code 1 -P tools/assets/swatches.py` followed by `pnpm assets:validate apps/game/public/fixtures/material-study.json` | Six Blender library materials and their sample meshes exported. Each exported primitive used the MAT_ name required by its declared profile. [Export](swatch-export.log) · [Validation](swatch-cli.log) |
| `pnpm check`, final `pnpm lint` and `pnpm test` | Workspace lint, boundaries, 26 unit tests, TypeScript checks and all three application builds passed. The final test entry also exercised the CLI subprocess exits. [Integrated checks](check.log) · [Final tests](tests.log) |
| Production preview and visual review | Entered the workshop, loaded the exported GLB in the material study, checked the asset-records page and replayed its three rejection cases. Five GLB responses returned HTTP 200 during the smoke run. Both material captures completed without browser errors. [Smoke](production.json) · [Asset records](asset-records.json) · [Capture metrics](materials.json) |

### Review under kitchen daylight

The screenshots show the exported geometry bound through the game's ModelCache. The viewport was 1920 × 1080. High used a 1728 × 485 render buffer and Low used 1152 × 323. [High capture](materials-High.png) · [Low capture](materials-Low.png)

| Export slot | Runtime profile | Observed in both captures |
|---|---|---|
| MAT_wood | wood | Curved brown grain crosses the shadow band. |
| MAT_ceramic | ceramic | A tight white glaze highlight sits above the mint shadow band. |
| MAT_metal | metal | Light and dark reflection bands wrap around the upper hemisphere. |
| MAT_glass | glass | The stripe and cookware are visible through the centre, inside a bright rim. |
| MAT_fabric | fabric | Matte terracotta with a fine weave. The weave softens at Low. |
| MAT_plastic | plastic | Broad soft amber highlight, visibly wider than the ceramic highlight. |

### Rights and limits

The cabinet derives from the project's original procedural cabinet. The swatch geometry and six material slots were authored from Blender primitives for this review. Both records attribute the Object Study development fixture and use LicenseRef-ProjectFixture for the game and its verification builds. The source paths, modification history and terms travel with each revision. [Door rights record](../../apps/game/public/fixtures/door-export.json) · [Swatch rights record](../../apps/game/public/fixtures/material-study.json)

The Blender measurements cover a static export and its pivot geometry. Interactive hinge motion in the workshop still uses the existing whole-entity physics fixture. The visual assessment covers this Chrome light rig at two render scales. Production art approval, public distribution rights review and other GPUs or browsers remain open. Blender reported a user extension-cache write warning during background execution. The export, reimport and assertions completed successfully. These checks contribute fixture evidence to AC-R01, AC-Q01 and AC-Q02. Full kitchen gates require the production inventory.

### Repeat the browser checks

From the repository root after the build, run the production smoke. It starts and stops its own local server.

```powershell
$env:EVIDENCE_DIR = 'evidence/asset-production'
node tests/browser/rendering-production.mjs
```

For the screenshots, start the built game in one terminal.

```powershell
$env:NITRO_PORT = '3189'
$env:NITRO_HOST = '127.0.0.1'
node apps/game/.output/server/index.mjs
```

In a second terminal, run the observations and then stop the server. A development server start on port 3000 encountered an existing Nuxt process record, so this run used the production build on loopback.

```powershell
$env:EVIDENCE_DIR = 'evidence/asset-production'
$env:GAME_URL = 'http://127.0.0.1:3189'
node tests/browser/materials.mjs
node tests/browser/asset-records.mjs
```
