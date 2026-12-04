# Verification requirements

For a documentation change, check UTF-8 readability, index reachability, relative links, decision status, ticket dependencies and scope consistency. If shipping a ZIP, reopen it, check entry names and CRCs and compare every decompressed file to the delivered source. These checks support document delivery only.

For a future implementation ticket:

1. Pin the build, content versions, test environment and starting state. State which parts use fixtures.
2. Run the unit, integration and schema checks affected by the change. Record command, exit status and observed assertion. Exercise a failure path such as invalid data, interrupted load, lost focus or retry when relevant.
3. Demonstrate the feature through its ordinary consumer. For a physics ticket, use the desktop game and record collision behavior. For editor changes, save, reload, play and return. For learning, inspect, refresh and compare stored progress.
4. Attach visual, performance, linguistic and security evidence where required by the [test matrix](../docs/quality.md). Separate a human review from an automated result.
5. Compare each acceptance ID with the actual outcome. Record skipped checks as unrun or blocked, with the reason and owner. A passing type check proves compilation only.
6. Have the receiver check the ticket's definition of done and the [handoff](handoff-template.md). Track a defect to resolution before marking its blocked gate passed.
