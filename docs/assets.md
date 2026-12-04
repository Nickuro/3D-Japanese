# Hybrid asset production

Choose AI Builder for simple repeatable props, custom Blender modelling for important silhouettes or articulated appliances, and licensed libraries for suitable existing pieces. Give each producer the same brief: concept and distinguishing features, dimensions in metres, use distance, mobility, pivot, contact surfaces, material profile, complexity target and references with permitted reuse.

1. Register a stable ID, version, source, creator, licence/attribution and modification history. Keep source .blend files, generation inputs when available, permits and high-resolution masters in development storage.
2. In Blender, scale against a metre reference, apply transforms, choose an origin and separate moving parts. Name ROOT, MESH_body, COL_body, PART_door, PIVOT_door, VOL_storage and MAT_* consistently. Model simple colliders, hinge axis and limits. Give a drinking glass and a handled mug different silhouettes.
3. Export runtime GLB plus manifest, thumbnail, optimised textures and rights record. The manifest pins model and dependencies, physical dimensions, approved material profiles, named parts/colliders, default components and optional concept association. Export into right-handed Y-up space once.
4. Validate geometry, references and budget. Optimise with geometry and texture compression, then preview in the target browser and light rig. Observe the item at inspection distance, on a shelf and in a physical interaction. Reject an AI or library import if its geometry, provenance or behavior fails review.
5. Approve a version, publish immutable runtime payloads and keep Blender sources separate. Changed collision, silhouette or part names require a new revision and a dependent-world check.

## Approval gates

Require valid GLB/manifest, physical dimensions, orientation, origins/pivots, clean geometry, simplified collisions, independent movable parts where applicable, anime profile compatibility, valid concept association where inspectable, recorded source/licence, browser appearance and physics behavior. Record pass, fail or justified inapplicability per asset.

| Asset class | Proposed triangle range |
|---|---|
| Spoon or chopsticks | 50–300 |
| Cup, plate, bowl | 200–800 |
| Small appliance | 500–2,000 |
| Chair or small furniture | 500–2,500 |
| Large furniture | 1,000–4,000 |
| Complex appliance | 2,000–6,000 |

Apply the [kitchen inventory](kitchen.md) and [scene budgets](quality.md) before increasing detail.

## Blender authoring and review

Use Blender 4.5.0 with the repository root as the working directory. Open [door.blend](../tools/assets/door.blend) for the articulated example. The scene uses metric units at scale 1. The slab and box collider coincide, the pull faces Blender -Y and the left hinge rotates around +Z. Keep ROOT → PIVOT_door → PART_door and parent the render meshes and collider to the moving part. Export glTF Binary with +Y Up enabled and include collider meshes and empties. Enter the slab dimensions in runtime XYZ order. The handle projects beyond the slab depth.

The reproducible authoring commands rebuild the development masters as well as the payloads. Run them on a clean copy when preserving hand edits. To review a hand edit, export to a new versioned GLB, update the associated registry including SHA-256, validate it, then import it into an empty metric scene and repeat the measurements in the door script.

```powershell
blender -b --factory-startup --python-exit-code 1 -P tools/assets/door.py
pnpm assets:validate apps/game/public/fixtures/door-export.json
blender -b --factory-startup --python-exit-code 1 -P tools/assets/swatches.py
pnpm assets:validate apps/game/public/fixtures/material-study.json
```

The validator accepts a registry path and an optional public directory. With no arguments it checks the workshop registry. On failure, read the asset ID and field on stderr and use the nonzero exit status to stop the export pipeline.

Append a material from [material-study.blend](../tools/assets/material-study.blend) in Blender, or use its six marked materials from the Asset Browser. Assign one named material per render node. The runtime matches MAT_wood, MAT_ceramic, MAT_metal, MAT_glass, MAT_fabric and MAT_plastic to the corresponding lowercase manifest profile. Run the game and open `/materials` to see the exported swatches on the counter at High and Low quality. [Rights, measurements and reference views](../evidence/asset-production/README.md)
