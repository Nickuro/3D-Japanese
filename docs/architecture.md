# Runtime and application architecture

Game and editor instantiate the same world loader, physics and material systems. The game composes those systems with vocabulary, learning, audio and persistence. Editor core owns the authoring document. Admin manages reviewed words, audio and asset approvals. A designer can add a room by publishing data without changing gameplay modules.

| Producer → consumer | Boundary |
|---|---|
| World loader → runtime | Validate manifest and dependency closure, instantiate entities, then activate systems. Preserve stable entity IDs across render batching. |
| Input → interaction → physics | Sample mapped actions, resolve camera hit to entity/component, apply force or constraint before fixed simulation. |
| Interaction → app → vocabulary | Deliberate inspect yields entity and concept. Application resolves sense and emits discovery. Runtime never imports Japanese data. |
| Learning → persistence | Record explicit review/discovery events. Writes run outside frame updates. |
| Editor core → runtime | Preview an immutable snapshot. Discard simulation mutations on exit. |

Keep schemas free of Babylon, Nuxt and Supabase. Physics cannot import Vue or vocabulary. Learning cannot import Vue, the renderer or physics. Rendering consumes assets and excludes learning/backend clients. Editor core cannot depend on the game app. Leave per-frame transforms outside Vue reactivity.

## Lifecycle

Initialise browser canvas and await physics readiness once. Load and validate world dependencies, construct scene resources, then start. Pause on focus loss, stop time accumulation, release pointer capture and resume on gesture. Reject overlapping loads or cancel stale generations. On failure, release partially created resources and offer retry. Reset replays authored transforms without touching learning progress. Unload removes scene listeners, meshes, constraints, bodies and borrowed asset references. Dispose ends the engine lifetime.

Each frame samples input, prepares movement, processes interaction, applies forces, runs fixed physics steps, synchronises transforms, updates camera and highlighting, renders, then emits UI events as needed. Clamp catch-up after a suspended tab. Check that ten load/unload cycles return live resource counts to baseline. See [core contracts](contracts.md).
