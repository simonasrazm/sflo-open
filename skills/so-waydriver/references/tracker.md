# Tracker Operations

For implementation or resumption, read [Execution runs](execution-runs.md) now if it was not included with this file.

Prefer the project's configured issue tracker and its native child, dependency, assignment, label, notification, and query primitives. The tracker should make the frontier visible without reconstructing it from prose.

Before creating tickets in a shared tracker, establish the intended tracking location from explicit configuration or relevant existing work and ownership. Record the evidence connecting this effort to that location. When investigation leaves plausible alternatives unresolved, ask the person where the effort belongs and keep proposed tickets locally until answered. Bind the established location to its intended account/tenant, project or repository, and visibility. Verify native IDs and actual states rather than treating a local label mapping as a tracker mutation.

## Route before claiming

Apply [route selection](../SKILL.md#choose-the-route-before-claiming). Record the reason in the ticket or map. If two actions can be used separately, one consumes the other, or a defining behavior or quality still needs design, use Coordinated work. Delegated choices remain design work. For a surgical change, use the ticket below. For a work graph, use **Coordinated work** even if only one unit is ready. A decision ticket answers a question. A delivery unit changes what someone can do. A test seam or reviewer supplies evidence within a unit.

If a ticket grew beyond its acceptance, retain its history and link the maps. Reconcile existing files and failures before mapping the remaining work. Preserve prior contracts and runs. Do not silently narrow an existing contract to fit the first slice.

## Surgical changes

Use one ticket in the configured tracker or `.scratch/<effort>/delivery/NN-<slug>.md`. Keep status, acceptance, candidate and evidence together there through closure. When durable coordination becomes necessary, link the run from that ticket and follow the workflow below.

## Coordinated work

Maintain two linked carriers:

- a Wayfinder-compatible **decision map** with decision-ticket children;
- a **delivery map** with acceptance-bearing implementation children.

Create all units before wiring dependency edges when the tracker needs stable ids. Claim a unit before work. Resolve it with the answer or artifact, evidence pointer, newly exposed fog/frontier, and a concise pointer from its parent map. Keep detail in one authoritative location.

Without configured tracker operations, use:

```text
.scratch/<effort>/
├── map.md
├── delivery.md
├── issues/
│   └── NN-<decision-name>.md
└── delivery/
    └── NN-<unit-name>.md
```

### Fresh local claim

Use the target root as the working directory for every command, even when it is nested inside another checkout. Under that root:

1. In `.scratch/<effort>/map.md` link `[Delivery](delivery.md)` and each decision ticket, e.g. `[Choose the medium](issues/01-medium.md)`. Use a plain `Type:` field with Grilling, Research, Prototype or Task. Leave imprecise fog in the map.
2. In the same folder's `delivery.md`, link the intended unit, e.g. `[First interaction](delivery/01-interaction.md)`. For each visible unit state the observable result and what blocks it. Explain what would be lost by making the first slice smaller. Use a plain `Planned: <later outcome, acceptance and dependencies>` line for each unclaimed successor. Replace that line with its unit link at claim time. Let the helper create the unit file. If only one unit is visible and none is planned, explain `One unit: <why acceptance is indivisible and what requires a run>`. One ready unit or one artifact is insufficient.
3. Check these relative links before claiming. The helper rejects missing links before writing. Without Node, check them manually. After claiming, follow the links from the decision map to the saved unit, mark the unit active and remove it from the unclaimed frontier.

Before each fresh claim, append one plain line in `map.md` per material question affecting that unit. Repeat the same delivery key for all questions affecting that result. A research question or test has no delivery key of its own. For settled work cite the existing requirement or decision and its effect. Use links for longer evidence. Examples follow.

```text
01-page | Decision: print at pocket size | Evidence: approved brief §2 | Effect: fit one entry per page
01-page | Open: can readers separate the marks? | Probe: reader compares two marks in sunlight | Before: acceptance
```

Use `Before: claim` for uncertainty that changes scope, direction or acceptance criteria. Resolve it first. Reserve `Before: acceptance` for observations needing the slice. Exercise these as soon as possible. Replace each Open line with its Decision, Evidence and Effect when resolved. Revisit dependent units. Include these questions in the review. The helper checks structure and saves the line count in `Discovery:` in new runs. Judge coverage and evidence yourself. Apply the same checks manually without helpers. Preserve existing pairs.

For a fresh unblocked unit with Node 22.18+, from the verified target root run [claim.ts](../scripts/claim.ts) with literal, safely quoted arguments. It reserves a unit and run and hashes the acceptance snapshot. Reading its source does not claim work. Use `--help` for syntax.

```sh
node /resolved/path/to/claim.ts "$PWD" effort NN-slug owner 'Accepted requirements and boundaries'
```

On collision or partial failure inspect the records before continuing. Without Node, reuse one key such as `02-update-hours` in both paths. Reserve the directory `.scratch/.sflo/KEY/` exclusively. Save immutable `contract.md` there and compute its actual SHA-256. Write two active records with reciprocal paths.

- `.scratch/<effort>/delivery/KEY.md` contains Acceptance, Blocked by and Run. The map `delivery.md` cannot serve as this unit.
- `.scratch/.sflo/KEY/run.md` contains Unit, Contract (digest and snapshot path), Discovery (decision line count for this unit) and the execution fields.

Use plain fields on separate lines, including `Run: <project-relative path>` in the unit and `Unit: <project-relative path>`, `Owner: <executor>`, `Contract: <64 hex digits> <project-relative path to contract.md>` and `Discovery: <number of lines for this unit in map.md>` in the new run. Write matching Owner fields in both records. Set both to none when waiting or accepted. For new and resumed work, run [verify_pair.ts](../scripts/verify_pair.ts) via Node with the unit file path after both writes. A successful write alone cannot establish an active pair.

Maintain regression tests in the project's test suite (`tests/` for a new project). On the unit record one `Test: tests/example.test.js` line per changed test using its real project-relative path. Use only the path on that line. Put test commands and results on separate lines. Include each test in candidate verification. Reserve `.scratch/<effort>/probes/` for disposable experiments. If a suite already lives in scratch, preserve prior evidence and move maintained coverage into the project before the next review.

Keep temporary files within the project. Without independent review use `Status: waiting` and `Next: independent review`.

Decision files carry `Type`, `Status`, and `Blocked by`. Delivery files carry `Status`, `Blocked by`, acceptance, candidate, and evidence pointers. The frontier is the open, unblocked, unclaimed set in the relevant carrier.

An executing delivery file also links its [execution run](execution-runs.md) at `.scratch/.sflo/NN-<slug>/run.md`. Resolve this path from the project root, independently of the tracker carrier; new run artifacts live inside `.scratch/`.

External trackers may express the two maps and their children differently; preserve the semantics rather than inventing provider commands. If native blocking is absent, record explicit dependencies in the unit and derive the frontier from them.

Carry each unit’s applicable source commitments, interfaces and acceptance evidence into its handoff, with a retrievable source. Reconcile existing work before creating duplicates. New in-scope findings remain linked to the map; changed decisions update their authoritative record in place and invalidate affected work; maps and tickets link the current record. Distinguish waiting from active claims, and verify claim ownership before releasing or taking over unfinished work.
