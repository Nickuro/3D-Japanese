# Handoff template

| Field | Record |
|---|---|
| From / to | Ticket ID, responsible owner, receiving role, date |
| Disposition | Pending, ready for review, verified, returned or blocked |
| Revision | Commit/build, world version, asset revisions, pack and schema versions |
| What changed | Files, affected entry points, rationale and related decisions |
| How to exercise | Exact starting state, actions, expected result and reset procedure |
| Evidence | Per check: command or manual steps, actual outcome, log/screenshot/trace location |
| Compatibility | Old saves/content, migrations, retries, disposal and rollback as applicable |
| Limits | Fixtures, missing devices, unreviewed content, failing checks and owner |
| Receiver action | Evidence to repeat, outstanding decision, next dependency-ready ticket |
| Acceptance | Reviewer, result, date and affected AC IDs |

Example of a blocked entry: “AC-R06 — Firefox coverage pending. Chrome and Edge traces attached. QA will repeat the pointer-lock and audio sequence on the named Firefox build.” This illustrates record format only. [Verification requirements](verification.md)
