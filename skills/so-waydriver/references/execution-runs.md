# Execution runs

Create new execution runs at project-local `.scratch/.sflo/NN-<slug>/run.md`. Each executing delivery unit links its run; the run links back to its authoritative unit. For a numbered unit, retain its NN- prefix in the new run name. Preserve existing unit IDs and run paths. Choose a project-wide unique slug, including an effort name when numbering repeats. Decision-only exploration stays in its decision ticket; a [surgical change](tracker.md#surgical-changes) stays in its ticket until durable coordination is needed.

The unit owns acceptance, dependencies and lasting-decision links. The run owns execution progress, candidate identity, check results and repair history. Link the accepted contract revision instead of copying its requirements. Identify the contract by an immutable revision or a hashed acceptance snapshot linked from the run. The snapshot contains the accepted requirements and boundaries; status, evidence and pending-input updates stay outside it, so progress does not change contract identity.

Reserve a new directory exclusively before writing it. An existing path belongs to its existing run: inspect its binding and resume the matching run or choose another slug. Matching numbers alone do not establish identity.

```markdown
# <unit name>

Executor: markdown
Unit: <project-relative unit path or canonical tracker URL>
Contract: <accepted revision or sha256 followed by project-relative snapshot path>
Discovery: <number of decision and open lines for this unit in map.md, new local claims only>

## Execution

Status: active | paused | waiting | accepted | blocked
Owner: <execution context, or none when paused, waiting or accepted>
Candidate: <immutable identity or not yet produced>
Next: <next action, or exact input and who supplies it>
Resources: <applicable policy and checkpoint; usage receipt/inventory link or unknown>

## Checks and repairs

<candidate → observed check/evidence → repair → new candidate>
```

At claim and closure, follow the stored unit → run → unit links and verify the accepted contract identity. On continuation, resolve the current owner, candidate and evidence before claiming work. Keep a pending question linked from the unit and run; when its answer arrives, reconcile the answer with acceptance and decisions, resolve the waiting item and resume the newly unblocked frontier. A changed contract starts a new run linked to its predecessor; retain previous evidence with its original scope. Final acceptance links the accepted candidate and independent verdicts back from the unit. After the last acceptance write, read back the unit and run together. Run [verify_pair.ts](../scripts/verify_pair.ts) with `node <verifier> <unit-file> --state accepted --files <same file list>`. Compare the list to the actual change set, including tests. The verifier checks that each declared `Test:` path is included. Check the actual change set for undeclared files yourself. For deleted files or non-file candidates, verify the revision and its full diff manually.

### Local review receipt

For runs with `Discovery:`, resolve the unit’s open questions in [the decision map](tracker.md#fresh-local-claim) before acceptance. Reconcile each original question with the observed evidence even when the line count matches. A missing inspection keeps that criterion open.

For local file acceptance, give the fresh reviewer the exact `Candidate:` line and an unused report path beside the run. The reviewer writes these fields once alongside the actual probes, results and coverage:

```text
Reviewer: <fresh reviewer identity>
Candidate: <copy the verified file list and hashes>
Verdict: pass
```

Use `fail` for findings and `open` for missing evidence. Set the unit's `Evidence:` to the project-relative report path. For a remote review retain its source link in the local receipt. The verifier checks the binding. The conductor must still verify independence and read the results before accepting. Keep historical records unchanged. If a receipt fails verification, have its author issue a corrected receipt or obtain fresh independent review. Changes to maintained tests invalidate the candidate too.

## Persist the repair loop

The conductor owns the run record. For each cross-context handoff, assign a candidate-specific evidence path beside the run and require the executor or checker to save its receipt there before returning. Link that receipt rather than copying its report into the run. Before dispatch, persist the current candidate, unresolved findings and next action. Give each repair finding a stable identifier, candidate, reproduction or evidence pointer, and status. Hand the executor the accepted contract and unresolved findings; after repair, record the new candidate and obtain an independent recheck before resolving each finding.

Replace the run record through a temporary sibling file and rename after the write succeeds. Persist referenced evidence before linking it. On continuation, load the unit and run from disk, verify the actual candidate and evidence, and reconcile unfinished actions before repeating them. An interrupted or missing review remains incomplete. If a write fails, retain the previous record and report the persistence blocker before handing off dependent work.

This is a Markdown execution loop; `.scratch/.sflo/` is its artifact location. Preserve existing run paths and evidence. When historical runner state exists, link it as source evidence and create a separately bound Markdown run for new execution.
