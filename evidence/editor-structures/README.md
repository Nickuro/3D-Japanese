# Structural authoring intake

Editor owner with runtime/rendering integration and QA. EDT-007 uses the [verified EDT-006 history](../editor-transforms/browser.json). EDT-008 follows the continuous slab. EDT-009 follows the closed shell. Acceptance covers AC-E02, AC-E03 and the structural part of AC-E06.

Start with zero authored elements. Draw and resize a rectangular slab, trace connected perimeter walls, add a ceiling, and edit rectangular apertures. Retain metres, endpoint references, immutable authored IDs and material parameters. Compile deterministic box@1 solids. Verify commands, rollback, UV repeats and physical picking through the actual game. The draft and game transfer are session-local.

## Handoff · 2026-12-01

Editor and runtime owners to QA. Chrome 158.0.8127.38, desktop viewport 1536 × 1000, Node 24.22.3. The verification used two running applications. The game received the editor's actual compiled world. The development replay measured Babylon render picks and Havok raycasts independently through the game's existing development QA interface. The production replay exercises the transfer and enters play with that interface absent.

| Ticket | Authored operation and runtime result | Captures |
|---|---|---|
| EDT-007 | Started with zero entities. Dragged a 3 × 4 m floor, resized it to 4 × 4 m, then undid and redid the resize. Set thickness to 0.18 m. One render box and one static collider returned faces at Y = 0 and −0.18 m. The top face's UVs span eight repeats on each axis for 0.5 m tiles. | [Empty](empty.png), [resized floor](floor.png), [game floor](floor-game.png) |
| EDT-008 | Traced four connected walls and clicked inside the footprint to add the ceiling. Set clear height to 2.8 m, wall thickness to 0.18 m and ceiling thickness to 0.12 m. Before cutting openings, six face probes and four corner probes hit the closed shell in both engines. | [Editor shell](closed-shell.png), [uncut shell in game](closed-game.png) |
| EDT-009 | Inserted and edited the door and window in the north wall. The door is 1.10 × 2.10 m at offset 0.55 m. The window is 1.20 × 0.90 m at offset 2.35 m, with a 1.00 m sill. Validation rejected an overlap, excessive offset and excessive height. Each error identified the offending fields and retained the exact last accepted draft, revision and compiled world. | [Elevation](openings.png), [overlap](overlap.png), [right boundary](out-of-bounds.png), [top boundary](above-wall.png), [game view](openings-game.png) |

**Clearance measurements.** Rays crossed the north wall normal to its face. Binary searches located each solid/empty transition independently. Values are in metres, rounded to five decimals. The maximum discrepancy was 0.00000763 m. With the wall at Z = −2.00 m, 42 forward steps brought the standing player to Z = −2.800 m through the door and Z = −1.675 m against the window sill.

| Edge | Expected world coordinate | Render | Havok |
|---|---:|---:|---:|
| Door left X | −1.45 | −1.45000 | −1.45000 |
| Door right X | −0.35 | −0.35000 | −0.35000 |
| Door head Y | 2.10 | 2.10000 | 2.10000 |
| Window left X | 0.35 | 0.35000 | 0.35000 |
| Window right X | 1.55 | 1.55000 | 1.55000 |
| Window sill Y | 1.00 | 1.00000 | 1.00000 |
| Window head Y | 1.90 | 1.90000 | 1.90000 |

An initial probe found a ray could pass between two vertically adjacent pier pieces at a neighbouring window's sill height. The compiler now cuts at jambs and leaves full-height piers continuous. The final replay includes the original probe at Y = 1.00 m.

**History and compilation.** One undo restored all three previous window dimensions and the previous compiled revision. One redo reproduced the full draft and world, including the stable opening IDs and box@1 pins. The final shell contains eleven solids. The compiler regression also checks that changing the array order of vertically stacked openings produces identical output. [Undo](opening-undo.png) · [Redo](opening-redo.png) · [Editable parameters](draft.json) · [Compiled manifest](compiled.json)

### Replay

From the repository root, run the following PowerShell commands. The browser driver starts and stops both servers. Development probes record full-precision measurements. Production uses the editor and game builds.

```powershell
node tests/browser/editor-structures.mjs
pnpm --filter @room/editor build
pnpm --filter @room/game build
$env:STRUCTURE_PRODUCTION='1'
node tests/browser/editor-structures.mjs
```

[Editor commands, failed inputs, paired ray hits and player positions](browser.json) · [Production receipt](production.json) · [Production game capture](production-game.png) · [Replay source](../../tests/browser/editor-structures.mjs) · [Workspace checks](checks.log) · [Editor build and typecheck](editor-build.log) · [Game build and typecheck](game-build.log)

**Limits.** The construction workspace supports a rectangular footprint and its four perimeter walls. Shell dimensions and opening positions remain editable in the current tab. Reloading discards the draft and command history. Persistent save/load is EDT-011. The separate game window consumes an immutable snapshot. Verification covers desktop Chrome. The game typechecker emitted the existing Vue Router Volar plugin warning and exited successfully.
