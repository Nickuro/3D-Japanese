# Repository setup for future implementation

The planned TypeScript monorepo separates player, designer and language-editor entry points. FND-001 owns initial scaffolding. Run the compatibility spike on a clean checkout before pinning exact versions.

| Planned path | Responsibility |
|---|---|
| apps/game, apps/editor, apps/admin | Nuxt 4 browser game, world authoring and content review. Editor and admin may initially share a deployment. |
| packages/runtime, physics, rendering, interaction, world | Lifecycle orchestration, simulation, drawing, action resolution and world loading |
| packages/editor-core, learning, vocabulary, audio | Reversible document editing, practice, lexical resolution and playback |
| packages/assets, schemas, persistence, localisation, ui, testing | Registry, validation, storage adapters, UI language, shared controls and fixtures |
| tools/blender-addon, asset-validator, asset-optimizer, asset-preview | Authoring, validation, optimisation and preview |
| tools/audio-generator, content-importer | Offline speech generation and language/world validation |
| content/assets, worlds, languages, materials, audio (under content/) | Versioned production inputs and manifests |
| supabase/, tests/, .github/workflows/ | Later database policies/migrations, integration/browser/visual/performance suites and CI |

1. Start with the v0.4 candidates, Node 24 and pnpm. Record exact supported tool versions following a Nuxt + Babylon WebGL 2 + asynchronous Havok WASM browser smoke test. Commit one workspace lockfile.
2. Register apps, packages and JavaScript tools as workspace members. Configure a shared strict TypeScript base, explicit package exports and dependency-boundary checks. Use client-only canvas startup. SSR may serve the surrounding interface.
3. Define root commands for dev:game, dev:editor, dev:admin, lint, typecheck, test, build, test:e2e, validate:assets and validate:worlds as their entry points become available. A fresh frozen install should reproduce CI.
4. Use Vitest for pure modules, Playwright for the browser, Zod for external input, Dexie for IndexedDB, Pinia for UI state and a ts-fsrs adapter for later scheduling. Proposed cloud services are Supabase/PostgreSQL and object storage. CI/hosting candidates are GitHub Actions and Vercel.
5. Gate integration on a clean install, lint, types, unit tests, package build and browser smoke. Serve GLB, compressed textures, audio and WASM with their correct content types. Keep server credentials out of public runtime configuration.

Record resolved versions and any substitutions in the [decision log](decisions.md). See [package boundaries](architecture.md).
