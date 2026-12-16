# Continue a linked unit in the IDE

Use the normal composer and attach files there. Start a message with `sflo: ` followed by the request. This opts in for that execution. A later user message without the prefix ends automatic continuation. To resume after a stop or restart, send `sflo: resume the existing unit, verify its checkpoint and continue the original request`. Attach missing originals again if the provider no longer has them. Attachment support still depends on the selected model and provider.

## Install

Copy all 17 skill directories into the host's skills directory. Review conflicts first. Use a fresh session after installing.

**OpenCode Desktop 2.5.1** uses the v2 server plugin API. From this checkout use Bun to build one self-contained entry point in the plugins directory. On Windows PowerShell use the same command with `$HOME` in the path.

```sh
bun build ./integrations/opencode.ts --target=bun --format=esm --outfile="$HOME/.config/opencode/plugins/sflo-open.ts"
opencode reload
```

Reload between tasks. Reloading can cancel pending permission prompts and forms. A re-export shim alone can retain stale imported modules across reloads. Confirm that the server reports the plugin active at the target location. A plugin listing only shows discovery.

**Pi 0.78.0** uses the extension API. Copy this folder as `~/.pi/agent/integrations` beside `~/.pi/agent/skills`. Create `~/.pi/agent/extensions/sflo-open.ts` with this line and restart Pi.

```ts
export { default } from '../integrations/pi.ts'
```

The SDK imports supply types only. Keep normal host permissions. Start a request with `sflo: read-only` or `sflo: plan only` to skip automatic continuation.

## One continuation mechanism per session

Keep Ralph Loop and similar idle responders off for an SFLO session. [Ralph Loop](https://github.com/charfeng1/opencode-ralph-loop) checks for its own completion promise. It could send another prompt while Waydriver is waiting for input or independent review, or send a second continuation for the same turn. SFLO uses the ticket and run already in the project. It needs no additional completion promise or daemon.

## What wakes the agent

The adapters ask for one final line, e.g. `SFLO_NEXT .scratch/demo/delivery/01-read.md`. A successful stop with that line triggers a check of the local active ticket, reciprocal run, ownership, blockers, contract digest and next action. An unchanged run can wake the agent only once per opt-in. The limit is six follow-ups. A missing marker, a question without a marker, a paused or waiting pair, a failed turn or a user cancellation leaves the work for inspection. No answer is interpreted as QA approval.

The OpenCode experimental idle hook can inject a synthetic message before idle. It skips interruptions and errors. Pi handles agent end and queues a follow-up after normal completion. Enrollment is in memory. A restart loses enrollment and retains the project records. No background supervisor is installed. These adapters do not independently judge the content of a next action, dispatch reviewers, switch projects, bypass permissions or restart the host. Use the [external runner](../skills/sflo-open/references/factory.md) for a supervised build with a trusted acceptance program.

See [OpenCode server plugins](https://opencode.ai/docs/build/plugins/server/) and [Pi extensions](https://docs.pi.dev/latest/extensions).
