# CNT-002 table-reading decision

**Recorded 2026-12-04 · Scope: Japanese table entry representation**

| Field | Decision |
|---|---|
| Pack | `ja-fixture@3` |
| Lexeme / sense | `ja.table` / `ja.table.1` |
| Written form | `テーブル` |
| Reading | `てーぶる` |
| Disposition | Retain the current pack value `てーぶる`. |

The written form is the conventional katakana headword. The reading field is a kana pronunciation guide, not a requirement to repeat the headword's script; `てーぶる` represents the same loanword pronunciation, including its long vowel. The [kitchen inventory](../../docs/kitchen.md) labels its suggested reading as a draft, so its `テーブル` entry does not override this explicit phonetic form. No lexeme, sense, audio master or kitchen binding changes are required.

The production-catalog replay displayed `テーブル` / `てーぶる` / “table” together in scene and played the currently verified table master `ja.table.kitchen.tts.mei_normal@1` (`a2b697a06074dda32cd9a8dfa81303b4ccc074081b39b2a6bcb5e13b1d9c1742`). See the [table entry capture](production-replay/table-entry.png) and [browser receipt](production-replay/browser.json).

**Editorial sign-off recorded by:** AI assistant using Copilot SDK in VS Code, 2026-12-04, limited to this orthographic representation decision. No Japanese-language qualification is claimed. The user's existing `Myself` audio approvals cover listening to the exact masters, not linguistic qualification or sign-off of all 20 object/sense/reading/gloss combinations.

**CNT-002 disposition:** Production replay and this table-reading decision are recorded. The backlog's reviewer sign-off gate remains pending qualified human linguistic review of the complete set. CNT-002 is not marked verified; QA-004 has not started.
