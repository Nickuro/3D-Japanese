# Audio credits

**皿（さら） · ja.plate · ja.plate.1**

| Master | Source and attribution | License |
|---|---|---|
| [Mei TTS](masters/ja.plate.tts.mei_normal-v1.wav) | Synthesized in Open JTalk 1.11 with HTS Voice Mei (normal), © 2009–2013 Nagoya Institute of Technology, Department of Computer Science, released by the MMDAgent Project Team. [Bundled voice license](https://unpkg.com/openjtalk.js@3.0.6/LICENSE) | [CC BY 3.0](https://creativecommons.org/licenses/by/3.0/). Trimmed, normalized and tagged. |
| [Recorded pronunciation](masters/ja.plate.native.tofugu-male-tokyo-v1.wav) | *Japanese Vocabulary*, Tofugu and WaniKani. The source identifies a male native Japanese voice actor with a Tokyo accent. [File-specific speaker and permission record](https://commons.wikimedia.org/w/index.php?oldid=1273862216) · [Publisher license](https://github.com/tofugu/japanese-vocabulary-pronunciation-audio/blob/master/LICENSE) | The [original Ogg](sources/ja.plate.tofugu.oga) and this adaptation are [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Converted to mono 48 kHz PCM, trimmed, normalized and tagged. |

The [source recipe](sources.json) pins both input hashes. The [master manifest](pronunciations.json) records duration, locale, source, voice, preferred sense, pack revision, rights and output digest for each file. Both recordings have draft status pending linguistic review.

## Pronunciation review

From the repository root, use the production CLI to read a decision history or list current release candidates.

~~~powershell
node tools/audio/review.mjs history ja.plate.native.tofugu-male-tokyo 1
node tools/audio/review.mjs select
~~~

To enter a decision, use `node tools/audio/review.mjs record ID VERSION OUTCOME REVIEWER REASON`. Supply the exact master ID and version, one of draft, verified or rejected, the reviewer's identity and a reason. Quote multiword arguments. Each numbered decision under [reviews](reviews/) retains the complete source, rights and master snapshot. A subsequent decision supersedes the earlier outcome while retaining its history.

Use `node tools/audio/review.mjs select ID VERSION` for an explicit release request. Success writes the candidate manifest to stdout. A draft or rejected request exits 1. With no ID or version, the command lists the verified candidates whose current metadata and WAV hashes match their latest reviews. The generated pronunciation manifest describes production intake. Use the review selector for release eligibility.

## Kitchen review candidates

The [kitchen manifest](kitchen/pronunciations.json) links the ja-fixture@3 Mei recordings to exact lexemes, preferred senses and WAV hashes; its intake status is distinct from release decisions in the review ledger. On 2026-12-04 the user requested and supplied listening approval for all 20 current kitchen master revisions, recorded as `verified` by `Myself`. The same review CLI accepts the master IDs in this manifest. [In-scene reviewer worksheet](../../evidence/cnt-002/reviewer-worksheet.md)
