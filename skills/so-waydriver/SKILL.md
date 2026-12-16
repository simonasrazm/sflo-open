---
name: so-waydriver
description: Reusable control plane for discovering, mapping, coordinating, and resuming a foggy or context-spanning effort. Use when the route itself needs durable decisions, dependencies, frontier state, or Wayfinder-compatible continuation; callers supply domain-specific delivery and verification policy.
---

# SO Waydriver

## Select the scope

**Plan from supplied information only.** If the user asks for a hypothetical plan or forbids tools, go directly to “Choose the route before claiming”. Return the requested result with any material assumptions. Stop there. Skip project preflight, tracking and execution. Never simulate tool calls. If actual project evidence is required but unavailable, name the gap.

## Project preflight

Respect read-only and file limits. Inspect the target root, existing work and active claims. Keep reference projects read-only. For implementation or repair, **before choosing the route**, use the Read tool on [discovery](references/discovery.md), [tracker](references/tracker.md) and [execution runs](references/execution-runs.md). Reuse current reads. Check for “Tracker Operations” and “Execution runs” before writing.

For work against a real project, include the applicable reads below when inspection is allowed. A read-only review permits inspection and forbids edits.

| Request contains | Read before choosing the route | Use the result |
|---|---|---|
| A design brief, uncertain intent or interacting areas of expertise | [smart-shot-open](../smart-shot-open/SKILL.md) | Identify what could fail independently and how to observe it. Delegation decides who chooses. Discovery still applies even when no questions need asking. |
| Calculations, business rules or state changes | [SO Domain Modeling](../so-domain-modeling/SKILL.md) | Work a distinguishing example through the rules. Name what must hold across changes. |

### Choose the route before claiming

First extract delivery units. Each is a coherent vertical change with observable acceptance. List only **result | depends on**. Include changed wording or behavior. Group steps that produce one usable result. When someone can independently go from A to B and from B to A, list both directions. Sharing one screen, formula or implementation does not merge them. A dependency consumes an earlier result. Follow the state across roles. An action on a submitted request needs the submission, even if a different person acts on it. An independent action on existing records needs no such edge. Keep implementation layers, design quality, validation, tests and QA with the result they qualify.

Example for a polished journal with mood, text, sharing, searchable help and tests

1. Save a note with mood and text | none
2. Share a saved note | 1
3. Search help | none

Reading logs, removing timestamps and writing a summary file together produce one result. Changing an existing checkout label also gives one result.

**Count the results before choosing the route. Two or more always use the work graph**, even with no dependencies. A quality target can require a decision ticket and a Prototype. Put its evidence in the first interaction. A later polish pass remains part of that acceptance. One result still requires a work graph when defining behavior or quality is unresolved, a durable decision is needed or the work spans contexts. A delegated choice still needs a decision. A single app, artifact or session can contain several units. When only an experience is named, propose the smallest meaningful interaction and the next distinct result it enables. Mark inferred behavior as an assumption and resolve the defining quality in the first interaction. Add a successor only if it has separate observable acceptance.

For ambiguous actions, name the competing interpretations and what someone would observe under each. Resolve from evidence or ask about the consequential difference. Keep platform and packaging separate. A browser choice permits several local files.

**Standalone decision or research.** With no independently claimable units or dependencies, apply discovery directly. The accepted answer closes the question. Skip delivery tracking and execution runs.

**Work graph.** Use `so-waydriver` for independently claimable or dependent units, unresolved implementation fog, durable decisions or work spanning contexts. One artifact, one executor or one ready unit does not establish a surgical change.

1. Chart the destination, consequential questions and remaining fog in the decision map. Record the decision, evidence and effect for each material question, or the probe and what must wait. Name the first observable result. Use its delivery key on **every** decision line that affects it, e.g. `01-slug | Open: question | Probe: who checks what | Before: claim`. Several questions about that result share one key. Only another separately acceptable result gets a new unit. Resolve choices that shape acceptance before claiming. Keep an untested assumption open until observed.
2. In the delivery map, give each visible vertical change its observable acceptance and real blockers. Several checks or repairs can support the same outcome. Keep tests and reviews with the behavior they check. Do not invent units to meet a count.
3. Point to a specific unit or open decision for each requested action, especially what must happen after the first interaction. A mention in the destination alone leaves it unplanned. Include blocked work, how the parts will be exercised together and how qualitative expectations will be judged in use. Justify each dependency by what the next unit actually needs. If none is ready, advance discovery.
4. **Before presenting a plan or claiming, challenge the first unit.** State the smallest result someone can use on its own and how they will judge the defining quality. Reconcile this with your proposed first unit. If you already identified a smaller usable outcome, make it first or explain what it cannot prove. Remove behaviors that can wait and group them into later units with their own acceptance. Test the defining quality in that first interaction or resolve it through a Prototype decision first.
5. For a fresh Markdown claim, link the future ticket in delivery.md and let the claim helper create it. Never prewrite a placeholder. Claim one ready unit via **Linked run**. Update the delivery map immediately. The active unit has an owner and is no longer on the unclaimed frontier. A verified claim does not extend the requested scope. For implementation, begin the first check immediately. Stop here only at a requested tracking boundary.

