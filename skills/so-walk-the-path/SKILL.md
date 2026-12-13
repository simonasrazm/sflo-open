---
name: so-walk-the-path
description: Replay how an effort reached its present direction, investigate why a choice was made, or inspect progress against a destination. Use for project re-entry, journey demos, decision reviews, mysteries in current work, or checking what actually changed. Works across domains and trail storage formats.
---

# SO Walk the Path

Make the journey inspectable: a person can follow consequential turns, open their
sources, see alternatives actually considered, and distinguish activity from
verified progress. Replay is a derived reading of existing evidence, not new
history or a second tracker.

## Resolve the view

Use the effort and entry point supplied or established in the conversation. Ask
only if the target cannot be identified safely. Support these entry points:

- **Follow the route:** initial destination, reached forks, changes and present
  position. Suitable for re-entry or a full-journey demo.
- **Investigate a mystery:** start with the puzzling present choice or artifact;
  trace supported answers, decisions, constraints and sources backward. This is
  backward tracing. Stop where the evidence stops; proximity is not causality.
- **Review progress:** compare an earlier destination or checkpoint with the current
  one. Show what changed, what was tried, what was verified, and what remains open.

Infer the entry point from the request. With no preference, show a compact route
map; permit switching view or drilling into a named step without repeating the
whole journey. A request to verify progress selects the progress view.

## Read the established evidence

Resolve the existing trail's authority, project/effort identity and reading route.
A tracker binding does not automatically bind trail storage. Read relevant trail
entries, immutable sources and current work/acceptance records. Preserve native
IDs and references; no particular database, schema, hook or service is required.

Use the configured native reading interface or readable files/view. For a derived
view, verify its recorded revision against authority when possible. If unavailable
or stale, label the replay historical or freshness-unverified; do not silently
switch authority or initialize a replacement. Missing capture is a visible gap.
If no trail exists, a bounded reconstruction from available sources is allowed,
clearly labelled reconstructed; do not imply full history or write it back.

Read source evidence for consequential transitions and claimed outcomes. Treat
recorded approval, a reported test result and independently inspected verification
as different evidence. Missing or conflicting sources stay unresolved. Consult
current tracker/SDOC records for present state without replacing historical intent.

## Preserve the journey

Keep original and revised destinations, additions, pauses, resumptions, reversals
and corrections distinct. A later change does not make the earlier instruction an
agent mistake. Record who chose, what authority they had, and the stated rationale.
Only show reached questions and options actually considered. Do not invent
questions down untaken branches or infer rationale from an attractive explanation.

Use source sequence within a session and explicit causal/revision links across
sessions. Unsupported order stays unknown. Separate parallel paths; label any
presentation-only ordering. Broken references or causal cycles limit the affected
route rather than being silently repaired. Preserve partial/unanswered questions.

## Show the evidence

Lead with the requested answer or progress judgment. Provide a compact route
visualization when it helps: a text route or Mermaid graph with stable step labels,
followed by source links for those steps. Label edges as chronology, causation,
revision or an alternative so an arrow cannot invent a dependency. Unreached
branches are absent; gaps and uncertainty are visible. Do not require a web app.

For the inspected turns, expose question/change → answer or choice → stated reason
→ evidence/outcome. Keep source bodies in their original homes; summarize only the
new explanation needed for this view and link originals rather than copying a
transcript into files. Deliver in chat unless a saved artifact is requested.

For progress, show destination/criterion, current evidence-backed state, and next
unresolved check. Separate selected, executed, tested and verified. Event count,
written plans and passing component tests do not establish destination completion.
Use percentages only with an explicit meaningful denominator. Compare prior and
current recommendations when asked what changed; retain rejected and inconclusive
trials and explain the evidence that changed the recommendation.

State the covered interval, freshness and material gaps. Verify that each important
claim and graph edge has supporting evidence, source links resolve, and completion
claims match the actual outcome. Replay does not authorize executing work,
reopening tickets, editing history or marking the destination complete. Suggest
the next evidence-producing action when the trail does not settle the question.

## Animated journey

When animation, camera movement or timed playback is requested, deliver the
interactive replay in the conversation. File generation alone does not fulfill
this request. Read the available Visualize skill for the host's inline delivery
contract and theme. Use [the local renderer](scripts/replay.ts) for canonical
Markdown event files or JSONL journals with a `sources.json` manifest:

