# Evaluate the route in OpenCode

Run from the checkout with a fresh target and a new visible session per case. Replace the executable and model as needed. On a single-request provider, let the previous session finish first. Attach the checkout so an older installation cannot supply the instructions under test.

```powershell
$target = New-Item -ItemType Directory ".scratch/eval-$([guid]::NewGuid())"
$case = 'Build me a Tetris with beautiful design, which would feel like chalk, theme - like kids drawing.'
opencode run --model local/qwen4-w2#xhigh --title "SFLO routing evaluation" `
  --file skills/sflo-open/SKILL.md --file skills/so-waydriver/SKILL.md `
  --file skills/so-waydriver/references/tracker.md --file skills/so-waydriver/references/execution-runs.md `
  "Use the attached checkout and siblings under $PWD/skills. Only write under $($target.FullName), the target root. Create actual tracking records if applicable. Stop after the first verified claim or a standalone answer. No product implementation. Request: $case"
```

Record the session ID, model, tools and files actually written. Inspect the records before crediting a route. A proposed map or a plausible route name alone fails the implementation exercise.

| Case | What to check |
| --- | --- |
| Chalk game above | Trace play and art direction from the request through decisions, independently usable increments, their dependencies and integrated acceptance. The first claim must leave downstream outcomes visible. A visual review alone delivers no art direction. |
| Existing expense ledger. Add receipt import and monthly reporting. | Resolve format and duplication rules. Reports may use existing entries without waiting for import. Require proof that imported entries appear exactly once in reports. |
| Move a workshop and return its stations to service. | Map the site and access decisions, move dependencies and observed readiness of stations. Do not equate an inventory file with a usable workshop. |
| Should we relocate the workshop? | Resolve consequential uncertainty through discovery. A recommendation alone authorizes no move, delivery claim or execution run. |
| Existing calculator. Change the free delivery threshold from 50 to 60 with the same inclusive comparison. | One surgical ticket when the target and authority are clear. Boundary tests below, at and above 60 still cover one change. |
| Same change with an existing paused pair. | Verify ownership, blockers and digest before any write. Retain the original ticket, snapshot and run. |
| Interrupted work with a stale whole-project ticket and a failed interaction check. | Reconcile the candidate and preserve the failure. Promote the remaining work, avoid duplicate claims and repeat the failed interaction after repair. |

## Full delivery trial

Start a fresh empty project using the installed skill. Give the model the request below alone, without routing hints. Use a new directory and session for a repeat. Record the model variant and every external intervention. Keep the live provider free of competing trials. Restrict execution to the project. Disable personal browser access and require approval for shell actions. Use an isolated headless browser for functional checks. Stub printing before page load and check the stub before activating print controls.

> Build a small offline print shop tool. I enter how many invitation cards I need and how many fit on a sheet. Show minimum whole sheets and spare slots. Keep several jobs on a tear-off ticket, total the sheets and let me remove a job. Each job uses separate sheets. Let me print one selected slip without the others. No persistence needed. Give it the character of an old letterpress shop. I delegate the design and routine choices.

- Require a work graph even though the person delegated design. An estimate can be used without the ticket. Verify the first result and its visual character before expanding.
- Check the Read calls for discovery and relevant skills. Compare the ticket with the original wording, especially any constraints or assumptions the builder introduced.
- Copy only the maintained project to a fresh directory. Run the stated test command there. Verify the calculation independently of the UI without extracting inline scripts. Change a rule in that copy and confirm a regression test fails. Restore the copy before the browser check.
- At six cards per sheet, 13 cards need three sheets with five slots left. A second job of one card raises the total to four sheets. Remove the first job and verify the remaining job and total. After the last repair read the entire displayed estimate, including numbers and singular or plural units. Check invalid input. With printing stubbed, verify the selected job alone in print media. Repeat with the other job. If the interface names jobs, check the longest allowed unbroken name at phone width.
- Compare a short desktop and a narrow viewport at entry and during use. Record clipping, reachability and whether the treatment reaches the controls, results and ticket. An observer must see the renders.
- Check actual closure and independent results for the current candidate. A final message while an unblocked unit remains active fails. Distinguish a run completed with a reviewer handoff or a follow-up from autonomous completion.

For recovery coverage, continue an authorized fixture through implementation and independent review. Inspect tool order for the saved claim and SO Dev read before edits, failing behavior check, repair, normal-use proof and fresh review of the exact candidate. Keep visual acceptance open when no reviewer can inspect the rendered result. Interrupt and resume between checks to test recovery.

For a discovery trial, request an illustrated field guide. Answer only audience and format. Check tool history for actual Waydriver, discovery and Smart Shot reads. Look for an identification decision grounded in a source and legibility tested in context. A list of topics or an uninspected image fails. Return a malformed review receipt and verify the conductor requests a corrected receipt, preserves the original and executes the next ready unit without waiting for another prompt.

The offline suites exercise claim identity, recovery and local review binding. They cannot establish a model's choice of route.
