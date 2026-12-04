# AUD-001 task brief

Audio production owns the P0 generation and ingest workflow. LRN-001 supplies the [validated Japanese vocabulary contract](../editor-drafts/languages.json). Use the kitchen plate fixture with a file-specific native-speaker and permission record, produce a tagged Japanese TTS master, ingest a licensed human recording of the same word, and check the PCM, tags, identifiers, duration and attribution from the production tooling. Human pronunciation review and player playback are later tickets.


## Verified handoff · 2026-12-02

Audio production to the pronunciation reviewer. AUD-001 passed through the production CLI on Windows x64, Node 24.22.3 and Chrome 158.0.8127.107. The working tree is based on 56a9ef9. The fixture uses the kitchen inventory concept plate, lexeme ja.plate, preferred sense ja.plate.1 and locale ja-JP. Its isolated vocabulary pack ja-kitchen-audio-fixture@1 validates with the existing LRN-001 schema. The documented native speaker and reuse license determined the choice of word.

| Source | Production result |
|---|---|
| Open JTalk 1.11, mei_normal | Synthesized 皿 using the Shift-JIS 1.11 dictionary and the pinned CC BY 3.0 Mei voice. The engine trace gave サラ. The finished master has 19,969 frames (416.021 ms). |
| Tofugu / WaniKani, male native Japanese speaker, Tokyo accent | Verified the source Ogg against its SHA-256, decoded it, and ingested the full utterance under CC BY-SA 4.0. The master has 21,178 frames (441.208 ms). |

Both WAVs have one 48 kHz, 16-bit PCM channel. The mastering step retains 30 ms of available padding around detected speech and sets the peak to −3 dBFS. Verification reopened the delivered files, checked RIFF boundaries, INFO tags, rights and pack links, recomputed SHA-256, and decoded the PCM with Chrome Web Audio. The decoded frame counts agreed with the recorded durations and neither master contained a clipped sample. Repeating synthesis and ingest reproduced both output hashes. A broken sense reference, a substituted native license and a changed WAV byte each made verification exit 1 on isolated fixture copies.

[Masters, attribution and license links](../../content/audio/README.md) · [Metadata](../../content/audio/pronunciations.json) · [Decoded results and tags](verification.json) · [Open JTalk trace](synthesis-trace.txt) · [Negative checks](negative.json)

### Reproduce

From the repository root with workspace dependencies, desktop Chrome, Node 24.22.x and PowerShell 7:

~~~powershell
node tools/audio/masters.mjs verify
node tests/audio-production.mjs
~~~

To reproduce synthesis on Windows x64 and re-ingest the pinned native original:

~~~powershell
./tools/audio/synthesize.ps1 -Fetch
node tools/audio/masters.mjs build
node tools/audio/masters.mjs verify
~~~

The first command downloads the pinned engine, dictionary and voice into the local tool cache and checks archive digests before extraction. Omit -Fetch for an offline rerun with cached archives. The build checks both input digests and refuses to replace a different master at the same revision. Human assessment of accent, pacing and suitability for publication remains part of pronunciation review.
