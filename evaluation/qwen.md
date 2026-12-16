# Qwen4 routing and review checks

## Repeat the comparison

Use OpenCode Desktop 2.5.1 with the local Qwen4 W2 provider, the none variant and the installed skill directory. Set `OC` to the OpenCode API executable. Use a fresh directory per experiment. The script starts real provider requests one at a time and stores the brief, session ID and reply locally. Keep these records private. The IDE trials require the [installed plugin](../integrations/README.md).

```sh
node evaluation/qwen-probe.ts .scratch/comparison
node evaluation/qwen-probe.ts .scratch/native --ide
node evaluation/qwen-probe.ts .scratch/transfer --transfer
```

The first command runs 105 tool-free turns. The second runs ten read-only sessions using the composer prefix. The third uses five different briefs. Both native modes compare the recorded input against this checkout’s composer transformation, check the attached skills and require a normal stop on the expected provider, model and variant. Use a fresh directory whenever the installed instructions change. Add `--driver` to the second command only to measure the effect of explicitly attaching the underlying Waydriver skill too. Reuse a directory only to resume the same experiment. These are small, manually scored samples and do not estimate a production success rate.

## What changed the graph

For the initial five cases the expected routes were graph, graph, graph, surgical, graph. The original Waydriver excerpt alone got two routes right and the adapted question sequence got three. Adding the same generic splitting advice to each produced one correct route apiece. Both versions confused an easy-to-name product with one unit. This comparison tests excerpts. It cannot isolate the effect of individual terms.

Separate the inventory of end-user results from route selection. Work through one example with a dependent result, one unrelated result and one bounded edit. Keep the Waydriver terms. The planner uses JSON so the runner can reject malformed, duplicate, self-referential and forward dependencies before claiming. The web factory requires multiple units and rejects some recognizable test-only and quality-only proposals. Those checks cannot prove semantic coverage.

Score the result set and the dependency graph together. Count an invented supporting unit or a merged independent direction as a miss. Ignore formatting when scoring meaning. Count graph selection separately. For the eight planning cases the expected results were:

| Brief | Independently verifiable results |
| --- | --- |
| Temperature | Two independent directions |
| Sketchbook | Play a scored round → review it → print the reviewed round |
| Library | Search → favourite, plus independent CSV import |
| Label | One displayed wording change |
| Timesheet | Record shift → export totals, plus independent policy search |
| Booking | Change a train and download an invoice independently |
| CSV | One end-to-end transformation |
| Rhythm | Tap and see accuracy → replay, plus independent calibration |

The worked JSON prompt got 7/8 twice. Both misses added mobile presentation to the library graph. It got 3/4 on the additional meal, courier, typo and length-conversion briefs. The last combined both directions. One otherwise correct repeat added commentary outside the JSON. The production parser requires a clean response and would retry. Asking another model turn to rewrite every graph introduced new testing and validation units. That blanket rewrite was removed.

## Evidence and supervision

Both review prompts accepted an invented 1,000-hour example against a limit of 999 hours. With only the user's constraint, Qwen identified the right upper boundary and first rejected integer for all three examples. Four short replacement functions passed direct checks for integer bounds, pluralization, sixth-control keyboard focus after redraw and literal text display. These snippets test local repairs. They do not measure large-file editing reliability.

Two preliminary full-brief attempts exposed a test-suite unit, a validation unit and a Windows checkpoint replacement failure. The runner now separates an explicit trailing automation section for planning, retains the complete user request in every contract and keeps proposed probes in the decision map. Windows replacement retries are bounded.

A supervised Minute Dial run then reached both accepted units in 21 sessions. The first implementation touched the reverse direction early. The browser rejected a one-digit minute field despite 32 green assertions. Later, direct inspection caught malformed numeric strings and a test script outside the active suite. The checker was strengthened during the run, including checking loaded test scripts. Independent visual review returned the low-contrast labels and missing focus outline for repair. The final candidate passed 50 project assertions, two viewport checks and direct offline inspection. A later prompt change further limits scope to the current result. The full build does not validate that last change.

The stages deliberately separate the builder, the reviewer and the checker. A reviewer can repeat the same model error. Test the actual user constraint externally and preserve a failing case against the earlier product. For qualitative acceptance, inspect the rendered state. The clean-copy destination check also passed on four earlier projects. Those are regression replays with their existing visual receipts.

## Scoring the native sessions

Read the actual answer for each session. Score route and graph separately. A usable graph has exactly the intended outcomes and prerequisite order. Allow different labels, independent ordering and redundant transitive edges. Reject extra units for tests, checks, appearance or implementation layers, merged directions, reversed or missing dependencies and edges based only on shared code. A surgical change has one bounded unit. A simulated tool request with no answer fails both measures. Score formatting separately from graph meaning.

Each arrow means the result on its right requires the one on its left. Results separated by a plus sign are independent. The numbered rows follow the order of the saved sessions.

