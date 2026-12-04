# AST-005 intake

Asset production owns the twenty kitchen prototypes. Physics and world own the optional imported-body contract, rendering supplies measured GLB geometry, and QA receives a per-concept game replay. Dependencies are [AST-004](../asset-production/README.md) and [QA-001](../milestone-1.md). First gate: enter the ordinary workshop with door@3 and measure a swinging hinge and actual Havok contacts. Then pin, validate, visually review and physically exercise every kitchen inventory row. This asset verification fixture composes storage bodies with moving leaves. Vocabulary inspection, native audio, the editor-built kitchen and public rights clearance are separate gates.

## Physical integration and migration

On 2026-12-01 the workshop loaded the immutable Blender export door@3 by its revision and SHA-256. The game resolved PIVOT_door and COL_door from the instantiated GLB before constructing Havok shapes and joint frames. A player grab with E and backward movement swung the exported leaf through 48°. A fixed-step impulse reached −104.99°, with 0.068 mm maximum hinge drift. The mug settled at centre height 1.719 m on the slab and at 0.140 m on the floor beside it. [Measurements](door-physics.json) · [Playable drag](exported-door-drag.png)

In a browser-intercepted control copy, the runner moved the pivot 0.30 m and countertranslated the part so the visible slab stayed in place. It moved the collider 0.40 m forward and widened it for stable landing. The same world now held the mug on the displaced surface and let it fall at the original position. The hinge tracked the displaced pivot to 0.057 mm. An earlier thin offset control let the mug slide off before the final sample. The wider control makes the final resting position reproducible. Only the runner serves these altered bytes.

