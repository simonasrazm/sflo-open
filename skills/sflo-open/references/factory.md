# Running an OpenCode factory

Use this for a new, empty, local web project with multiple outcomes, a resolved brief and permission to build it. Continue to use the normal tracker for an existing project. A read-only planning request, a single decision and a surgical fix do not need this runner.

## Set up the execution boundary

The host needs Node 22.18+, this complete skills installation, a running OpenCode service with the `opencode api` command, and a trusted acceptance program **outside** the project. Test the program on known good and bad inputs. The checker must exercise the intended outcome independently of the generated tests. Bind qualitative goals to inspection of the rendered output.

Run the host from a terminal outside the project. On Windows, for example,

```powershell
$runner = "$HOME/.config/opencode/skills/sflo-open/scripts/factory.ts"
$cli = (Get-Process opencode-cli | Select-Object -First 1).Path
node $runner .\my-project .\brief.txt --checker .\accept.cjs --cli $cli --model "local/qwen4-w2#none"
```

On Linux or macOS, set `SFLO_MODEL` to your configured `provider/model#variant` and run

```sh
runner="$HOME/.config/opencode/skills/sflo-open/scripts/factory.ts"
node "$runner" ./my-project ./brief.txt --checker ./accept.cjs --model "${SFLO_MODEL:?Set SFLO_MODEL}"
```

The example default `local/qwen4-w2#none` names a locally configured model. Supply your own model ID on another installation. The CLI must reach the same OpenCode service after a restart.

This starts a billed or local model call for each phase. Select the intended provider and model explicitly. The planner receives the brief. The builder and the fresh reviewer receive the brief, project files and check results. Only use project material appropriate for that provider. The host gives these sessions no shell, user desktop, write or browser tools. Source changes are returned as data. The runner writes only local web source, documentation and tests in its project. It does not publish or install the product.

The checker is trusted code with ordinary local user permissions. Supply it explicitly from outside the generated project. Do not execute arbitrary model-authored commands, package scripts or native processes. Treat the application and its tests as untrusted. Use an isolated environment, block outside traffic and simulate side effects. Keep check output free of secrets.

## Checker protocol

The host invokes `node checker.cjs STAGE UNIT COUNT` (also `.mjs` or `.ts`) with the project as the working directory. The numbers are one-based. The current unit contract is linked from `.scratch/factory/delivery.md`. The checker reads the project, prints concrete observations and may write evidence under `.scratch/`. An exit code of 0 with output means the checked expectations hold. Exit 1 with a specific failure to send the candidate for repair. Exit 2 on missing infrastructure, unavailable inspection or a broken checker. This keeps the unit open for resumption.

| Stage | What to check |
| --- | --- |
| before | Try the next outcome on the existing product. A missing first product is expected. |
| red | Run newly staged project tests against the previous source. Record the observed failure or explain an already passing case. |
| check | Exercise the current contract and preserve earlier behavior. Require the actual project suite to execute. |
| destination | Reconcile the original request against the integrated experience after the final independent review. Reject any omitted or regressed result. |

A zero exit from a weak checker cannot establish visual quality, security or user satisfaction. Require direct evidence for each material criterion. When an observer is needed, have the checker save the states and return 2 until the observation is recorded for those exact files. A rejection at destination sends the finding to a new builder and requires new QA.

## Follow and resume

The planner extracts vertical results and their dependencies. An optional final section starting with `Automation contract:` on a new line supplies harness details only. Keep all user outcomes above that line. Before every claim a fresh session challenges the current scope and proposes a probe. Every contract retains the complete original request. The decision map holds the unverified examples. Reviewers receive the original brief, the current result for scope and check evidence. The final review uses the entire brief directly. A model can repeat an incorrect example even after a second reading. Encode boundary cases in the trusted checker and inspect the actual outputs.

After repeated failures the host asks another QA session to trace the failing input before the next repair. Large products use focused edits to avoid reprinting unrelated files. When W2 explicitly reports an exhausted output budget and OpenCode retries the same factory prompt, the host requests interruption of that failed turn, waits for it to go idle and uses a bounded retry. It never uses an incomplete answer as a patch.

The runner reserves loopback ports for the project and for each provider/model pair across thinking variants. These locks cover processes sharing the same network namespace. The project lock lasts for the run, the provider lock for one OpenCode turn. An interrupted host releases its ports but can leave a session running on the server.

**Kubernetes.** Keep one writer per project. Separate [Pods](https://kubernetes.io/docs/concepts/workloads/pods/) have separate loopback interfaces, and even a single [Job](https://kubernetes.io/docs/concepts/workloads/controllers/job/) can start twice. Provide external coordination for overlapping workers and shared model capacity. Persist the project including `.scratch/` on a [persistent volume](https://kubernetes.io/docs/concepts/storage/volumes/), retain OpenCode session state and keep mount paths consistent across restarts. The runner provides no cluster-wide lock.

Look for `SFLO <project> / <phase>` sessions in OpenCode. Read `.scratch/factory/delivery.md` for current progress. Host checkpoints live beside that map in `state.json`, with OpenCode session IDs in `turns/`. Each unit has a paired run under `.scratch/.sflo/` with candidate hashes and revision evidence. Project tests live in `tests/`.

Run the same command after interruption. A pending session is reattached. Each factory session has a single user prompt. Before consuming success the runner checks the prompt digest and saved message ID where available. Adding even a repeated prompt to that session requires reconciliation. A user interruption pauses the factory. After inspecting the saved work, explicitly add `--resume-interrupted` once to authorize a fresh turn for that interrupted request. Failed responses and malformed payloads consume bounded retries. The runner stops on drift, unresolved checker errors or exhausted attempts. Inspect the retained failure before raising `--limit`. Preserve the original brief, checker and product while resuming. Keep the provider, permissions and external checker dependencies consistent. A deliberate contract change needs a separate run. Do not delete the failed history to obtain a pass.

The final success line covers the contracts exercised by the checker and independent review. Inspect the assessment against the request before reporting delivery. This host is opt-in. Use native tools and the IDE hook for conversational work. In this tool-free mode the runner accepts complete new files, exact whole-line replacements and stylesheet additions. Short repairs avoid repeating large assets. After a failed exact edit the host can accept a complete replacement for a file up to 4096 bytes. Confirm that the maintained tests still run. The checker digest covers the supplied program file. Keep its imports and environment stable separately. This runner expects a fresh project or its own TypeScript checkpoint. Keep the matching runner for any unfinished older-format factory.
