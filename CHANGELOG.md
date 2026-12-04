# Changelog

## 2026-12-01

Imported the v0.4 documentation handoff into the empty implementation workspace. Began FND-001 and added separate Nuxt application entry points and a browser compatibility probe.

Completed 19 Milestone 1 tickets. Added strict schemas, lifecycle and package checks, a Babylon WebGL 2 workshop, asynchronous Havok physics, capsule movement, collision-aware grabbing, limited joints, recovery and resetting. Captured browser regressions, a production build, two frame traces and ten-cycle resource counts.

Milestone 2 adds versioned GLB manifests, shared resource handles, six shared toon material profiles and a depth-tested target outline. The workshop retains the Milestone 1 whole-entity joints and uses two development GLB revisions.

EDT-012 adds development-only deterministic preview failure fixtures, preservation and resource receipts, in-frame pointer-lock retry, and readiness-synchronized browser recovery tests. Node 24 full checks and the focused six-scenario Play suite pass. Direct VS Code browser pointer lock reports `WrongDocumentError`; direct prop move/reset remains blocked, so EDT-012 is not marked verified and QA-003 has not started. Evidence is in [evidence/editor-play](evidence/editor-play/README.md).

## 2026-12-02

Repeated the direct Play/Escape workflow after the user requested Computer Use. The fresh receipt again confirms unchanged editor state and zero preview resources after disposal. The shared browser still cannot verify pointer lock or gameplay prop move/reset, and the Computer Use tool reports it is unavailable in an unattended chat; EDT-012 remains blocked and QA-003 remains gated.

Continued EDT-012 verification. `pnpm check` passed with Node 26.14.0 / pnpm 11.25.0, while the repository remains pinned to Node 24.22.x. The attempt to obtain Node 24 and the local app access probe were denied before execution. The focused browser suite and direct browser workflow were not rerun; EDT-012 remains unverified and QA-003 was not started. See [continuation evidence](evidence/editor-play/continuation.json).

## 2026-12-03

Completed CNT-001. The editor and Japanese registry resolve all 20 kitchen concepts; the editor UI bound the existing stable-ID kitchen draft, which saved and reopened with matching canonical data. Browser play inspected all 20 entries, recorded 20 discoveries, and exited with an unchanged draft and zero preview resources. `pnpm check`, the editor vocabulary and regression browsers, and both production learning-suite passes succeeded under Node 26.14.0 / pnpm 11.25.0 / Chrome 158.0.8127.107. Node support remains pinned to 24.22.x. [Results](evidence/cnt-001/README.md)
