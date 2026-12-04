# Independent AI review · CNT-002

**Reviewer:** Copilot Japanese vocabulary audit subagent, assigned 2026-12-03.  
**Qualification:** AI reviewer; no independently verifiable human Japanese-language or auditory-review credentials. This is not a qualified-human sign-off.  
**Scope:** Review of the saved kitchen's object/concept, preferred sense, written form, reading, English gloss, current TTS file, rights metadata and release status.

The audit compared `ja-fixture@3`, the authored kitchen instance list and each current clip manifest entry. The linked Jisho API queries support the standard written form and reading pairs; they are dictionary cross-checks, not an expert endorsement. The current clip file hashes, pack/sense links and rights fields were independently checked. The audio could not be listened to by the reviewer.

| Concept / in-scene object names | Sense | Written form | Reading | English gloss | Current clip and decision |
|---|---|---|---|---|---|
| `refrigerator` / refrigerator case, refrigerator door | `ja.refrigerator.1` | [冷蔵庫](https://jisho.org/api/v1/search/words?keyword=冷蔵庫) | れいぞうこ | refrigerator | `ja.refrigerator.kitchen.tts.mei_normal@2`; present, hash matches, draft; v1 rejected |
| `microwave` / microwave case, microwave door | `ja.microwave.1` | [電子レンジ](https://jisho.org/api/v1/search/words?keyword=電子レンジ) | でんしレンジ | microwave | `ja.microwave.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `drinking_glass` / tea glass, water glass | `ja.drinking_glass.1` | [コップ](https://jisho.org/api/v1/search/words?keyword=コップ) | コップ | drinking glass | `ja.drinking_glass.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `mug` / shelf mug, table mug | `ja.mug.1` | [マグカップ](https://jisho.org/api/v1/search/words?keyword=マグカップ) | まぐかっぷ | drinking cup with a handle | `ja.mug.kitchen.tts.mei_normal@2`; present, hash matches, draft; v1 rejected |
| `plate` / dinner plate, side plate | `ja.plate.1` | [皿](https://jisho.org/api/v1/search/words?keyword=皿) | さら | plate | `ja.plate.kitchen.tts.mei_normal@2`; present, hash matches, draft; v1 rejected |
| `rice_bowl` / rice bowl, shelf bowl | `ja.rice_bowl.1` | [茶碗](https://jisho.org/api/v1/search/words?keyword=茶碗) | ちゃわん | rice bowl | `ja.rice_bowl.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `spoon` / spoon | `ja.spoon.1` | [スプーン](https://jisho.org/api/v1/search/words?keyword=スプーン) | スプーン | spoon | `ja.spoon.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `fork` / fork | `ja.fork.1` | [フォーク](https://jisho.org/api/v1/search/words?keyword=フォーク) | フォーク | fork | `ja.fork.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `chopsticks` / chopsticks, spare chopsticks | `ja.chopsticks.1` | [箸](https://jisho.org/api/v1/search/words?keyword=箸) | はし | chopsticks | `ja.chopsticks.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `kitchen_knife` / kitchen knife | `ja.kitchen_knife.1` | [包丁](https://jisho.org/api/v1/search/words?keyword=包丁) | ほうちょう | kitchen knife | `ja.kitchen_knife.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `frying_pan` / frying pan | `ja.frying_pan.1` | [フライパン](https://jisho.org/api/v1/search/words?keyword=フライパン) | フライパン | frying pan | `ja.frying_pan.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `pot` / pot | `ja.pot.1` | [鍋](https://jisho.org/api/v1/search/words?keyword=鍋) | なべ | pot | `ja.pot.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `kettle` / kettle | `ja.kettle.1` | [やかん](https://jisho.org/api/v1/search/words?keyword=やかん) | やかん | kettle | `ja.kettle.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `cutting_board` / cutting board | `ja.cutting_board.1` | [まな板](https://jisho.org/api/v1/search/words?keyword=まな板) | まないた | cutting board | `ja.cutting_board.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `sink` / sink | `ja.sink.1` | [流し台](https://jisho.org/api/v1/search/words?keyword=流し台) | ながしだい | sink | `ja.sink.kitchen.tts.mei_normal@2`; present, hash matches, draft; v1 rejected |
| `faucet` / faucet | `ja.faucet.1` | [蛇口](https://jisho.org/api/v1/search/words?keyword=蛇口) | じゃぐち | faucet | `ja.faucet.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `drawer` / drawer | `ja.drawer.1` | [引き出し](https://jisho.org/api/v1/search/words?keyword=引き出し) | ひきだし | drawer | `ja.drawer.kitchen.tts.mei_normal@1`; present, hash matches, draft |
| `cupboard` / cupboard case, cupboard door | `ja.cupboard.1` | [食器棚](https://jisho.org/api/v1/search/words?keyword=食器棚) | しょっきだな | cupboard | `ja.cupboard.kitchen.tts.mei_normal@2`; present, hash matches, draft; v1 rejected |
| `table` / appliance, wash, prep counters; dining table | `ja.table.1` | [テーブル](https://jisho.org/api/v1/search/words?keyword=テーブル) | `てーぶる` | table | `ja.table.kitchen.tts.mei_normal@1`; present, hash matches, draft; reading notation needs human confirmation against `テーブル` in the kitchen inventory |
| `chair` / chair | `ja.chair.1` | [椅子](https://jisho.org/api/v1/search/words?keyword=椅子) | いす | chair | `ja.chair.kitchen.tts.mei_normal@1`; present, hash matches, draft |

## Findings and disposition

- The three counter surfaces were incorrectly bound to the `table` concept. The corrected CNT-002 draft removes those inspectable bindings, leaves the dining table bound to `table`, and preserves every physical entity ID. See [corrected binding receipt](bindings.json) and [saved draft](kitchen.draft.json).
- The pack uses `てーぶる` for the table reading, while [the kitchen inventory](../../docs/kitchen.md) lists `テーブル`. This is a notation discrepancy requiring a qualified reviewer; it was not silently changed in the pinned pack.
- Five first-generation TTS inputs produced a different Open JTalk lexical/accent analysis. Their v1 revisions remain rejected in the ledger; corrected v2 clips use the written form and remain draft pending listening review. The 15 other current clips also remain draft.
- All 20 current clip manifests include Mei attribution, CC BY 3.0, license/document URLs, source details and output hashes. Metadata presence is not legal clearance.
- A new browser run played all 20 current WAVs to `ended` through the normal pronunciation control using a temporary, isolated test catalog. That catalog's `verified` decisions were discarded with the fixture; the live selector still returns zero release candidates. This establishes integration/playback mechanics only, not pronunciation quality or linguistic approval.

The subagent cannot provide a qualified-human auditory sign-off. CNT-002 remains blocked until a qualified Japanese reviewer listens to the exact current hashes, resolves the table-reading notation and records verified/rejected outcomes through the production review ledger.

Evidence: [review worksheet](reviewer-worksheet.md) · [browser playback and inspection receipt](browser.json) · [review history and rights](../../content/audio/reviews/) · [current pronunciation manifest](../../content/audio/kitchen/pronunciations.json)
