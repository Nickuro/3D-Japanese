# Full manual world editor

A designer starts with an empty scene, draws a floor and connected walls, inserts openings, places assets, assigns behavior and tests the room in first person. This path must cover the whole kitchen. Blender supplies individual assets. The custom browser editor owns environment construction.

| Workspace region | Designer action |
|---|---|
| Library and hierarchy | Search by category, drag reviewed versions into the scene, select nested parts, duplicate, group or hide items. |
| Viewport | Draw floors/ceilings, extend walls, cut door/window openings, manipulate gizmos, snap to grids/surfaces and align objects. |
| Inspector | Edit transforms numerically, select material/light profiles, adjust bodies, pivots and travel limits, place container volumes and bind semantic concepts. Preview active language. |
| Diagnostics and play | Show collision overlays, errors with entity selection, missing dependencies and performance counters. Playtest current draft. |

## Authoring transaction

Store parametric wall endpoints, height, thickness, material and ordered rectangular openings with along-wall offset, sill height, width and height. Store a floor footprint, elevation, thickness and material. Derive ceiling surfaces from designer input. Validate positive spans, openings within wall extent and nonoverlap. Split solids around openings and generate matching colliders. Tile continuous surfaces with repeating UVs. Keep construction definitions in a versioned draft. Proposed compilation emits deterministic versioned structural assets/entities for the runtime world manifest. Round-trip the draft to preserve editable parameters.

Proposed defaults are 0.25 m grid, 0.01 m fine placement, 45°/5° rotation, 2.6 m wall height and 0.15 m wall/floor thickness. Surface snapping uses the chosen support point so a bowl rests on the shelf. Reject a placement that creates an invalid opening. Report the dimension the designer can change.

Every mutation is a reversible command. Cover create/delete/duplicate/transform entity, create/modify wall, add opening, create floor, assign material, update component, assign vocabulary and group. One drag commits one history entry. Group placement, wall plus opening and cascading deletes undo atomically, including children and references. A new edit after undo clears redo. Offer bulk selection, alignment/distribution and reusable prefabs in the expanded editor.

Save a schema-versioned draft with dependency versions. Reload and compare canonical document data. Enter play from a snapshot using the shared runtime. Moving a mug or resetting the sandbox during preview must leave the draft intact. Exit disposes preview resources and restores edit selection/camera. Export validated release data through the [publishing workflow](platform.md).

The [editor foundation handoff](../evidence/editor-foundation/README.md) covers the pinned game world, starter hierarchy, approved prototype palette and session-local placement. Use `pnpm dev:editor` for the editor or `pnpm dev:game` for the workshop and Tea study.

[Transform and snapping handoff](../evidence/editor-transforms/README.md) covers viewport picking, local and world numeric and gizmo edits, grid increments, mesh-face support placement and session-local undo/redo. Refresh resets the draft and command history. Persistent save/load is EDT-011.

## Construct a shell

Choose **New empty draft** to open a fresh construction tab. Drag across the plan to draw the floor. Drag a corner or edit its dimensions to resize it. Use **Wall** to trace each perimeter edge between adjacent corners. After all four walls exist, select **Ceiling** and click inside the footprint. Editing the footprint moves shared wall endpoints and adjusts the ceiling. Wall height and thickness apply around the perimeter.

Select a wall and insert a door or window. Offset starts at the wall's first corner, and sill height starts at floor level. The elevation displays the resulting opening. Select an existing opening to edit it. Invalid dimensions leave the last valid geometry and its history intact. **Open shell in game** sends that revision to a separate game window. A refresh starts a new working session. Use **Save draft** before refreshing and **Load draft** to resume.

## Components and portable drafts

In a new draft, switch between **Construction** and **Objects** to work on the same document. Place a pinned revision from the asset palette, select its entity, and choose a component in the inspector. A named hinge resolves to a part on that exact asset revision. A root hinge or slider accepts an axis and travel limits. Adding a joint configures a dynamic body, defaulting to 1 kg when needed. Define a named local box before referencing it as a container volume. Vocabulary bindings store a language-neutral concept ID and interaction distance. The validator below the workspace can check a candidate vocabulary fixture independently of world edits.

**Save draft** downloads a versioned JSON file. **Load draft** validates its checksum, structure, dependencies, part definitions, components and concept references before replacing the document. Successful loads start a fresh undo history. The saved file can be reopened after refreshing or in a new tab. [EDT-011 round-trip fixture and verification](../evidence/editor-drafts/README.md)
