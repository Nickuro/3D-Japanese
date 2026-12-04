# Ordered implementation backlog

[PROGRESS.md](../PROGRESS.md) records implementation status for the 66 source tickets. Read top to bottom for a valid build order. Independent tickets may overlap once their listed prerequisites have evidence. P0 blocks the kitchen, P1 the apartment MVP. P2 covers future enhancements outside this list. IDs and priorities follow v0.4. The dependency graph and observable definitions of done are proposed for this repository.

Milestone 1 is verified locally. FND-001–005, RND-001–002, PHY-001–011 and QA-001 have [ticket-level evidence](../PROGRESS.md). AST-001 and RND-003 through RND-005 have [Milestone 2 evidence](../evidence/milestone-2/README.md). AST-002 through AST-004 have [asset production evidence](../evidence/asset-production/README.md). AST-005 has [twenty verified inventory rows](../evidence/ast-005/README.md). EDT-001 through EDT-003 have [runtime and editor evidence](../evidence/editor-foundation/README.md). EDT-004 through EDT-006 have [transform, snapping and history evidence](../evidence/editor-transforms/README.md). EDT-007 through EDT-009 have [structural authoring and game collision evidence](../evidence/editor-structures/README.md). LRN-001, EDT-010 and EDT-011 have [editor and draft evidence](../evidence/editor-drafts/README.md). The other 27 tickets are pending.
 
Every row also requires the [agent verification record](../agents/verification.md). A row can deliver an enabling feature before related end-to-end gates pass. QA-005 is the kitchen integration checkpoint. QA-006 is the apartment release checkpoint.

