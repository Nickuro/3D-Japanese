# Authoring intake

LRN-001 (learning owner) uses FND-004 world/schema validation. Verify two target languages, reference closure, readings, glosses and one preferred sense per concept per language in the editor. EDT-010 (editor owner) follows that verification, [EDT-006](../editor-transforms/browser.json) and [PHY-010](../articulation.json). Validate draft components against the selected entity's exact asset. EDT-011 (editor and schema owners) follows the inspector and [EDT-009](../editor-structures/browser.json). Reload a combined structural and object draft, compare canonical data, and reject invalid input atomically. Scope covers AC-E05 authoring and AC-E07.

## Handoff · 2026-12-01

Editor, schema and learning owners to QA. Desktop Chrome 158.0.8127.38, Node 24.22.3. The browser drivers operated the normal editor controls, including its JSON download and native file input. The Japanese and English packs are small validation fixtures.

| Ticket | Browser result | Evidence |
|---|---|---|
| LRN-001 | Both packs resolve the same concept to a preferred lexeme, reading and localized gloss. A second nonpreferred sense passed. Unknown lexeme, concept and gloss-sense IDs, absent or duplicate preferred senses and a non-kana Japanese reading failed. | [Validation receipt](languages.json), [language table](languages.png) |
| EDT-010 | Applied a pinned cupboard-door hinge, root drawer slider with 0.37 m travel, authored drawer volume and mug vocabulary binding. Four invalid references returned the selected entity ID and field. The browser compared components before and after each rejection. | [Inspector receipt](components.json), [inspector capture](components.png) |
| EDT-011 | Built a 4 × 4 m room with four walls, a ceiling, door and window. Placed three pinned assets at distinct coordinates, parented the mug to the drawer and rotated it 25°. Saved version 1, refreshed to an empty workspace and reloaded the downloaded file. Re-export produced an identical document and SHA-256. An object-only Tea study save also round-tripped. | [Saved fixture](authored-room.draft.json), [before/after values and hashes](roundtrip.json), [reloaded room](reloaded-room.png) |

The comparison includes editable structure, openings, parent-local transforms, pinned revisions and asset-part definitions, component parameters, authored volumes and vocabulary IDs. It separately checks the whole document. The failure cases include truncated JSON, an unsupported version, a checksum mismatch, a changed part definition, an unknown concept and an out-of-bounds opening. The last three inputs carried recomputed checksums to exercise semantic validation. After each rejection the browser verified selection and re-exported the unchanged working document.

### Reproduce

From the repository root, build the editor, then run these UI checks. Each driver creates a fresh Chrome session. The round-trip driver replaces the evidence fixture with the new run's stable IDs and writes its matching comparison.

```powershell
pnpm --filter @room/editor build
$env:PREVIEW_APP='editor'
node tests/browser/prototype-preview.mjs --production tests/browser/editor-vocabulary.mjs tests/browser/editor-components.mjs tests/browser/editor-draft-roundtrip.mjs
```

To inspect the saved fixture manually, start the editor and use **Load draft**. **Construction** shows the floor and openings. **Objects** shows the entities. Select the cupboard door for the hinge, the drawer for its slider and volume, or the mug for vocabulary. **Save draft** writes a portable JSON file. An explicit load opens a new undo history. Unsaved changes remain session-local.

[Workspace lint, package boundaries, root typecheck, tests and asset checks](checks.log) · [Editor typecheck and build](editor-build.log) · [Game typecheck and build](game-build.log). The game typechecker emitted the existing Vue Router Volar plugin warning and returned success. The inspector authors a container volume; physical membership tracking remains PHY-012. First-person draft playtest isolation remains EDT-012.
