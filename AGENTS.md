# Agent instructions

Implement explicitly authorised tickets in dependency order. Milestone 1 covers FND-001–005, RND-001–002, PHY-001–011 and QA-001. Track prerequisites, owners and verified outcomes in PROGRESS.md and attach reproducible results in evidence/. Later milestones require separate authorisation.

1. Read [source precedence](docs/sources.md), [decisions](docs/decisions.md) and [scope](docs/scope.md). Select a ready row in the [ordered backlog](docs/backlog.md) and inspect its actual prerequisite evidence.
2. Use the [index](docs/INDEX.md) to load the relevant domain specification. Runtime/physics/rendering owners also read the contracts. Editor, asset and learning owners read the kitchen inventory. QA uses the acceptance matrix and budgets.
3. Work within the ticket and its owning packages. Coordinate a shared contract change through its owner, including fixtures, migration impact and callers. Keep worlds and language content data-driven. Preserve stable identifiers.
4. Apply the [phased workflow](agents/workflow.md). Start with the [task brief](agents/task-template.md). End with a [handoff](agents/handoff-template.md) and [evidence](agents/verification.md).
5. Keep specification, proposed change, implemented change and verified outcome distinct. Only advance a ticket with observable evidence from the intended entry point. Record blocked checks and their concrete cause.

The live cross-agent checkpoint is [HANDOFF.md](HANDOFF.md). Read and update it after meaningful implementation or verification stages.
