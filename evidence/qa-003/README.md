# QA-003 editor regression

QA accepted QA-003 on 2026-12-03. The automated replay and the independently operated Chrome session each built a new draft from an empty editor and took it through Play and back. The fixture is a 4 × 4 m floor, a north wall, a table and a mug. Both runs used the working tree based on `56a9ef9`, Node 24.22.3, Chrome 158.0.8127.107 and a 1440 × 960 viewport.

## Brief and prerequisites

QA owns the regression and its browser evidence. The scope is structural construction, grid and surface snapping (AC-E04), structural and transform history (AC-E06), canonical reload (AC-E07), and isolated preview return and disposal. The EDT-012 prerequisite covers AC-E08 physical prop movement and reset. This regression exercises player movement in a newly authored preview. [EDT-005 snapping](../editor-transforms/README.md) · [EDT-012 physical interaction and disposal](../editor-play/desktop-session.json)

## Replay

Start these two services in separate PowerShell terminals from the repository root.

```powershell
Set-Location apps/game
node node_modules/nuxt/bin/nuxt.mjs dev --host 127.0.0.1 --port 4360 --no-fork
```

```powershell
Set-Location apps/editor
$env:NUXT_PUBLIC_GAME_URL='http://127.0.0.1:4360'
node node_modules/nuxt/bin/nuxt.mjs dev --host 127.0.0.1 --port 4361 --no-fork
```

From the root, run `pnpm test:editor-regression`. The test uses development diagnostics to read the live player's position and rendered instance IDs. It saves the actual editor download and reads the public Play diagnostics on exit. Set `EDITOR_URL` to use another editor address or `QA_EVIDENCE_DIR` to retain a fresh output directory. The final run and `pnpm lint` both exited 0. The existing `node tests/browser/editor-transforms.mjs` suite also exited 0 with `GAME_URL=http://127.0.0.1:4361` and `TRANSFORM_EVIDENCE_DIR` pointing to a fresh temporary directory. [Regression source](../../tests/browser/editor-regression.mjs)

## Interactive repeat

The QA agent opened a separate headed Chrome session via `node -i` and Playwright, issued browser actions interactively, inspected the live page between stages and selected the tabletop from its screenshot. The interactive run used a fresh empty draft and its own download.

1. Open `http://127.0.0.1:4361/?draft=empty`. Draw the floor from (−2, −2) to (2, 2). Select Wall and drag near the north corners. Observe one wall between corners 0 and 1. Undo removes the wall while retaining the floor. Redo restores the wall. [Built room](interactive/built.png)
2. Open Objects. Place Table at the origin and Mug at Y = 1. Choose Coarse grid, enter 0.69 for Move X and apply. The inspector reads (0.75, 1, 0). Select Snap to surface and click the tabletop. The contact identifies the placed table's MESH_top with an upward normal and Y = 0.720000 m. Undo returns the mug to its grid position. Redo restores the surface position. [Before surface pick](interactive/pick-table.png) · [Mug on table](interactive/snapped.png)
3. Save draft, refresh to an empty document, and load the downloaded file. In Objects select the same mug and save again. The complete exported document matches, including structural revision, transforms, stable IDs and asset pins. [Downloaded draft](interactive/room.draft.json) · [Restored editor](interactive/reloaded.png)
4. Click Play and strafe right. The canvas owns pointer lock, both authored instance IDs are present and the player moves 0.667 m on X. Press Escape, inspect Play diagnostics and save again. The complete export matches the original. [Live preview](interactive/play.png) · [Returned editor](interactive/exit.png)

## Observed outcomes

| Observation | Automated replay | Interactive repeat |
|---|---|---|
| Wall and transform history | Floor retained on wall undo. Redo restored the wall and the surface pose in their respective checks. | Same outcomes on independently authored entities. |
| Mug Y after surface snap | 0.720000 m | 0.720000 m |
| Canonical SHA-256 at save, reload, Play entry, exit and final export | `e2a94866f181d391e1dc8bd1963c80949b4d8e8656adb20437e45d666484aa89` | `71d52238cdff9aedce897cfc13818a485b35bf7078239d10c8252149fb45e95a` |
| Returned editor state | Selection, camera, history, asset references and workspace matched. | Same fields matched. |
| Live preview | 1 engine, 1 scene, 19 meshes, 2 textures, 3 bodies, 1 input set, 2 containers, 2 handles and 1 preview message listener | Same counts |
| Exit | All nine counters zero. Editor listener and iframe released. | Same counts and release acknowledgements. DOM iframe count also measured zero. |

Independent drafts generate distinct IDs. Compare hashes within each run. The automated receipt contains the grid and surface positions, runtime movement, full exit receipt, hash comparisons and page errors. [Automated receipt](automated/run.json) · [Interactive observations](interactive/run.json) · [Automated Play screenshot](automated/play.png) · [Automated exit screenshot](automated/exit.png)

Two early test runs exited 1 during harness development. One waited for the viewport before the first object existed. The other compared the reloaded structural revision with the earlier wall-build revision. The final test waits after placement and compares the reloaded document with the actual export. [Earlier reload comparison screenshot](harness-reload-comparison.png)
