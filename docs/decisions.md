# Architecture decision records

Each entry states its authority, rationale and consequence. A change to a confirmed product decision needs an explicit user decision. Update affected contracts, backlog dependencies and acceptance checks together.

| ADR | Status and decision | Reason and consequence | Revisit when |
|---|---|---|---|
| 001 | Confirmed · Desktop browser, first-person unrestricted movement, physical manipulation and explicit inspection | Spatial exploration is the learning context. Picking up a mug remains independent of discovering its word. | Product owner changes the interaction model. |
| 002 | Confirmed · Anime cel shading | Recognisable silhouettes and shared materials give assets from different sources a coherent appearance. Budget geometry and test legibility in the kitchen. | Change individual effects after hardware and art review. |
| 003 | Confirmed · Multilingual from the outset, Japanese first | A language-neutral concept links objects to language-specific senses. The same room can load another pack. English UI and glosses are an initial default. | A second fixture pack exposes a missing relation. |
| 004 | Confirmed · Full custom browser editor with manual construction | Designers must make floors, walls, openings and placement decisions. A temporary shared-runtime preview tests the authored world. | A production kitchen cannot be built from empty or fails to round-trip. |
| 005 | Confirmed · Hybrid AI Builder, Blender and licensed reuse | Cost and fidelity vary by object. All paths converge on the same reviewed GLB/manifest and rights record. | Import tests fail scale, style or articulation. |
| 006 | Confirmed · Hybrid TTS and native pronunciation | TTS supplies coverage and verified native audio can replace it per lexeme. Both require review before publication. | Rights, linguistic review or browser playback fails. |
| 007 | v0.4 baseline · Local-first, optional cloud sync, FSRS for later learning | Kitchen works as a guest. An append-only review history supports later sync and scheduler replay. Accounts and FSRS belong to the apartment milestone. | Migration or multi-device tests expose inconsistent cards. |
| 008 | Proposed engineering baseline · Nuxt/TypeScript, Babylon WebGL 2 and Havok, fixed-step simulation | Browser UI and simulation have different lifecycles. Keep the renderer and physics behind ports and outside high-frequency Vue updates. | FND compatibility spike or measured interaction performance fails. |
| 009 | v0.4 baseline · Kitchen before apartment | A 20-concept vertical slice exercises the whole production path. Scale only after physical, educational and toolchain gates pass. | The owner changes milestone scope. |
| 010 | Proposed engineering choice · Compile parametric draft to versioned runtime dependencies | Editable wall segments and undo history serve designers. A pinned release manifest lets the runtime load the same collision and geometry deterministically. | Structural draft round-trip or compatibility tests fail. |

Record future ADRs with status, source/owner, date, problem, alternatives considered, decision, consequences, evidence and superseded record. [Reconciliation history](sources.md)

## ADR-011 · Foundation dependency pins

Accepted by the runtime owner on 2026-12-01 for the sandbox. ADR-008 proposed Nuxt, Babylon WebGL 2 and Havok. A Chrome trial on Intel Iris Xe loaded Havok asynchronously and settled a 0.5 m box on the floor. Use Node 24.22.3, pnpm 11.25.0, Nuxt 4.7.0, Babylon 9.38.0 and Havok 1.3.14 with the workspace lockfile. WebGPU remains a future option. Repeat the probe when changing the stack. [Browser evidence](../evidence/spike.md)

## ADR-012 · Pointer-lock fallback

Accepted by the interaction owner on 2026-12-01. A desktop Edge tab rejected pointer lock during direct verification. A gesture still requests pointer lock first. If the request fails, the player can look by dragging with the right mouse button and use the same simulation, bindings and focus-loss pause. The sandbox has no vocabulary inspection action. Revisit fallback button mapping when explicit inspection ships. [Direct verification](../evidence/milestone-1.md)

## ADR-013 · Scene-owned GLB resources and fixture articulation

The rendering owner adopted one Babylon AssetContainer per pinned asset revision per scene for Milestone 2. Each entity owns its cloned transform hierarchy and picking metadata. Meshes share geometry and profile materials. The final handle releases the container. The loader validates the GLB digest and material slots, skips imported PBR material creation, and binds the shared profile shaders. This avoids allocating unused environment textures during reload.

Workshop content revision 2 keeps world schema version 1. The existing whole-entity hinge drives the cabinet-door visual. Named GLB pivots and colliders are checked against source geometry. General nested-body articulation requires a separate contract decision. [Evidence](../evidence/milestone-2/README.md)

## ADR-014 · Asset-bound rigid geometry and hinge frames

For AST-005 the world/schema and physics owners accept an additive binding to authored shapes and hinge frames. Asset tooling supplies the digest-checked GLB and named part manifest. Rendering resolves each instance's geometry into body-local metres. Physics consumes that data directly to create Havok shapes and joint frames. This extends the whole-entity articulation used in ADR-013. Fixed cabinets and their moving leaves are separate pinned entities. An explicit world component opts in so historical workshop revisions retain their primitive colliders and authored root joints. [Contract and migration](contracts.md#authored-rigid-geometry-and-hinges)
