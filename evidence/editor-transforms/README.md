# Editor transform intake

| Ticket | Owner | Prerequisite | Editor verification |
|---|---|---|---|
| EDT-004 | Editor | [EDT-003 palette replay](../editor-foundation/palette.json) | Pick a pinned instance, drag translation, rotation and scale handles, repeat numerically under a transformed parent and compare local and world poses. |
| EDT-005 | Editor | EDT-004 transform path | Exercise 0.25/0.01 m and 45/5 degree increments. Pick the actual cupboard shelf and measure bowl support against its plane. |
| EDT-006 | Editor | EDT-004 transform path | Compare multi-move drag, undo, redo and a divergent edit by ID and asset pin. |

Basis: v0.4 manual editor, world transform contract and AC-E04 / transform portion of AC-E06. Work stays in the editor and browser verification. No schema migration. Session-local authoring only. Persistent drafts belong to EDT-011.

## Editor handoff · 2026-12-01

Editor owner to QA and the next editor owner. Starting content is tea-study@1, schema 1, with the original table and mug plus palette placements of kitchen.cupboard@1 and kitchen.rice-bowl@1. The test runs through editor controls in desktop Chrome. [Complete before/after transforms, picks, pins and history](browser.json)

| Ticket | Observed outcome | Browser capture |
|---|---|---|
| EDT-004 | Picked tea-mug in the 3D viewport after translating and rotating its parent. Replayed move X, rotate Y and scale Z numerically in both coordinate spaces. Each replay matched the gizmo's parent-local and world position, quaternion and dimensions within 0.000002 per component. | [Selection](selection.png), [local move](local-move.png), [local rotation](local-rotate.png), [local scale](local-scale.png), [world move](world-move.png), [world rotation](world-rotate.png), [world scale](world-scale.png) |
| EDT-005 | Dragged with both grid settings and checked numeric grid placement. Snapped the bowl to the picked interior MESH_shelf face. Independently compared the exported shelf height to the bowl geometry. Repeated at 35° to exercise an offset support point, checking 784 model and collider vertices. | [Coarse grid](grid-Coarse.png), [fine grid](grid-Fine.png), [upright bowl](bowl-on-shelf.png), [tilted support](tilted-support.png) |
| EDT-006 | One undo reverted a 12-move drag, redo restored its final pose, and a different numeric edit disabled redo. Escape abandoned a live drag without consuming an undo step. Parent edits and palette placements used the same history, including instance IDs and dependency pins. | [Drag](drag.png), [undo](undo.png), [redo](redo.png), [new branch](branch.png) |

### Reproduce

From the repository root, use Node 24.22.3, the pinned workspace dependencies and an installed Chrome browser. The driver opens the production editor, exercises real mouse input and numeric fields, verifies results and writes captures and JSON here.

```powershell
pnpm --filter @room/editor build
$env:PREVIEW_APP='editor'
node tests/browser/prototype-preview.mjs --production tests/browser/editor-transforms.mjs
```

For manual inspection, start the editor with `pnpm dev:editor`. Select an entity by clicking its mesh or hierarchy row. Choose a transform and coordinate space, then drag a coloured axis handle or enter values and apply. Drag the viewport background to orbit and use the wheel to zoom. For surface placement, select the moving object, press **Snap to surface** and click the supporting face. Undo and redo are available beside the viewport.

The editor consumes the same reviewed GLBs, mesh slots and asset digests as the runtime. Stored dimensions are metres. A parent's stretch is its edited size divided by its pinned natural dimensions. World editing converts through the inverse parent frame. The inspector uses degrees and the draft stores normalized XYZW rotations. A rotation or scale requiring a shear outside the draft format reports an error. Surface contact uses the lowest transformed render or collider vertices along the picked face normal. Other scene geometry is outside this contact-plane test.

**Session-local limitation.** Refresh restores the three starter entities and clears undo and redo. Persistent save/load belongs to EDT-011. AC-E04 was exercised in this fixture. EDT-006 covers the transform portion of AC-E06. Its structural portion depends on construction tools. This run covers desktop Chrome.

[Workspace lint, boundaries, unit/CLI tests and editor typecheck](checks.log) · [Production editor build](build.log) · [Browser replay source](../../tests/browser/editor-transforms.mjs)

In the production replay the shelf top measured 0.496299999 m. The upright bowl bottom was 0.000000043 m above it. The tilted bowl's lowest vertex was 0.000000017 m below the plane, within the 0.000002 m comparison tolerance, with its pivot at 0.533582449 m. EDT-007 floor construction now has its history prerequisite and awaits separate authorization.
