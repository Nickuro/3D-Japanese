# CNT-002 pronunciation and language review

## User listening approvals · 2026-12-04

The user stated “I have already verified them myself” and instructed recording reviewer `Myself`, outcome `verified`, reason `Approved after listening`. The review CLI appended this decision for each of the 20 latest kitchen master revisions. `node tools/audio/review.mjs select` returned all 20 current hashes and `node tests/audio-review.mjs` passed. The five rejected v1 masters remain rejected, and an earlier chair decision remains in history. This records the user's reported listening approval, without inferring reviewer qualifications.

The production-catalog in-scene replay now passes for all 20 entries. A separate [table-reading decision](table-reading-decision.md) retains `てーぶる` as the phonetic reading of `テーブル`. It is an editorial representation decision, not a qualified-human linguistic sign-off. CNT-002 remains pending qualified human review of the full object/sense/reading/gloss/clip set; QA-004 has not started. [Task brief](production-replay/task-brief.md) · [Review history](../../content/audio/reviews/) · [Reviewer worksheet](reviewer-worksheet.md)

## Earlier audit · 2026-12-03

Independent AI audits covered all 20 object/sense/form/reading/gloss rows and current TTS revisions, but neither reviewer has independently verified human Japanese-language or auditory-review credentials. Five v1 clips were rejected and corrected to v2; the AI recorded draft decisions and rights snapshots for all 20 current clips. The audit also found three counters incorrectly bound to `table` and a table-reading notation discrepancy. The corrected saved kitchen binds `table` only to the dining table. [Prior AI assessment](ai-japanese-review.md) · [Independent audit](independent-ai-review.md) · [Reviewer worksheet](reviewer-worksheet.md) · [Correction reasons](revisions.json)

## Production and technical review

Twenty Mei pronunciation masters cover the 20 preferred senses of ja-fixture@3. Each is linked to its lexeme, sense, pack revision, reading, source hash, output hash, duration, locale, attribution and license. For v1, inputs were the pinned kana readings, synthesized with Open JTalk 1.11 at 48 kHz mono. The first pass failed the input clipping check on ja.mug (absolute peak 32768). The complete set was regenerated with −9 dB synthesis gain, trimmed with 30 ms padding and normalized to −3 dBFS. All final masters passed the silence, input clipping, PCM format and browser duration checks. The intake manifest remains draft; release decisions are held separately in the review ledger. [Master manifest](../../content/audio/kitchen/pronunciations.json) · [Bundled license, including the Mei section](../../content/audio/kitchen/THIRD-PARTY-LICENSE.txt)

The source attribution is HTS Voice Mei, © 2009–2013 Nagoya Institute of Technology, Department of Computer Science, released by the MMDAgent Project Team under CC BY 3.0. The production selector also reads the kitchen manifest and checks each approved revision against its reviewed metadata and WAV hash. [Source recipe and provider links](../../content/audio/sources.json)

## Production-catalog browser replay · 2026-12-04

The Chrome `158.0.8127.107` replay loaded the corrected draft through the editor, inspected all 20 preferred `ja-fixture@3` entries, and exercised the normal pronunciation control against the game server's `/pronunciation/catalog.json`. The live catalog contained all 20 exact current revisions returned by the production review selector; the replay used no temporary or test-only approval route. Each entry displayed its reviewed written form, reading, English gloss and audio credit, and each approved WAV reached `playing` and `ended` at its reviewed duration. All 20 audio files were served same-origin; HTTP `206` range responses were accepted and the browser completed playback. The catalog request returned 200. No page errors occurred.

The corrected kitchen hash `840647847426aa63073d9157bdfba6903cc277bcc73c6bb04818e904d81132b2` was unchanged on Play exit. All nine preview resource/listener counters returned to zero, and the editor released its iframe and message listener. The table screenshot shows `テーブル` / `てーぶる` and its production-reviewed clip. [Complete receipt and events](production-replay/browser.json) · [All production screenshots](production-replay/) · [Table entry](production-replay/table-entry.png) · [Kitchen view](production-replay/kitchen.png)

## Earlier isolated-fixture browser replay · 2026-12-03

The historical Chrome `158.0.8127.107` run loaded the corrected draft through the editor and inspected all 20 preferred `ja-fixture@3` entries. All 20 current WAVs reached `playing` and `ended` through the application's normal pronunciation control; the UI also exposed each clip's Mei credit and CC BY 3.0 link. This run used an isolated temporary test catalog with test-only approvals and did not alter the production review ledger. The corrected draft SHA-256 `840647847426aa63073d9157bdfba6903cc277bcc73c6bb04818e904d81132b2` was unchanged on Play exit, all nine preview counters returned to zero, and there were no page errors. [Historical browser receipt and screenshots](browser.json) · [Corrected binding receipt](bindings.json) · [Corrected saved kitchen](kitchen.draft.json) · [Historical verification receipt](verification.json)

## Reproduction and receiver action

From the workspace root, start the game on port 4360 and the editor on port 4361 using the commands in the CNT-001 handoff. The game server stages approved audio from the production review selector at startup. Run `node evidence/cnt-001/play.mjs --production-catalog` to load the corrected draft, inspect all concepts and verify all current clips through the normal control. The replay exited 0 under Node `v26.14.0`, pnpm `11.25.0`, Chrome `158.0.8127.107` on Windows. It writes the receipt and screenshots under `evidence/cnt-002/production-replay/` and does not change the review ledger. The earlier `--review-candidates` mode remains a separate test-only replay.

**Remaining gate:** A qualified human Japanese reviewer must sign off all 20 in-scene object/sense/reading/gloss/clip combinations. The table notation decision is recorded separately, and user listening approvals are preserved in the ledger, but neither establishes that linguistic qualification. Retain the five v1 rejections. Until qualified sign-off is evidenced, CNT-002 is not verified and QA-004 must not start.
