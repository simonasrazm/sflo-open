# Full delivery benchmarks

These three fixtures exercise the [OpenCode factory](../../skills/sflo-open/references/factory.md). Each uses explicit DOM selectors as an automation contract. A new task needs its own acceptance checks. Run one project at a time on a shared provider unless deliberately testing its queue.

On Windows with OpenCode Desktop running, Node 22.18+, Playwright Core on the Node module path and a compatible Chromium executable, from the checkout run

```powershell
$cli = (Get-Process opencode-cli | Select-Object -First 1).Path
$env:SFLO_CHROMIUM = 'C:\path\to\chrome-headless-shell.exe'
$runner = 'skills/sflo-open/scripts/factory.ts'
foreach ($case in 'garden','library','duration') {
    node $runner ".scratch/build-$case" "evaluation/factory/$case.txt" --checker "evaluation/factory/$case.cjs" --model "local/qwen4-w2#none" --cli $cli
    if ($LASTEXITCODE) { break }
}
```

Install the complete skills first. The fixture checks that the browser requests every JavaScript file under `tests/` as a script. Verify the assertions themselves and inspect errors even when the displayed count is positive. Use a disposable location outside a parent project when an existing application might affect OpenCode project settings. Keep the runner and trusted checks outside the generated project. The checker uses an offline, disposable browser, maps project files to an intercepted test origin and never loads a personal browser profile. It tests local file contents through that origin. Also open the result offline in an isolated browser to check direct file loading.

Compare the brief, the proposed units and the actual product. Inspect the screenshots under each project's `.scratch/evidence/` at the named sizes. Record visual identity, readability, content clipping, interaction feedback and open criteria separately. Browser assertions cannot judge the art. An automated pass without that inspection leaves presentation unverified.

These benchmarks require a visual verdict. A successful check records a hash in `.scratch/evidence/candidate.txt`. Have a fresh reviewer inspect that candidate and its saved states. The reviewer writes `.scratch/evidence/review-<hash>.json` with string fields `reviewer`, `verdict` (`pass` or `fail`) and `evidence` describing observations or actionable defects. Preserve rejected reviews. The destination check requires that exact receipt. If the command stopped awaiting review, repeat it after the receipt arrives.

For recovery, interrupt only the host after it has saved an in-flight turn and rerun the same command. Verify a single OpenCode user message for that session. Inspect the per-revision logs, the final destination check and the independent review for each accepted unit. For failure cases and deterministic regression checks run `node --test evaluation/*.test.ts`.