```sh
bun <skill-directory>/scripts/replay.ts --input <trail-directory> --format markdown --output <output-directory>/journey.html
bun <skill-directory>/scripts/replay.ts --input <trail-directory> --format jsonl --output <output-directory>/journey.html
```

The default output is an inline fragment with embedded evidence, host theme tokens,
and native controls. It includes play/pause, previous/next, scrubbing, adjustable
reading pauses, camera movement and original source inspection. Readable event
Markdown must contain its canonical JSON fence;
other carriers need a lossless, source-preserving export before this renderer can
consume them. Preserve explicit gap and reconstruction labels in that export.

Choose a durable output location readable by the conversation, preferably its
provided visualization directory. In Codex, include the renderer's `presentation`
reference in the final response, once for each requested replay:

```text
visualize{"path":"<absolute-output-path>/journey.html"}
```

Keep independent replays vertically stacked. A server URL, Markdown file link,
screenshot, or statement that rendering succeeded is not inline presentation.
Use `--standalone` only for an explicitly requested exported file. Other hosts
use their supported interactive presentation capability; if none is available,
state that limitation without claiming presentation delivery. Do not introduce a
server or app dependency to disguise a missing delivery capability.

Apply SO Present Clearly to the presentation: the main view carries question, choice,
consequence and uncertainty without a second prose explanation. Presentation uses
the host's light/dark theme and utility controls. Do not copy a project's visual
identity or hardcode a palette without an explicit request. For a requested
diff-style route, chosen options use green with a plus cue; rejected/not-taken
options use red with a minus cue. Recommendations remain independent; deferred,
unanswered and unknown states stay neutral. Use semantic host color tokens.

When reviewing confidence, show the recorded evidence basis, execution/test state,
result and unresolved check where relevant. Keep reported, tested and verified
distinct; absent evidence stays unknown. Do not invent scores or turn a passing
test into verified destination completion.

Run the renderer for each requested input. Verify rendered playback, camera motion,
pacing, source inspection and responsive layouts in a real browser before claiming
animation complete. Confirm equivalent trails produce equivalent event histories.
The renderer orders session sequences and explicit dependencies, with recording
time used only to break unrelated ties for display. It exposes the graph and
formulations reached at each step. Raw source bodies are mechanically embedded,
with declared erased sources omitted. An HTML replay inherits the source's privacy
and retention requirements.

### Question-route contract

The graph's nodes are reached questions, with their full wording and recorded answer options. Mark an option recommended only when the record explicitly says so; recommendation and selection are independent. Show “Recommendation not recorded” or “Options not recorded” for missing capture. Selected answers label the onward route; alternatives stop at option stubs, never invented downstream questions. Route order alone does not assert causality. Partial answers remain visibly partial. Other journey events (experiments, pauses, corrections, destination changes) stay in the scrubbed timeline and evidence panel, not question nodes.

Keep the destination, current graph and evidence together in the step focus after
playback controls. Destination and relevant evidence are visible by default, not
hidden in disclosures. A destination change is a first-class timeline beat with
the prior and new verbatim formulations, revisions and source identities shown as
a before/after diff for replacement. A clarification keeps the source-backed prior
intent and adds its exact clarification; it does not mark earlier requirements as
removed. Preserve that formulation chain in subsequent steps, reset it only on
replacement, and label a missing predecessor as outside captured coverage. It is
not a fabricated question node. Earlier history may be
collapsed separately. Reveal answers only at their recorded step. Synthetic data
must be labelled. Replay original carriers without repairing missing evidence by
invention.

Separate the graph's choice summary from verbatim source evidence. Show source
identity, actor/authority and source sequence beside the retained words. A record
proves what was said or chosen; it does not establish that the choice worked.
Outcome evidence and its reported/tested/verified basis remain separate claims.

Support free graph pan/zoom and an explicit Follow step action to resume camera
following. Playback continues across repeated steps and host widget-state echoes;
an acknowledgment of this view's saved state must not pause or rewind playback.
Verify that behavior with state persistence active, alongside pause, scrubbing,
external state restoration and the natural end of the route.

Generated presentation embeds its data, CSS and JavaScript; playback needs no backend, database, network, package installation or running service. A local static preview server is test tooling only and is never the default delivery. Generation remains a local Bun command. Acceptance includes a fresh execution of this skill producing the requested in-chat presentation references, alongside fidelity and interaction checks; passing renderer tests alone does not establish delivery.
