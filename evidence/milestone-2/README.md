# Milestone 2 · Browser verification

Verified AST-001, RND-003, RND-004 and RND-005 in dependency order against the local game. The starting point was the [verified physics sandbox](../milestone-1.md). The current fixture is workshop revision 2, shared world schema version 1. Chrome 158.0.8127.38 ran at a 1920 × 1080 desktop viewport.

## Reproduce

Use Node 24.22.3 and pnpm 11.25.0 from the repository root.

```powershell
pnpm install --frozen-lockfile
pnpm dev:game
```

With the game running on port 3000, use another terminal:

```powershell
pnpm test:rendering
pnpm check
node tests/browser/rendering-production.mjs
```

The last command starts the built game on loopback, checks all three routes and stops its own server. The development checks use installed Chrome. Run `node tools/fixtures/render-assets.mjs` to regenerate the two original GLBs and their digest-pinned registry. The four browser runners live in [tests/browser](../../tests/browser). [Build log](integrated-check.log) · [Browser results](browser.log) · [Production smoke](production.json)

## Asset records and handles

The game [asset records page](http://127.0.0.1:3000/assets) validated the canister body and lid, cabinet panel and pull, named colliders, material slots, pivots, part hierarchy, source and project fixture licence. It rejected a missing licence, an unresolved pivot and an incorrect binary digest. [Results](asset-records.json) · [Screenshot](asset-records.png)

On entering the [workshop](http://127.0.0.1:3000), two GLB requests produced two cached containers and four handles. Each canister shared the other’s body geometry and material IDs. A camera ray picked each distinct stable entity ID. Moving the first left the second at its authored position. A 503 on the second model after the first had loaded released the partial scene; retry succeeded. [Resource IDs, picks, transforms and failure counts](models.json)

| Tracked resource | Loaded before play | After unload | After failed load |
|---|---:|---:|---:|
| Scenes / meshes | 1 / 66 | 0 / 0 | 0 / 0 |
| Textures / physics bodies | 1 / 42 | 0 / 0 | 0 / 0 |
| Model containers / handles | 2 / 4 | 0 / 0 | 0 / 0 |

The ten-cycle baseline check exposed unused PBR lookup textures during rapid reloads. The loader now validates authored material slots and assigns project shaders directly. A second regression exposed stale child picking bounds immediately after a body teleported. Child picking now synchronizes its world matrix before intersecting the ray. [Ten unloads](regression-run/evidence/foundation-browser.json) · [Cabinet drag](regression-run/evidence/cabinet-door.png)

**Articulation limit.** The GLB validates PART_door, PIVOT_door and COL_door. Its rendered hierarchy follows the existing whole-entity body. The physics fixture binds its authored hinge to the entity root and its static anchor to the floor. It has no general nested-GLB joint or collider importer. The canister uses the existing cylindrical physics shape. [Decision and contract impact](../../docs/decisions.md)

## Material review

Open the [material study](http://127.0.0.1:3000/materials) and switch Quality. The two reference views use the same geometry, view and kitchen light direction.

| Profile | Visible cue at both settings |
|---|---|
| Wood | Directional grain follows the curved sample across the light bands. |
| Ceramic | A small, bright glaze highlight sits over the opaque cel bands. |
| Metal | Broad alternating reflection bands wrap the gray sphere. |
| Glass | The stripe and cookware remain visible through the center. The brighter rim defines the edge against the countertop. |
| Fabric | Muted terracotta shading and fine weave. The weave becomes subtler at Low. |
| Plastic | Broad, soft highlight on opaque amber, distinct from the sharper ceramic highlight. |

[High reference](materials-High.png) · [Low reference](materials-Low.png) · [Buffer sizes, browser errors and 60-frame samples](materials.json)

## Target review

Enter the workshop with the mug under the crosshair. Aim beside it at the worktop, then look away. Open Controls before entering to repeat at Low. The mug contour includes the handle opening. The table contour respects foreground props. Only the current entity receives the cue. Empty aim clears it and the fixed table rejects a grab.

| Desktop preset | Movable target | Fixed target |
|---|---|---|
| High, 1920 × 972 game canvas | [Mug](outline-High-mug.png) | [Worktop](outline-High-worktop.png) |
| Low, 1280 × 648 buffer scaled to the same viewport | [Mug](outline-Low-mug.png) | [Worktop](outline-Low-worktop.png) |

[Recorded target transitions and frame intervals](outlines.json). These are fixture legibility checks. Production art direction and other browser/GPU combinations remain outside this review.
