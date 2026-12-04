# Kitchen Sandbox content brief

Manually build an approximately 4 × 4 m Japanese kitchen with a 2.6 m ceiling, one doorway, warm lighting, counter, refrigerator, cupboard, table and chair. Target 25–35 physical props across 20 inspectable concepts. Count duplicate dishes as instances. Structural panels and the counter can serve as supporting geometry.

Place the fridge and cupboard where their doors can reach full travel. Leave a navigable aisle when the drawer is extended. Put the sink and faucet against the counter, small utensils in reachable storage and a second mug on the table. Test standing and crouched sightlines. A player should be able to move a mug from shelf to table, recover it after losing it, and complete a hunt without resetting the room.

| Proposed concept key | English gloss | Japanese | Draft reading | Interaction besides inspection |
|---|---|---|---|---|
| refrigerator | Refrigerator | 冷蔵庫 | れいぞうこ | Hinge and container |
| microwave | Microwave | 電子レンジ | でんしレンジ | Hinge |
| drinking_glass | Drinking glass | コップ | コップ | Grab |
| mug | Mug | マグカップ | マグカップ | Grab |
| plate | Plate | 皿 | さら | Grab |
| rice_bowl | Rice bowl | 茶碗 | ちゃわん | Grab |
| spoon | Spoon | スプーン | スプーン | Grab |
| fork | Fork | フォーク | フォーク | Grab |
| chopsticks | Chopsticks | 箸 | はし | Grab as a pair |
| kitchen_knife | Kitchen knife | 包丁 | ほうちょう | Grab |
| frying_pan | Frying pan | フライパン | フライパン | Grab |
| pot | Pot | 鍋 | なべ | Grab |
| kettle | Kettle | やかん | やかん | Grab |
| cutting_board | Cutting board | まな板 | まないた | Grab |
| sink | Sink | 流し台 | ながしだい | Fixed |
| faucet | Faucet | 蛇口 | じゃぐち | Fixed |
| drawer | Drawer | 引き出し | ひきだし | Slider |
| cupboard | Cupboard | 食器棚 | しょっきだな | Hinge and container |
| table | Table | テーブル | テーブル | Fixed |
| chair | Chair | 椅子 | いす | Movable |

The v0.4 list fixes the 20 prototype concepts and their required interactions. Keys, placements and readings here are authoring aids pending review. CNT-002 needs an in-scene linguistic review and approved audio for each row. Multiple instances share one concept and discovery. See [acceptance checks](acceptance.md).

The [AST-005 receipt](../evidence/ast-005/README.md) links every prototype to its versioned asset, kitchen-light screenshot and observed physical behavior. With the game running, open `/?prototype=mug` or substitute any concept key above to exercise its prototype.
