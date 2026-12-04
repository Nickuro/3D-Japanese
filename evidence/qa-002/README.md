# QA-002 task brief

QA owns the P0 learning regression gate. LRN-006 has [wrong and equivalent target results](../hunt/browser.json), and AUD-003 has [native, fallback and retry evidence](../audio-playback/browser.json). The learning and audio specs and acceptance checks AC-L02, AC-L03, AC-L07 and AC-L08 define the fixture-level criteria.

Run the existing production discovery, pronunciation and hunt replays together. Challenge Japanese resolution with a nonpreferred sense listed first. Assert what the player sees and what the repository retains after refresh. Capture actual media events and hunt feedback. Repeat the suite with fresh guest contexts and separate evidence for each pass.

## Verified handoff · 2026-12-03

QA verified both passes in production Chrome 158.0.8127.107 on Windows x64 with Node 24.22.3 and pnpm 11.25.0. Each scenario started its own production server and a fresh guest browser context at 1440 × 900. The two passes used the same build from the working tree based on 56a9ef9. The runner hashed all 483 build files before and after the replays. [Build fingerprint, exact scenario commands, timestamps and exit codes](suite.json)

| Regression | Observed outcome in both passes | Pass 1 | Pass 2 |
|---|---|---|---|
| Japanese resolution and duplicate inspection · AC-L02 / AC-L03 | With a nonpreferred synonym first in the Japanese pack response, the game selected ja.mug.1 and showed マグカップ, まぐかっぷ and “drinking cup with a handle”. Inspecting mug-spare after mug kept one journal row and one IndexedDB discovery. | [Discovery receipt](pass-1/discoveries/browser.json) | [Discovery receipt](pass-2/discoveries/browser.json) |
| Discovery after refresh · AC-L08 | A full reload restored the same row, sense and first-discovery timestamp before any new inspection. Resetting the room retained the same committed record. | [Journal screenshot](pass-1/discoveries/after-reset.png) | [Journal screenshot](pass-2/discoveries/after-reset.png) |
| Audio selection and fallback · AUD-003 | The plate's verified native recording played to the end (0.441208 s). Verified TTS played to the end (0.416021 s) when native returned HTTP 503 and when native review was rejected. No request for rejected native audio occurred. Repeat, mid-clip cancellation and retry passed. | [Media and HTTP events](pass-1/audio-playback/browser.json) | [Media and HTTP events](pass-2/audio-playback/browser.json) |
| Hunt grading · AC-L07 | The original mug completed a round in one selection. Selecting the fixed table in another round produced retry feedback. Selecting the previously uninspected spare mug then completed that same round on selection two. Empty and out-of-reach pools gave exploration guidance. | [Hunt receipt](pass-1/hunt/browser.json) | [Hunt receipt](pass-2/hunt/browser.json) |

### Reproduce

From the repository root, with the workspace dependencies and Chrome installed, run:

~~~powershell
pnpm --filter @room/game build
pnpm test:learning
~~~

The [suite](../../tests/browser/learning.mjs) runs three scenarios twice, writes each pass separately, and exits nonzero on a scenario failure, stale receipt or changed build. All six scenario processes exited 0 with no uncaught page errors. The production build, `pnpm lint` and `pnpm test` also exited 0; the latter passed 29 unit tests and the asset CLI checks.

The scenarios use workshop@4, tea-study@2, ja-fixture@2 and ja-kitchen-audio-fixture@1. Only the first mug lookup receives the additional test synonym. The audio replay first checks the live draft-only catalog, then serves isolated review selections of the actual plate WAVs. Verification covers these desktop game fixtures. Linguistic release approval and all-20-concept audio coverage remain separate.