**Surgical change.** Only for one result with no remaining material fog. Identify the existing behavior and bounded delta, or a fully specified atomic addition. This is an implicit one-unit graph. Use one ticket without separate maps or a run only when you can identify the cause or specified change, target, authority, boundaries and proof of one coherent outcome, with no graph condition or existing run. Check ownership and blockers, claim the ticket, save acceptance and reread it. Preserve unrelated fields. Skip linked-pair operations. Keep candidate, checks and the independent reviewer’s exact probe and result in the ticket. Reread after closure.

### Claim or resume

On resume, check the original request against the route and existing claims before any write. Verify the binding. If a surgical ticket spans separate outcomes, preserve it and its evidence, link the remaining work into the graph and reconcile the maps before editing.

**Linked run.** For a graph unit or any existing linked run, continue here. Keep the original pair on resume. The commands below apply to local Markdown records. For native trackers check equivalent ownership, links and contract identity directly.

1. **Paused pair found? No writes yet.** Check ownership, blockers and evidence. Use the same verifier as step 3 with `--state paused`. Require `Paused pair verified`. Reading a snapshot alone is insufficient. Only then change both statuses to `active` with the current owner. Preserve paths and evidence.
2. For a new local unit use the tracker’s claim procedure. From the target root, follow `.scratch/<effort>/map.md` → `delivery.md` → `delivery/NN-<slug>.md`. Verify the run is at project-root `.scratch/.sflo/NN-<slug>/run.md`. Preserve historical paths on resume. Check what must stay unchanged against the target, transferring only requested fields from any example.
3. **Stop before editing the deliverable.** After the last record write, verify from the target root in a separate tool call. Use [verify_pair.ts](scripts/verify_pair.ts) with Node 22.18+ on all platforms. Run `node <verifier> <unit-file>` to follow the saved links. Require `Active pair verified` and the matching SHA-256. A skip or error blocks editing. If no compatible helper is available, read both saved files together and independently recompute the snapshot hash. Check active statuses, ownership, reciprocal paths and digest before proceeding.

**Both routes.** At each working slice and failed acceptance check, save candidate identity, observed result and next action in the ticket or run before continuing. On interruption compare actual changes with the checkpoint, recover missing evidence and repeat only unfinished or invalidated checks. A failed or interrupted review stays open.

**Linked unit review.** For local files repeat step 3 with all changed deliverables and tests (`--files file1 file2`). Include the project regression suite you changed. Reserve `.scratch` for records and temporary probes. If the helper rejects a test path, correct its location, rerun and include it. Give the reviewer the exact `Candidate:` line. Only the reviewer may correct their receipt. For other outcomes identify the revision or observed state and retain direct evidence in the appropriate medium. Set both records to `waiting`, release both owners to `none` and record `Next: independent review`. Require a fresh passing review of that candidate before acceptance. Link the report under `Evidence:` in the unit.

**Last action after every linked status change**, including acceptance after a reviewer returns: reread both saved records together. For local file candidates use the same file list with `--state waiting` or `--state accepted`. Repair mismatches before reporting. A prior check expires on either record write.

**After every review return or context change**, compare the original destination with accepted evidence. For a work graph, update both maps. Repair failures, resolve open probes and continue the next unblocked unit in the same request. An active claim is work to execute. Take the next tool action now. A unit receipt or a status update cannot close the destination. End only at the requested boundary, a verified destination or an evidenced blocker with no independent work left.


A destination has arrived but the route is not fully visible. Chart only what can be seen, resolve the decisions that clear the fog, then drive acceptance-bearing work until the destination is reached or no safe route remains.

## Preserve the decision map

The decision map is a canonical index, not a store. A decision lives in exactly one ticket or lasting decision record; the map gists and links it. Refer to maps and units by their human-readable names, with ids carried inside links.

Keep the upstream-compatible decision surface:

```markdown
## Destination

<the accepted end state>

## Notes

<domain, standing preferences, compatibility base, and capabilities to consult>

## Decisions so far

- [<resolved decision name>](link): <one-line consequence>

## Not yet specified

<in-scope fog not yet sharp enough to ask as a precise question>

## Out of scope

<conscious boundaries held outside the frontier>
```

