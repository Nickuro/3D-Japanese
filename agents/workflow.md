# Phased AI-agent workflow

| Phase | Owner | Work and exit |
|---|---|---|
| Intake | Coordinator | Select a dependency-ready ticket, name one responsible owner, link the source and acceptance IDs, list exclusions and evidence required. Use the [task template](task-template.md). |
| Contract review | Architect plus domain owner | Trace producer, consumer and serialized format. Identify compatibility and versioning impact. Record an ADR if a baseline changes. Resolve shared-file ownership before parallel work. |
| Delivery | Runtime, physics, rendering, editor, asset, learning, content or platform owner | Change the smallest complete user path. A fixture may unblock a component test. Identify every fixture in the handoff and verify real content before the integrated gate. |
| Verification | Ticket owner and QA | Run focused positive and negative checks, then normal browser or authoring entry points. Record versions, evidence and residual risk. Review Japanese and release rights with qualified humans. |
| Integration | Coordinator and receiving owner | Compare evidence to the row's definition of done, rerun affected dependency checks and record accepted, returned or blocked. Only then release dependent work. |

Example handoff chain: physics supplies stable grab/hinge/slider behavior to editor; editor supplies a saved kitchen and isolated play evidence to content; language reviewer supplies a versioned mapping and clip for each concept; QA replays the hunt on the pinned release tuple. Each receiver checks the referenced version before accepting.

Run independent tickets concurrently only after prerequisites are verified. Name an owner for every shared schema. If two tasks need the same interface, agree one proposed change before either modifies callers. When a scope or decision conflict appears, record the specific conflicting source, affected IDs, reversible interim work and required decision in [open questions](../docs/questions.md).
