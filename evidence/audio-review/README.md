# AUD-002 task brief

Audio production owns P0 review metadata. AUD-001 supplied two [decoded, hash-verified masters](../audio-production/verification.json) for ja.plate.1. The audio spec requires reviewer, reason, outcome and retained source and permission information. The intended entry point is the local audio production CLI.

Append a review against an exact pronunciation revision, preserving the manifest snapshot and past decisions. Use the latest decision to select release candidates and reject an explicit request for an ineligible revision. Verify draft, verified, rejected and superseding decisions using isolated copies of the production masters. Keep live linguistic sign-off with its human reviewer.

## Verified handoff · 2026-12-02

Audio production to linguistic review and release tooling. AUD-002 passed on Node 24.22.3 from the working tree based on 56a9ef9. Both AUD-001 v1 plate masters retained their original checksums when decoded again. Their live draft records identify Codex as the intake reviewer and explain the pending listening review. [TTS intake](../../content/audio/reviews/ja.plate.tts.mei_normal/1/00000001/review.json) · [Native intake](../../content/audio/reviews/ja.plate.native.tofugu-male-tokyo/1/00000001/review.json) · [Live candidate list](live-selection.json)

The [production CLI](../../tools/audio/review.mjs) records a UTC timestamp, reviewer, outcome, reason and exact master snapshot at each decision. The snapshot retains the lexeme and sense, source, speaker or voice/provider, locale, hashes and rights including attribution and permission links. Selection uses the latest decision for the requested master version and checks the reviewed metadata and file digest before emitting a release candidate.

| Isolated replay | Observed outcome |
|---|---|
| Draft TTS requested explicitly | Exit 1 and empty stdout. |
| Both masters verified | Both appeared in automatic selection. |
| The verified native master subsequently rejected | Only TTS appeared in automatic selection. Explicit native selection exited 1 with a rejection diagnostic and empty stdout. Both native decisions remained readable. |
| Reviewer or reason omitted | Each request exited 1. The preceding history remained intact. |
| Rights changed or a WAV byte altered after approval | Each selection exited 1. |

The verified and rejected decisions in the replay are labeled automated fixtures. Both live masters remain at draft. The command emits a local release-candidate manifest; publication and player playback have separate owners.

### Reproduce

From the workspace root:

~~~powershell
node tests/audio-review.mjs
node tools/audio/review.mjs history ja.plate.native.tofugu-male-tokyo 1
node tools/audio/review.mjs select
~~~

The [replay](../../tests/audio-review.mjs) copies the production manifests and WAVs into a fresh local cache directory, starts each operation in a separate process, and asserts the stored history, source and rights, candidate lists, diagnostics and exit codes. [Machine-readable records and results](replay.json)

The review replay, production master verifier, workspace lint, 29 unit tests and asset CLI checks exited 0.