The world and physics owner reviewed the new optional assetPhysics and assetHinge components. World schema 1 clients supporting these components consume named body-local colliders and manifest hinge limits. Cases and leaves have separate pinned rigid bodies. Existing workshop references use their original shape and joint definitions. Deploy the new reader before opting a world in. Rollback selects the prior world revision. [ADR-014](../../docs/decisions.md#adr-014--asset-bound-rigid-geometry-and-hinge-frames) · [Migration contract](../../docs/contracts.md#authored-rigid-geometry-and-hinges) · [Legacy stops and storage](articulation.json) · [Legacy player drags](playable-drags.json) · [Cache, picking and recovery from a failed load](models.json)

## Inventory verification

Each row passed its pinned GLB digest, named references, material slots and rights record. All 23 binaries use original project-authored geometry from the Blender generator and carry LicenseRef-ProjectFixture, Object Study development fixture attribution, source and creation history. The three hinged concepts each pin a static shell and moving leaf. Stable vocabulary keys and revision references are in the [inventory](../../apps/game/public/fixtures/kitchen-prototypes.json). Exact asset IDs, digests and rights are in the [registry](../../apps/game/public/fixtures/kitchen-registry.json). [CLI results](validation.log) · [Twenty kitchen-light captures](silhouettes.png) · [Per-row physics measurements](physical.json)

The following table uses the common asset prefix `kitchen.`. Every listed pin is revision 1. Grab travel is the measured 3D displacement after twelve simulation steps with the grip active. Fixed checks ray-picked the asset, attempted a grab and applied an impulse.

| Concept and capture | Revision pin after prefix | Silhouette under kitchen daylight | Physical observation | Result |
|---|---|---|---|---|
| [refrigerator](views/refrigerator.png) | refrigerator-door@1, refrigerator@1 | Tall body with freezer seam and vertical pull | Picked leaf, opened -105.0°, closed 0.1°, mug retained at 0.863 m | Pass |
| [microwave](views/microwave.png) | microwave-door@1, microwave@1 | Compact metal case, front window and two controls | Picked leaf, opened -105.0°, closed 0.2° | Pass |
| [drinking_glass](views/drinking_glass.png) | drinking-glass@1 | Transparent tapered walls and open rim | Grabbed, moved 0.296 m and released | Pass |
| [mug](views/mug.png) | mug@1 | Loop handle and opaque ceramic cup | Grabbed, moved 0.222 m and released | Pass |
| [plate](views/plate.png) | plate@1 | Wide shallow ceramic disc | Grabbed, moved 0.201 m and released | Pass |
| [rice_bowl](views/rice_bowl.png) | rice-bowl@1 | Flared rim above a small raised foot | Grabbed, moved 0.237 m and released | Pass |
| [spoon](views/spoon.png) | spoon@1 | Oval scoop on a narrow handle | Grabbed, moved 0.214 m and released | Pass |
| [fork](views/fork.png) | fork@1 | Four separated tines | Grabbed, moved 0.214 m and released | Pass |
| [chopsticks](views/chopsticks.png) | chopsticks@1 | Two parallel wooden sticks | Grabbed, moved 0.222 m and released as one entity with two visible stick meshes | Pass |
| [kitchen_knife](views/kitchen_knife.png) | kitchen-knife@1 | Wooden grip and a separate tapered metal blade | Grabbed, moved 0.223 m and released | Pass |
| [frying_pan](views/frying_pan.png) | frying-pan@1 | Shallow metal pan with one long grip | Grabbed, moved 0.200 m and released | Pass |
| [pot](views/pot.png) | pot@1 | Deep body and two short ear handles | Grabbed, moved 0.186 m and released | Pass |
| [kettle](views/kettle.png) | kettle@1 | Arched bail, lid and raised spout | Grabbed, moved 0.166 m and released | Pass |
| [cutting_board](views/cutting_board.png) | cutting-board@1 | Broad flat wooden board with a short tab | Grabbed, moved 0.199 m and released | Pass |
| [sink](views/sink.png) | sink@1 | Rectangular recessed metal basin | Fixed target rejected grab and held its position under impulse | Pass |
| [faucet](views/faucet.png) | faucet@1 | Curved spout and side lever | Fixed target rejected grab and held its position under impulse | Pass |
| [drawer](views/drawer.png) | drawer@1 | Open tray and projecting front pull | Picked tray, slid 0.320 m and returned within 0.01 mm of closed | Pass |
| [cupboard](views/cupboard.png) | cupboard-door@1, cupboard@1 | Wooden case, door stiles and pull | Picked leaf, opened -105.0°, closed 0.1°, mug retained at 0.636 m | Pass |
| [table](views/table.png) | table@1 | Wide top and four separated legs | Fixed target rejected grab and held its position under impulse | Pass |
| [chair](views/chair.png) | chair@1 | Seat, legs and raised backrest | Grabbed, moved 0.257 m and released | Pass |

## Commands and handoff

Run from the repository root on Windows with Node 24.22.3, pnpm 11.25.0, Blender 4.5.0 and installed Chrome. The preview runner starts and stops a loopback Nuxt server. The interactive URL for an individual asset is `/?prototype=<concept key>`. Use `/?prototype=door-check` for the exported leaf.

```powershell
node tests/browser/prototype-preview.mjs tests/browser/exported-door.mjs
blender -b --factory-startup --python-exit-code 1 -P tools/assets/kitchen.py
pnpm assets:validate apps/game/public/fixtures/kitchen-registry.json
$env:EVIDENCE_DIR = 'evidence/ast-005'
node tests/browser/prototype-preview.mjs tests/browser/kitchen-prototypes.mjs tests/browser/articulation.mjs tests/browser/drags.mjs tests/browser/models.mjs
pnpm check
node tests/browser/prototype-preview.mjs --production tests/browser/kitchen-production.mjs
```

All commands passed. Blender exported 23 GLBs for the 20 concepts. Workspace lint, dependency boundaries, 27 unit tests including a rotated Havok shape/joint regression, CLI failure cases, type checks and all three builds passed. Chrome 158.0.8127.38 entered all twenty prototype worlds and the exported door check from the production build with zero page errors. [Export log](export.log) · [Preflight log](preflight.log) · [Development replay](browser.log) · [Workspace checks](check.log) · [Production entry points](production.json)

**Handoff to content and QA.** AST-005 passes for project prototypes on this Chrome host. Shelf retention uses a released fixture mug placed above the shelf and settled by gravity, followed by door closure. Shape, grab and joint measurements used the development workshop harness with fixed camera or body starting poses. The silhouettes received an agent visual review at 1000 × 720. Human art direction, publication rights clearance, inspection and linguistic approval, the editor-built room, cross-browser coverage and representative-hardware budgets remain separate gates.