| Ticket | Priority | Deliverable | Depends on | Definition of done |
|---|---|---|---|---|
| FND-001 | P0 | Initialise monorepo and applications | None | Fresh frozen install starts the three app shells. |
| FND-002 | P0 | Configure TypeScript and package boundaries | FND-001 | Shared types build and an invalid cross-layer import fails CI. |
| FND-003 | P0 | Configure linting, tests and CI | FND-002 | Clean checkout passes checks. A seeded failing test blocks integration. |
| FND-004 | P0 | Implement shared Zod schemas | FND-003 | Valid world parses. Duplicate IDs, invalid transforms and unsupported versions yield field diagnostics. |
| FND-005 | P0 | Implement runtime lifecycle | FND-004 | Double initialize, failed load and repeated disposal leave consistent state. |
| RND-001 | P0 | Initialise Babylon WebGL 2 renderer | FND-005 | Canvas starts client-side. Unsupported hardware shows an actionable message. |
| RND-002 | P0 | Implement scene and camera lifecycle | RND-001 | Camera/input attaches once per load and detaches on unload. |
| PHY-001 | P0 | Initialise Havok Physics V2 | RND-002 | Await WASM before stepping. A failed load can be retried. |
| PHY-002 | P0 | Implement capsule player controller | PHY-001 | Walk, sprint, crouch and jump in a fixture room. A closed wall blocks passage. |
| PHY-003 | P0 | Implement mouse and pointer lock controls | PHY-002 | Look, pause, journal and resume preserve focus and remapped inputs. |
| PHY-004 | P0 | Implement collision filtering | PHY-001 | Automated pair tests cover holder exclusion, props, walls and sensors. |
| PHY-005 | P0 | Implement rigid body components | PHY-004 | Drop a dynamic mug from 1 m. It lands on a static floor and settles. |
| PHY-006 | P0 | Implement spring-based grabbing | PHY-003, PHY-005 | Ray-picked mug follows a bounded target and stays on the near side of a wall. |
| PHY-007 | P0 | Implement object rotation and dropping | PHY-006 | Rotate independently, release with momentum and clear grab state. |
| PHY-008 | P0 | Implement throwing | PHY-007 | Eligible lightweight prop receives bounded impulse. Restricted prop cannot be thrown. |
| PHY-009 | P0 | Implement hinge constraints | PHY-006 | The same configuration mechanism limits fridge and cupboard door travel. |
| PHY-010 | P0 | Implement slider constraints | PHY-006 | Drawer remains on axis at both stops during repeated drags. |
| PHY-011 | P0 | Implement lost-object recovery | PHY-008, PHY-009, PHY-010 | Out-of-bounds prop returns safely. Reset restores authored poses and joint limits. |
| QA-001 | P0 | Implement physics regression tests | PHY-011 | Replay drop, wall, hinge, drawer, storage and recovery fixtures. Attach manual browser evidence. |
| AST-001 | P0 | Define asset manifests and naming | FND-004 | Example prop and articulated asset resolve mesh, collider, material, pivot and rights records. |
| RND-003 | P0 | Implement GLB asset loading and caching | RND-002, AST-001 | Two instances share resources, retain independent transforms and release unused handles. |
| RND-004 | P0 | Create anime material system | RND-003 | Six shared profiles render recognizably under kitchen lighting. |
| RND-005 | P0 | Implement interaction outlines | RND-004, PHY-006 | Target highlight switches cleanly between fixture and prop, including on low settings. |
| AST-002 | P0 | Implement asset validation CLI | AST-001 | Validator returns a failing exit for missing licence, invalid node or absent collider. |
| AST-003 | P0 | Implement Blender export workflow | AST-002 | Round-trip a hinged asset at metre scale with matching pivot, orientation and named parts. |
| AST-004 | P0 | Create prototype anime material library | RND-004, AST-003 | Approved swatches map exported materials to the runtime profiles. |
| AST-005 | P0 | Produce 20 prototype vocabulary assets | AST-004, QA-001 | All inventory rows map to validated, visually reviewed assets and required physical behaviors. |
| EDT-001 | P0 | Implement world manifest loading | RND-003, PHY-005 | A second valid fixture loads through the same entry point. Missing dependency reports its ID. |
| EDT-002 | P0 | Implement scene hierarchy | EDT-001 | Select parent and child by ID. A cyclic parent relation is rejected. |
| EDT-003 | P0 | Implement asset palette | EDT-002, AST-002 | Search approved versions and place a version-pinned instance. |
| EDT-004 | P0 | Implement selection and transform gizmos | EDT-003 | Numeric and gizmo transforms agree in local/world views. |
| EDT-005 | P0 | Implement grid and surface snapping | EDT-004 | Alternate coarse/fine increments and place a bowl on a shelf without penetration. |
| EDT-006 | P0 | Implement command history | EDT-004 | One drag is one undo. Redo restores it and branching discards stale redo. |
| EDT-007 | P0 | Implement floor construction | EDT-006 | Drag, resize and undo a continuous floor with matching collision and repeating UVs. |
| EDT-008 | P0 | Implement wall construction | EDT-007 | Connected walls and ceiling form a closed shell of editable dimensions. |
| EDT-009 | P0 | Implement door and window openings | EDT-008 | Edit an opening and verify its rendered and physical clearance. Invalid overlaps fail. |
| LRN-001 | P0 | Implement concept and lexeme schemas | FND-004 | Two fixture languages reference one concept, with valid senses, readings and localized glosses. |
| EDT-010 | P0 | Implement property and component inspector | EDT-006, LRN-001, PHY-010 | Configure hinge, slider, container and vocabulary in the UI. Invalid references identify a field. |
| EDT-011 | P0 | Implement scene saving and loading | EDT-009, EDT-010 | Save/reload preserves canonical structure, transforms, parts, references and vocabulary. |
| EDT-012 | P0 | Implement first-person play mode | EDT-011, PHY-011 | Play a snapshot, move a prop and exit. Compare draft hashes and resource counts. |
| QA-003 | P0 | Implement editor regression tests | EDT-012, EDT-005 | Automate build, snapping, undo, reload and isolated play. Repeat manually in browser. |
| SYS-001 | P0 | Implement local IndexedDB repository | FND-004 | Store and reload separate settings and learning records. Failed writes surface to the player. |
| LRN-002 | P0 | Load Japanese language pack | LRN-001 | Resolve Japanese for a fixture concept and reject a broken sense reference. |
| LRN-003 | P0 | Implement manual inspection | LRN-002, PHY-003, EDT-001 | Inspect a held and a fixed object. Looking and grabbing alone produce zero discoveries. |
| LRN-004 | P0 | Implement vocabulary journal | LRN-003 | Two instances show one entry with working reading and translation toggles. |
| LRN-005 | P0 | Implement discovery persistence | LRN-004, SYS-001 | Inspect equivalent instances, refresh and reset room. Exactly one discovery remains. |
| LRN-006 | P0 | Implement vocabulary hunt | LRN-005 | A discovered reachable target can complete a hunt. Wrong targets and empty pools give clear feedback. |
| AUD-001 | P0 | Implement audio generation workflow | LRN-001 | Produce a tagged TTS master and ingest a permitted native master keyed to a lexeme. |
| AUD-002 | P0 | Implement pronunciation review metadata | AUD-001 | Draft, verified and rejected examples retain provenance and review outcome. |
| AUD-003 | P0 | Implement audio loading and playback | AUD-002, LRN-003 | Select verified native or verified TTS fallback. Repeat, cancel and retry work. |
| CNT-001 | P0 | Construct kitchen using editor | AST-005, QA-003, RND-005 | Build from empty, save, reopen and play the 20-concept kitchen without source edits. |
| CNT-002 | P0 | Review Japanese vocabulary and audio | CNT-001, AUD-003 | Reviewer signs off all 20 object/sense/reading/gloss/clip combinations in scene. |
| QA-002 | P0 | Implement learning regression tests | LRN-006, AUD-003 | Automate duplicate inspection, refresh, language resolution, audio fallback and hunt grading. |
| QA-004 | P0 | Benchmark representative hardware | CNT-002, QA-001, QA-002 | Attach both workload traces, metrics and reload/soak results against kitchen thresholds. |
| QA-005 | P0 | Verify browser compatibility | QA-004 | Record Chrome, Edge and Firefox runs for input, physics, rendering, audio and save/load. Assemble 41 gate results. |
| RND-006 | P1 | Add graphics presets | RND-005, QA-004 | Presets persist and change rendering cost while preserving readable targets. |
| PHY-012 | P1 | Implement container sensors | PHY-010 | Entry and exit events follow physical membership, including reset and reload. |
| EDT-013 | P1 | Implement prefabs and multi-select | EDT-012 | Duplicate a group with fresh instance IDs. Compound edit undoes atomically. |
| SYS-002 | P1 | Implement save schema migrations | SYS-001 | Upgrade a prior-version fixture and recover the original on migration failure. |
| SYS-003 | P1 | Implement Supabase authentication | SYS-001 | Sign in/out, retain guest play and demonstrate isolation between two test accounts. |
| EDT-014 | P1 | Implement publishing workflow | EDT-012, SYS-003 | Authorized release pointer advances only after validation and approval. Rollback restores prior version. |
| LRN-007 | P1 | Implement object recall | LRN-006 | Choice and text prompts accept reviewed alternatives. Ambiguous questions are excluded. |
| LRN-008 | P1 | Integrate FSRS scheduling | LRN-007, SYS-002 | Review one skill, reload and verify its due date and independent sibling card. |
| SYS-004 | P1 | Implement cloud progress synchronisation | SYS-002, SYS-003, LRN-008 | Retry an offline batch across two devices and reconstruct identical cards without duplicate events. |
| CNT-003 | P1 | Produce full apartment content | QA-005, EDT-013, EDT-014, PHY-012 | Editor-built apartment includes 200+ reviewed concepts, usable storage and tested paths through each room. |
| QA-006 | P1 | Complete public beta release checks | CNT-003, SYS-004, RND-006 | Record security, sync, accessibility, performance, regression and release rollback results with reviewer sign-off. |
