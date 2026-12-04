# LRN-006 task brief

Learning and interaction own the P0 vocabulary hunt. LRN-005 demonstrated [durable guest discoveries](../discoveries/browser.json). The learning and game design specs, kitchen inventory and AC-L07 govern selection.

Offer a one-word hunt from the workshop menu. Choose a discovered concept with a currently reachable, visible surface. Grade an explicit in-world selection by concept ID. A miss keeps the prompt active. A matching instance finishes the round. If zero discovered concepts qualify, invite the player to explore. Reuse world component reach, mesh entity IDs and the restored journal. Verify from the production game with separate mug instances, a wrong table selection, and empty or out-of-range pools.

## Verified handoff · 2026-12-02

Learning and interaction to QA. LRN-006 passed AC-L07 in the production workshop. Chrome 158.0.8127.107 ran workshop@4 and ja-fixture@2 on Node 24.22.3 from the working tree based on 56a9ef9.

| Player action | Observed result |
|---|---|
| Start a hunt as a new guest | The game invited exploration and inspection. The discovery count was zero. |
| Inspect the original mug, refresh, start a hunt and select that mug | The restored word マグカップ prompted the round. The first selection completed it. |
| In another mug round, select the fixed table | The prompt stayed active with retry feedback and one discovery. |
| Select the spare mug in that same round | This independently selectable, previously uninspected instance completed the round on selection two. The journal still counted one discovery. |
| Move away from both mugs and start again | With one discovered word and zero reachable matches, the game invited the player to move closer. Resetting the room put a mug back within reach and a new round succeeded. |

[Browser receipt](browser.json) · [Wrong target](wrong-target.png) · [Equivalent target](equivalent.png) · [Insufficient targets](insufficient.png)

### Reproduce

From the repository root with dependencies and Chrome installed, run the following commands.

~~~powershell
pnpm --filter @room/game build
node tests/browser/hunt.mjs
~~~

The [replay](../../tests/browser/hunt.mjs) starts the production game on a dedicated loopback port, opens a fresh guest context and uses the workshop menu, movement and selection controls. The final replay passed twice, with no uncaught page errors. Workspace lint, 29 unit tests, asset CLI checks, game typecheck and production build exited 0.

One round needs one discovered Japanese concept with a visible surface inside its configured inspection range. The game checks the current aim and samples rays toward live mesh bounds when forming the pool. Selection uses the live aim ray and grades the hit entity's concept. The browser checks covered the two workshop mugs and fixed table on desktop Chrome.
