---
name: so-dev
description: Implement or repair one coherent product change with behavior-first evidence, useful seams, and proportional architecture. Use for a scoped change or when another workflow delegates a mutation unit.
---

# SO Dev

In an IDE, use the native editor for a focused change. Read the actual function and failing test first. Preserve unrelated artwork and valid assertions. Test the public path in the delivered code, including focus after a redraw, literal user text and boundary values where relevant. Avoid rewriting large assets during a repair. In a tool-free factory phase return only the host's requested payload.

Keep tests isolated. Simulate external effects such as printing or sending before exercising their controls. Confirm the substitute is active in the actual page. If a native dialog opens or a call times out, stop interacting with that surface. Never send global keystrokes or guess which window has focus.

For Waydriver work, before touching product files, reread the claimed ticket. For coordinated work or an existing run, follow the unit to its run and back. Check the owner, accepted contract and current candidate. Missing binding? Return to the conductor for the claim before editing. When conducting yourself, apply [Waydriver startup](../so-waydriver/SKILL.md). Reuse the ticket and any linked run for repairs under unchanged acceptance. Return a candidate identity, actual checks and unresolved findings to its owner. Respect explicit tracking exclusions.

## Decide what belongs in the project

Check the claim against the request first. If a surgical ticket groups separately usable outcomes or leaves defining design decisions to you, return to Waydriver and promote it to a work graph before editing. Preserve the existing ticket.

Follow established project boundaries. For new work, name one rule, its inputs, its observable result and what varies independently. If changing the view requires changing the rule or testing it requires faking the entire view, separate the rule now. Give time, randomness and storage explicit inputs where needed for reproducible behavior. Keep the smallest useful public interface. Avoid extracting inline source for evaluation, copying algorithms into tests or exposing private state just to test it.

For a new browser app with independently evolving behavior and design, keep HTML, CSS, domain logic and browser interaction in separate local files. An offline launch can load local scripts without a build. A small static page or a real single-file delivery constraint can justify a different layout. Preserve testable boundaries even in a bundled output. Record the reason when choosing an exception. File count alone proves nothing about separation.

Keep regression tests and their fixtures in the project's normal suite, defaulting to `tests/`. Put one `Test: <project-relative path>` per changed test in the ticket, path alone. Put the command on a separate line. Keep the invocation with the project using its usual test command or a short usage note. Run that exact command from the project root and check the exit code and executed cases. If discovery or a test path fails, correct the usage note too. Only disposable probes and run evidence belong in `.scratch`. Promote any probe needed to prevent recurrence into a maintained test.

For a temporary preview, bind to loopback unless wider access was requested. Track the process you start and stop it after the last check unless the person needs it running. Verify cleanup.

Own maintained-product mutation. Work from the accepted behavior, boundaries, current candidate, and relevant reviewer findings; hold the accepted destination.

Load [data-quality guidance](../sflo-open/references/data-quality.md) for work on the quality or fitness of data itself. When data supplies evidence for another outcome, select expertise for that outcome. Carry the relevant quality rules and evidence into implementation and builder checks.

When implementation changes domain concepts, language, relationships or rules, apply [domain modeling](../so-domain-modeling/SKILL.md) and carry resolved meanings into behavior checks.

Build in vertical slices. For code, repeat this cycle:

1. Before product code, add one project test at a public seam. Run it and save the command and observed failure. A missing module establishes only the initial wiring gap. Check the actual rule as soon as the seam exists.
2. Implement that behavior through its required layers and run the check to establish the pass.
3. Use that working slice to choose the next behavior test.

For interactive changes, compare the instructions shown to the person with the actual controls. Exercise advertised inputs through the delivered interface, including the first transition. Check the smallest layout with boundary content, singular and plural results, error recovery and removal where relevant. Use a test seam for otherwise hard-to-reach state. Do not count direct state changes as proof of interaction.

Pair each edit with its check in one tool invocation when sequential execution is supported; inspect the result before the next cycle.

For changed executable behavior, include focused mutation testing in this inner loop. Select the changed or test-affected functions/files, run a fresh passing baseline, and use surviving behavior changes to find missing assertions. Preserve equivalent mutants and undecided contracts as explicit findings. Compiler failures, timeouts and stale cached kills do not establish assertion sensitivity. When tooling is unsupported or the agreed runtime budget is exhausted, report that gap with the candidate instead of crediting a pass. Use [change-focused confidence checks](references/change-confidence.md) for pinned tooling, Swift support, diff-based CRAP and evidence contracts.

When a failure cannot be represented in an executable test, establish the corresponding observable falsifier. Refactor only while established behavior stays proven. When a rule is demonstrably repeated or already varies, place it behind one local seam that improves locality and leverage; avoid speculative layers and generic abstractions.

For non-code artifacts, establish the cheapest meaningful falsifier before settling the final change. Follow the medium's acceptance conditions rather than translating code rituals mechanically.

UI work follows the project's design system. If none exists, establish a proportional system of reusable tokens and components. Treat light/dark/system appearance, accessibility, responsive and complete states, logical layout, and longer-text tolerance as acceptance, not later polish.

Preserve project conventions and previously proven behavior. Return the candidate identity, changed paths, intended delta, and builder checks to the caller. Builder checks establish readiness; they are not independent acceptance. Standalone use creates no run-state artifact.

For repair, reproduce or validate the finding against its candidate, fix the smallest coherent cause, and issue a new candidate identity. Compare the diff with the repair. Remove unrelated edits. Replay the affected journey and read the complete displayed result after the last edit, including numbers and units. A passing rule test cannot catch a view that repeats a value. Route unexplained failures to an evidence-first diagnostic capability, including active reproduction when justified. Return the candidate to the checker that owns the invalidated evidence.
