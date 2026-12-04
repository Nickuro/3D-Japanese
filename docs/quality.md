# Testing and performance

Use the HP ProBook 450 G10 with integrated graphics as the proposed kitchen benchmark (i7-1355U class from v0.2). Record actual CPU, GPU/driver, RAM, browser build, viewport, render scale, quality preset, power mode, scene/pack revision and warm/cold cache. Milestone 1 measurements for the development fixture are available in the [sandbox verification report](../evidence/milestone-1.md).

| Kitchen metric | Minimum pass | Preferred |
|---|---|---|
| Median FPS at 1920 × 1080 | ≥30 | ≥60 |
| 95th percentile frame time | ≤50 ms | ≤25 ms |
| Draw calls | ≤150 | <100 |
| Visible triangles | ≤150,000 | <80,000 |
| Awake rigid bodies, typical | <30 | <15 |
| Initial transferred payload | ≤20 MB | <10 MB |
| Kitchen asset payload | ≤15 MB | <8 MB |
| Continuous play | ≥30 min | ≥60 min |
| Repeated world reloads | ≥10 | ≥20 |

Capture two reproducible traces. Exploration walks the room, opens storage, inspects three objects and plays audio. Stress places several props in contact, drags articulated parts and throws recoverable objects. Report both separately, including peak bodies and collisions; the typical-body target applies to exploration. Measure actual transferred bytes cold, separating boot and kitchen assets, and report overlap. On reload compare live listeners, bodies, textures and meshes after settling. Investigate monotonic growth across cycles. Agree sampling windows, preset and heap tolerance before recording a pass.

For apartment planning, v0.3 suggested ≤50 MB total payload, <250 draw calls, ≤400,000 visible triangles, <50 typical awake bodies and <512 MB GPU memory. Rebaseline against representative content. Kitchen acceptance uses the table above.

## Verification matrix

| Layer | Exercise | Evidence |
|---|---|---|
| Unit / contracts | Invalid references, schema migrations, sense resolution, unique answers, deterministic scheduler replay | Passing positive/negative fixtures and expected diagnostics |
| Physics integration | 1 m drop, obstruction, hinge stops, slider axis, container storage and recovery | Fixed-step replay plus manual browser observation |
| Editor | Construct, modify opening, compound undo/redo, reload and enter/exit play | Canonical before/after documents and collision overlays |
| Learning | Repeat mug discovery, switch fixture language, refresh, wrong hunt selection, grade one skill | Stored IDs, events and card state |
| Browser / visual | Chrome, Edge, Firefox, focus loss, pointer lock, remaps, audio gesture, readable kana, low-motion settings | Browser versions, screenshots, failure steps |
| Platform | Offline cached play, interrupted save, duplicate sync and owner isolation | Transaction and authorization test outcomes with synthetic accounts |
| Release | Source/licence review, linguistic sign-off, pack completeness, rollback | Versioned manifest, review records, previous-release rehearsal |

Vitest covers pure and integration contracts. Playwright exercises normal app entry points; any deterministic scene hook belongs only in development/test builds. Real hardware and human linguistic and interaction checks complement automation. Link results to [acceptance criteria](acceptance.md).