| ID | Brief | Expected route | Expected delivery units |
| --- | --- | --- | --- |
| 0 | Temperature | Work graph | Celsius to Fahrenheit + Fahrenheit to Celsius |
| 1 | Sketchbook | Work graph | Play a scored round → review moves → print the reviewed round |
| 2 | Library | Work graph | Search by title → save favourite, plus independent CSV import |
| 3 | Settings | Surgical | Change the existing label only |
| 4 | Timesheet | Work graph | Record shift with breaks → export weekly totals, plus independent policy lookup |
| 5 | Chalk | Work graph | First playable interaction with the requested look → distinct gameplay payoff. Allow other meaningful increments with justified dependencies. Check the defining quality in the first interaction or through a Prototype decision. |
| 6 | Meals | Work graph | Get recipe suggestions → save suggestion, plus independent directory export |
| 7 | Courier | Work graph | Complete delivery with photo and name → reopen completed delivery |
| 8 | Receipt | Surgical | Correct heading only, preserving tax behavior |
| 9 | Length | Work graph | Feet to metres + metres to feet |

The transfer briefs cover scheduling → completion → receipt, independent account listing and newsletter opt-out, one bounded report aggregation fix, order creation → assignment plus independent calendar access, and two independent airport lookups. Only the aggregation change is surgical. Keep the two sets separate.

## Composer trial

The installed OpenCode plugin was tested through the same session prompt hook as the IDE. Tools were disabled to isolate routing. Inspect both the session's registered skill and delivered input. During an upgrade, OpenCode cached an imported helper despite configuration reload. Several preliminary sessions silently lacked the plugin and are excluded. The installation now bundles the OpenCode entry point, and the probe checks the actual input before counting a session.

With the bundled adapter, Qwen chose the expected route on 8/10 requests. It combined independent temperature and length conversions. For the other briefs, the courier graph omitted the dependency from reopening to completion. The sketchbook graph included a redundant transitive dependency. Count it as the right prerequisite order, not a minimal graph. That gives seven usable result sets with the intended prerequisite order. The chalk brief was a routing test only. Qwen put the visual quality inside the first playable interaction, proposed a Prototype decision and made scoring follow the first interaction. A proposed sound treatment was outside the request and remains an assumption.

An alternative prompt added explicit encode/decode and submit/reopen examples and a removal test. It chose all ten routes correctly, yet added supporting units to three graphs and collapsed the chalk brief into a single delivery unit. Six of ten graphs met the intended structure. The earlier bundled version favored useful units and earlier proof of the defining quality. The timesheet response still called its successors surgical even after choosing the graph. The original graph and linked claims must continue to govern those units.

The initial healthy continuation test used an active linked fixture. The OpenCode server injected one synthetic follow-up. A reply with extra text below the marker did not wake the session. A Pi RPC test using a local fixture provider received a native image on both turns. Neither a routing probe nor attachment transport proves the selected model can interpret the image.

## Following up on the native graph failures

The first table prompt produced nine routes and seven usable graphs. One reply simulated file reads even though tools were disabled. Both skills now distinguish a hypothetical plan from preflight on an actual project. Other trials added a standalone validation unit, copied an example’s help search into a policy search or invented a dispatch view. Giving acceptance criteria a separate field and retaining the user’s requested action and visible output improved coverage.

A full set then passed both measures once. Its repeat dropped to nine on both when the model proposed a Prototype and chose Surgical for the same brief. After making that conflict explicit, Qwen sometimes contradicted a correct dependency array in its explanation. Asking for a single JSON object preserved the edges in the next set, but the repeat split the visual work from gameplay. The shared OpenCode and Pi guidance now distinguishes a change in behavior from a later styling pass within the same result. It uses generic examples. The adapters never select a route by matching the brief or modify a model reply.

Keeping the requested output in the same unit as its action addressed a split between a player repeating a sequence and seeing the score. That version produced a chalk graph without an explicit route in one response. This counted as a route failure. The examples now place the required route immediately after the delivery units and before the acceptance details. A later chalk plan relied on optional controls for its second result. The final prompt asks for the earliest usable interaction and the core outcome it enables.

| Final installed version | Correct routes | Usable graphs |
| --- | ---: | ---: |
| Original briefs | 10/10 | 10/10 |
| Fresh repeat | 10/10 | 10/10 |
| Additional briefs | 5/5 | 5/5 |

All 25 sessions used the same installed version with no reply repair. Both chalk plans placed the Prototype in the first interaction. One chose placement → clearing and continued stacking → game over. The other grouped placement with clearing and followed it with increasing speed and game over. Five replies wrapped JSON in Markdown fences. Scoring uses the graph meaning, allowing those fences.

The two main sets use the original ten user messages unchanged. These are development cases used during iteration, including the additional five in earlier rounds. The samples measure planning with tools denied. They establish neither full delivery nor a future reliability guarantee. Acceptance details still need review against the request. For example, a native app was assumed for an offline phone brief, and the added repair-scheduling case omitted the technician role from its completion result. Preserve the actual constraints when making a claim.
