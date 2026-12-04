# Browser language-learning game

A learner opens a cupboard, takes out a rice bowl, turns it in their hand and deliberately inspects it. The game shows 茶碗, offers pronunciation and records the discovery. Later, a vocabulary hunt asks the learner to find that object in the same room.

This workspace implements the v0.4 design in milestone order. Milestone 1 builds the physics sandbox. Its first playable learning experience is a manually built Japanese kitchen. See [milestone progress](PROGRESS.md) for verified implementation tickets.

Try the [hosted game](https://nickuro.github.io/3D-Japanese/). GitHub Pages deployment details are in [GITHUB_PAGES_SETUP.md](GITHUB_PAGES_SETUP.md).

| If you are… | Start here |
|---|---|
| Reviewing product intent or scope | [Game design](docs/design.md) · [Release scope](docs/scope.md) |
| Starting an engineering or content task | [Complete documentation index](docs/INDEX.md) · [Ordered backlog](docs/backlog.md) |
| Working as a coding agent | [Agent instructions](AGENTS.md) |
| Checking exactly what came from the conversation | [Source reconciliation](docs/sources.md) · [Decision records](docs/decisions.md) |
| Verifying a future first playable | [Kitchen inventory](docs/kitchen.md) · [41 acceptance gates](docs/acceptance.md) |

**Decision language.** Confirmed means the user selected or explicitly restated a direction. Specification baseline means v0.4 carries it into the design. Proposed means a tunable value, planning assumption or engineering choice. Open means evidence or an owner decision is still needed. A specification is never evidence of implementation.

## Play the physics sandbox

Use Node 24.22.3 and pnpm 11.25.0. From this directory run:

```powershell
pnpm install --frozen-lockfile
pnpm dev:game
```

Open [the game](http://localhost:3000). Select **Enter workshop**. Left-click the mug under the crosshair, look up to lift it and hold R while moving the mouse to rotate. Scroll to adjust reach, left-click to drop or middle-click to throw. Use WASD to move, Ctrl to crouch, Shift to sprint and Space to jump. Aim at a cabinet door or drawer, grab it and move or scroll to drag. Esc opens the reset menu. When the browser declines pointer lock, hold the right mouse button and drag to look. The original compatibility probe is at [/spike](http://localhost:3000/spike). Use `pnpm dev:editor` or `pnpm dev:admin` in separate terminals for the shells on ports 3001 and 3002. [Browser evidence](evidence/spike.md) · [Fresh install](evidence/foundation-shells.md)

## Verify the build

Run `pnpm check` for lint, dependency boundaries, Vitest, strict type checks and all three application builds. With the game development server running on port 3000 and desktop Chrome installed, run `pnpm test:e2e` in another terminal. The browser runners write their observations to `evidence/`.

For the production game, run `node apps/game/.output/server/index.mjs` after building, using a free port via the PORT environment variable. The repeatable performance script defaults to port 3108 and accepts SANDBOX_PRODUCTION_URL. [Milestone verification report](evidence/milestone-1.md)

## Milestone 2 rendering

Open the [material study](http://127.0.0.1:3000/materials) to compare the six profiles under kitchen daylight. The [asset records](http://127.0.0.1:3000/assets) resolve the two fixture GLBs. In the workshop, aim at the mug and then the worktop to switch outlines. Open **Controls → Render quality** before entering to compare High and Low. With the game running, use `pnpm test:rendering` to reproduce the four rendering checks. [Milestone 2 verification](evidence/milestone-2/README.md)
