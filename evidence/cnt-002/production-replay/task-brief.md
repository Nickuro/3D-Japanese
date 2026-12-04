# CNT-002 production replay task brief

| Field | Record |
|---|---|
| Ticket, phase and owner | CNT-002 · verification continuation · content/replay owner: AI assistant using Copilot SDK in VS Code · receiver: qualified Japanese reviewer |
| User-visible result | Reopen the corrected kitchen, inspect the 20 preferred Japanese entries, and play each clip selected by the production review catalog through the normal pronunciation control. |
| Basis | [Backlog](../../../docs/backlog.md), CNT-002; [audio requirements](../../../docs/audio.md); [kitchen inventory](../../../docs/kitchen.md); [acceptance](../../../docs/acceptance.md), AC-L01 / AC-L04. |
| Dependencies | CNT-001 kitchen verified at SHA-256 `840647847426aa63073d9157bdfba6903cc277bcc73c6bb04818e904d81132b2` ([handoff](../../cnt-001/README.md)); AUD-003 production pronunciation control verified ([handoff](../../audio-playback/README.md)); all 20 current clip revisions selected by the production review CLI. |
| Scope | Capture the production-catalog in-scene replay; verify exact selected revisions, rights and playback completion; record the `てーぶる` / `テーブル` representation decision; update evidence and live handoff. |
| Exclusions | Do not change Japanese pack data, masters, audio approvals or kitchen bindings; do not start QA-004; do not claim qualified-human linguistic credentials. |
| Contract | The selector's verified metadata and hashes must match the game server catalog. Each scene entry must match its lexeme, preferred sense, written form, reading, gloss, locale and clip. Playback must use the normal UI, complete from same-origin audio and preserve the authored draft. |
| Verification | Use Chrome against the editor and game development entry points with the game's build-time production selector. Record catalog response, all 20 `playing` / `ended` events, audio responses, rights display, screenshots, page errors, draft hash and disposal counters. |
| Outcome | Production replay passed: 20/20 clips; hash unchanged; zero page errors; all preview counters zero. Table reading decision recorded as retaining `てーぶる`. |
| Open issue | Qualified human Japanese sign-off for all 20 object/sense/reading/gloss/clip combinations remains pending. CNT-002 is not verified; QA-004 remains unstarted. |
