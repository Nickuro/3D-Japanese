# Known issues and coverage limits

- The regression suite ran in Chrome on Windows, with a separate direct Edge playthrough. Firefox and hosted GitHub Actions are unverified.
- Some embedded or background browser contexts decline pointer lock. The workshop switches to right-button drag look and displays the control in the footer.
- Fixtures use simplified shapes. The mug handle is visual geometry and the bowl uses a solid cylindrical collider. The drawer and cabinet storage have physical floors and sides.
- The performance report covers short sandbox traces. The later kitchen benchmark, long-duration soak and GPU heap profiling remain pending.
- Nuxt reports a CSS source-map deprecation, and the game build warns about chunk size. The tested production entry loaded successfully.
- In the VS Code integrated browser, pointer-lock requests from the embedded cross-origin game frame fail with `WrongDocumentError: The root document of this element is not valid for pointer lock.` A follow-up right-drag through the shared browser did not change game yaw/pitch; keyboard movement worked, but direct prop move/reset did not. The Computer Use tool could not be enabled while this chat runs unattended. Standalone Chrome passed these checks on 2026-12-03. The embedded VS Code limitation remains recorded separately. [Direct browser receipt](evidence/editor-play/desktop-session.json)
- The 2026-12-02 continuation could not repeat browser verification: local app access was denied because the target server identity was unverified. Node 24.22.1 acquisition was denied before execution; the available Node 26.14.0 check is not a substitute for the repository-pinned runtime. See [EDT-012 continuation evidence](evidence/editor-play/continuation.json).

## GLB articulation

Milestone 1 creates one Havok body per world entity. Its joint adapter requires the component node `root` and anchors constraints to the floor body. The cabinet GLB declares PART_door, PIVOT_door and COL_door. Its panel and pull follow the existing hinged entity; the game still uses the authored entity box collider and hinge pivot. Independent nested GLB bodies, automatic collider import and general pivot-to-joint binding are outside this fixture's capability. World schema version 1 remains in use.
