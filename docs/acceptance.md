# Kitchen Sandbox acceptance

**Status: 0 of 41 verified.** Run against a named build, kitchen version and Japanese pack. Record tester, browser, hardware, reproduction steps, expected/actual result and evidence for each ID. Use pass, fail, blocked or unrun. QA-005 assembles the evidence. A critical blocker includes a crash, loss of learning progress, inaccessible required content or a broken core interaction.

## Movement (5)

- [ ] AC-M01 — Walk the whole kitchen with WASD and reach each station.
- [ ] AC-M02 — Turn and look with the mouse after pointer lock.
- [ ] AC-M03 — Walk into a wall and closed door. Both block passage.
- [ ] AC-M04 — Crouch under a suitable surface without clipping.
- [ ] AC-M05 — Exit to menu, release pointer and resume with a gesture.

## Physical interaction (9)

- [ ] AC-P01 — Pick up every designated movable prop.
- [ ] AC-P02 — Rotate a held prop independently of the camera.
- [ ] AC-P03 — Drop and throw a lightweight prop and observe retained/bounded momentum.
- [ ] AC-P04 — Carry the mug into a wall. It remains on the near side.
- [ ] AC-P05 — Drag fridge and cupboard doors repeatedly to both hinge limits.
- [ ] AC-P06 — Pull drawer off-axis. It stays on its rail and stops at limits.
- [ ] AC-P07 — Place a mug inside a cupboard, release and close it. It stays contained.
- [ ] AC-P08 — Move a prop out of bounds and recover it at a safe location.
- [ ] AC-P09 — Reset the room. Props return and the journal retains discoveries.

## World editor (8)

- [ ] AC-E01 — Build the whole kitchen from an empty scene without source edits.
- [ ] AC-E02 — Create and resize walls and floors, including colliders.
- [ ] AC-E03 — Insert a door and window and check each aperture.
- [ ] AC-E04 — Place assets with grid and surface snapping and confirm alignment.
- [ ] AC-E05 — Assign and preview physics and vocabulary components.
- [ ] AC-E06 — Undo and redo a transform and a structural edit as logical operations.
- [ ] AC-E07 — Save and reload. Compare canonical scene data for equality.
- [ ] AC-E08 — Enter play, move a prop and return to an identical authored scene.

## Educational content (8)

- [ ] AC-L01 — Review Japanese form, reading and English gloss for every one of the 20 concepts.
- [ ] AC-L02 — Inspect a target and verify the expected lexical entry. Looking alone reveals no word.
- [ ] AC-L03 — Inspect two identical mugs and count one discovery.
- [ ] AC-L04 — Play approved pronunciation for all 20 entries.
- [ ] AC-L05 — Toggle furigana and translations independently.
- [ ] AC-L06 — Open the journal and find discovered entries.
- [ ] AC-L07 — Run a hunt, reject an incorrect selection and accept an equivalent target.
- [ ] AC-L08 — Refresh the page and verify learning progress survives.

## Rendering and performance (6)

- [ ] AC-R01 — Review furniture and props together for consistent anime profiles.
- [ ] AC-R02 — Check metre scale and orientation against known fixture dimensions.
- [ ] AC-R03 — Meet the minimum median FPS on the benchmark laptop at 1080p.
- [ ] AC-R04 — Complete a 30-minute session without a crash.
- [ ] AC-R05 — Reload the world ten times and inspect resource counts and memory trend.
- [ ] AC-R06 — Complete desktop compatibility runs in Chrome, Edge and Firefox.

## Production quality (5)

- [ ] AC-Q01 — Run automated validation over every released asset with zero blocking failures.
- [ ] AC-Q02 — Trace each asset to its recorded source and licence.
- [ ] AC-Q03 — Validate the world manifest and every pinned dependency.
- [ ] AC-Q04 — Pass the automated regression suites on the release candidate.
- [ ] AC-Q05 — Triage defects and leave zero unresolved critical bugs.

Apply the entire [quantitative benchmark](quality.md) alongside the 41 checks. Product and QA review deviations explicitly before release. Capture linguistic reviewer approval for the [kitchen inventory](kitchen.md).
