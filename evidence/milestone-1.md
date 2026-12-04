# Milestone 1 verification

Verified locally on Windows on 2026-12-01, using workshop@1, schema version 1, Node 24.22.3 and pnpm 11.25.0. The [ticket ledger](../PROGRESS.md) links the 19 authorised tickets to their evidence. The room, props, hinges and compound drawer are development fixtures.

## Run and reproduce

1. From the repository root, run `pnpm install --frozen-lockfile` and `pnpm dev:game`. Open [the workshop](http://127.0.0.1:3000).
2. Select **Enter workshop**. The crosshair starts on the mug. Grab it with left click, lift it, scroll, rotate with R and mouse, then drop or throw. Approach a cabinet handle or crouch at the drawer, grab and back away. Esc opens **Reset room**.
3. In a second terminal run `pnpm check` and `pnpm test:e2e`. Browser tests use installed Chrome. The fixed-step setup hooks exist only in development. The production smoke also asserted that the browser had no workshopQA hook.
4. After the game build, set NITRO_PORT to 3108 and run `node apps/game/.output/server/index.mjs`. Run `node tests/browser/performance.mjs` from another terminal to repeat the traces.

## Build and regression evidence

The frozen install succeeded. The integrated check passed lint and dependency boundaries, 26 Vitest assertions, strict type checks and all three production builds. [Build log](integrated-check.log) · [Frozen-install and three-shell evidence](foundation-shells.md)

| Check | Observed outcome |
|---|---|
| Startup | Chrome rendered on Intel Iris Xe with WebGL 2. When the WASM request failed, the Retry button successfully initialized a new session. [Compatibility spike](spike.md) · [Retry and input](controls.json) |
| Drop, movement, disposal | The 1 m drop settled at a mug center height of 0.140 m. The wall stopped the capsule. Loaded counts were one scene, 51 meshes, 41 bodies and one input registration group. Ten unloads returned those counts and cached textures to zero. [Samples](foundation-browser.json) |
| Grab, drop and throw | The camera ray selected the mug, the spring held it against a wall, its rotation changed and an eligible throw imparted momentum. The restricted tin remained held. [State](grab.json) · [Frame](grab.png) |
| Hinges, slider and storage | The cupboard and fridge opened to approximately 105° and returned to closed. The drawer repeatedly travelled 0.640 m. The shelf retained the mug while the door opened and closed. [Fixture replay](articulation.json) |
| Playable articulation | From a repeatable camera pose, the ordinary E binding picked the door or drawer. Player movement and the wheel drove the constraints. [Drag measurements](playable-drags.json) · [Cabinet](cabinet-door.png) · [Drawer](drawer.png) |
| Recovery and reset | An out-of-bounds held mug lost its grab and returned to its authored position with zero velocity. Room reset restored the drawer and door poses. [Recovery state](articulation.json) |

## Direct Edge inspection

The coordinator operated the Edge 158.0.4370.45 tab through its visible controls, separately from the regression scripts. Enter originally returned a pointer-lock error. After the fix, Enter removed the menu and displayed the right-drag look hint. The mug was visible at the crosshair with its target label. Tab opened the journal; Reset room followed by Resume returned to the workshop. The throw impulse and articulation measurements above come from the automated browser runs. Human play-feel review remains unassessed.

## Production performance

A new Chrome 158.0.8127.38 context loaded the production bundle on loopback. The test used a 1920 × 1080 viewport, a 1920 × 972 canvas at scale 1, antialiasing and the default fixture materials. The host had an Intel Core i7-1355U, 31.64 GiB usable RAM, Intel Iris Xe driver 32.0.101.7092, D3D11 and the Balanced power plan. Browser resource timing recorded 9,733,239 cold transferred bytes through the ready screen. Geometry was generated locally.

| Warm trace | Duration | Frame intervals | Median FPS | p95 frame interval |
|---|---:|---:|---:|---:|
| Alternating lateral movement | 6.015 s | 361 | 59.9 | 16.9 ms |
| Carry, contact, distance adjustment and throw | 6.015 s | 361 | 59.9 | 16.9 ms |

These measurements describe animation-frame cadence on this host. [Raw measurements](performance.json) · [Production screenshot](workshop.png) · [Coverage limits](../KNOWN_ISSUES.md)
