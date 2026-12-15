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

For a separate execution trial, continue an authorized fixture through implementation and independent review. Inspect tool order for the saved claim and SO Dev read before edits, failing behavior check, repair, normal-use proof and fresh review of the exact candidate. Keep visual acceptance open when no reviewer can inspect the rendered result. Interrupt and resume between checks to test recovery.

The offline suites exercise claim identity, recovery and local review binding. They cannot establish a model's choice of route.