Use the configured issue tracker. If none exists, use `.scratch/<effort>/map.md` with decision tickets under `.scratch/<effort>/issues/`. Read [tracker operations](references/tracker.md) when creating or adapting the carrier.

Apply [decision trail capture](references/decision-trail.md) while working and on continuation. Preserve reached questions and answers, considered options and journey events across evolving destinations; keep current tracker authority and historical capture distinct. Persist capture before dependent commitments, handoffs and replies, including decisions resolved without delivery work.

## Clear fog proportionally

When work introduces or changes domain concepts, language, relationships or rules, read and apply [domain modeling](../so-domain-modeling/SKILL.md).

A decision ticket is a precise question whose answer changes the safe route. It is not an implementation slice. Preserve Wayfinder's four types:

- **Grilling:** preference, intent, or domain choices. Apply [autonomous discovery](references/discovery.md); involve the person only when the consequential answer remains theirs.
- **Research:** facts outside the working context. Use `smart-shot-open` when available, or the same primary-source, multi-domain evidence outcome with available tools.
- **Prototype:** a concrete experiment can answer what discussion cannot. Apply [prototype guidance](references/prototype.md).
- **Task:** action or access needed before a decision can be made. Complete it when authorized; otherwise persist and communicate the blocker while independent work continues.

Fog becomes a ticket when its question can be stated precisely. Resolving a ticket graduates newly visible questions and removes that patch from **Not yet specified**. Out-of-scope work is closed as a boundary, not carried as fog.

On continuation, reconcile material user prompts, feedback and discovery results with recorded commitments. Preserve stated requirements and reasons with source pointers; attribute each choice to its human or agent author. Keep agent defaults and inferred rationale distinct from human approval. Apply explicit corrections in place, update affected acceptance, and reopen unresolved conflicts. Update current requirements in place when an accepted correction replaces them. Preserve decision reasons rather than transcripts of deliberation. Persist material changes in the map, affected units and lasting decisions before responding, including decision-only responses. These records must agree with the latest material input.

Classify lasting records as **product** (behavior, feature, content, UX, business rule) or **architecture** (technical structure, platform, data, integration, security boundary, scalability, operations). Follow the project's decision-record location; otherwise place them under `docs/decisions/product/` or `docs/decisions/architecture/`. Both human and autonomous lasting decisions use these records. Include the choice, decision maker, rationale, supporting evidence, remaining assumptions and the originating unit or ticket slug. Link changed documentation and decision records back from that unit. When a decision changes, update its existing record at its stable path with the current choice, reason, decision maker and evidence. Align affected documentation, specifications, glossary and acceptance with that choice; distinguish accepted direction from implementation still pending. Before replacing a decision, verify that its prior accepted state is recoverable in version history; record any history gap before proceeding. Keep review evidence bound to the contract and candidate it actually assessed. An unresolved conflict stays open with its affected work identified. Reconcile accepted discovery results into existing project documentation; the ticket and map link the authoritative record.

## Drive delivery separately

When enough decisions are clear to build, create or resume a linked delivery map; keep implementation units separate from Wayfinder decision tickets. Locally use `.scratch/<effort>/delivery.md`. In an issue tracker, use a linked delivery-map issue with its own acceptance-bearing child units.

Delivery units are coherent vertical changes with observable acceptance, real dependencies, candidate identity, and current evidence. The frontier is the open, unblocked, unclaimed set. Keep one maintained-product mutation unit active unless isolation and merge/revalidation are demonstrated. Non-mutating research and checks may overlap when their inputs are frozen and their outputs retrievable.

A caller may supply implementation and verification capabilities. Waydriver records their units, candidate identities, evidence, and blockers without imposing a domain-specific delivery or verification policy. A repair creates a new candidate and reopens affected evidence.

When starting or resuming a delivery unit, read [execution runs](references/execution-runs.md) and bind its execution record to the unit and accepted contract. Keep pending inputs, repairs and acceptance resumable through that binding.

## Continue safely

Each context begins from the destination, frontier, active candidate, decisions, fog, blockers, and evidence, not replayed conversation. Claim before mutating and persist resolution before taking another unit.

One mutation-bearing unit at a time is the focus invariant, not a forced session ending. Continue into the next safe frontier unit while context remains reliable. At a context boundary, leave enough state for a fresh executor to continue without guessing.

Drive until the destination has current acceptance evidence, every remaining route is blocked, or a consequential preference or authority decision cannot be derived safely. Ask a person only for that irreducible input; resume independent frontier work before and after the request when possible.
