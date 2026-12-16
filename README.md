# SFLO Open

SFLO Open is a collection of agent skills for open-weight models. It helps an agent plan work, track changes across sessions and verify the result.

Install the **whole collection** to use `/sflo-open`. One checkout includes all 17 skills, including [Smart Shot](skills/smart-shot-open/SKILL.md), [Dig Deeper](skills/so-dig-deeper/SKILL.md), [its core](skills/so-dig-deeper-core/SKILL.md) and [its probe](skills/so-dig-deeper-probe/SKILL.md). The original Waydriver stack is excluded. Its replacements use `sflo-open`, `smart-shot-open` and the `so-` prefix so both collections can coexist.

## Install from a checkout

```sh
git clone https://github.com/simonasrazm/sflo-open.git
```

Copy the directories **inside** [skills/](skills/) together into the OpenCode skills directory. Copying just `sflo-open/` leaves out its sibling dependencies. A separate clone of the upstream repository, dependency download and build step are unnecessary.

| Scope | Destination |
| --- | --- |
| macOS or Linux user | `~/.config/opencode/skills/` |
| Windows user | `%USERPROFILE%\.config\opencode\skills\` |
| One project | `.opencode/skills/` in that project |

Keep the sibling layout and review conflicts before replacing existing files. Start a fresh session and invoke `/sflo-open`. See [OpenCode skill locations](https://opencode.ai/docs/skills/). Individual workflows may use additional tools. Tested with Qwen in OpenCode.

## Tracking

A surgical change stays in one ticket when its target, authority, boundaries and proof are clear. For dependent or independently claimable work, unresolved decisions or work spanning contexts, use a decision map and a delivery map. Claim one ready unit at a time. Resume existing runs with their original ticket and contract.

[Exercise routing and recovery in OpenCode](evaluation/routing.md).

### Long-running OpenCode projects

The [optional factory runner](skills/sflo-open/references/factory.md) drives a new local web project across model turns. It records the work graph, stages the tests, invokes a trusted project checker, requests independent review and routes defects back to a fresh builder. Repeating the command after interruption reattaches to the saved OpenCode turn. A skill invocation alone cannot restart a finished chat.

The runner requires an empty target, a brief, a compatible OpenCode service and an external checker. [Run the delivery benchmarks](evaluation/factory/README.md) for three worked examples.

### IDE continuation and verification

For [OpenCode and Pi](integrations/README.md), send `sflo: <request>` in the IDE with the normal attachments. The opt-in adapters keep work in the same conversation and continue a verified active unit after a successful turn. The [factory runner](skills/sflo-open/references/factory.md) provides separate supervision for explicitly commissioned builds.

Use Node 22.18+ and the same [TypeScript verifier](skills/so-waydriver/scripts/verify_pair.ts) on every platform. From the project root run `node <verifier> <unit-file>`. Use `--state paused`, or `--state waiting` and `--state accepted` with `--files file1 file2` for later checks. The upstream skill compressor still ships its optional Python tool. It is outside the delivery runtime.

See the [Qwen routing and review experiment](evaluation/qwen.md) for results and limits.

## Ownership

Maintain six skills here. [SFLO Open](skills/sflo-open/SKILL.md) coordinates the work. [SO Waydriver](skills/so-waydriver/SKILL.md) owns execution tracking. [SO Dev](skills/so-dev/SKILL.md), [SO QA](skills/so-qa/SKILL.md), [SO UI Check](skills/so-ui-check/SKILL.md) and [Smart Shot Open](skills/smart-shot-open/SKILL.md) handle implementation, review and discovery.

The other eleven directories are vendored outputs. Maintain their behavior once in the [original collection](https://github.com/simonasrazm/skills). This includes [domain modeling](skills/so-domain-modeling/SKILL.md), since a namespace change alone does not require independent instructions. The [name and ownership map](utilities/port-names.json) controls the rewrite. The [lock file](utilities/port.lock.json) records the source path, input and output hashes and executable bit for every vendored file.

## Refresh

This edition incorporates [upstream 0aee06d](https://github.com/simonasrazm/skills/commit/0aee06d68d265f8813455030c70ec03127def4d7) and additional work including Walk the Path. Use an up-to-date source checkout containing all eleven vendored skills. A checkout without Walk the Path cannot regenerate the full collection.

Run from the root with Node 22.18+ and Git. Only the refresh command requires the upstream working tree. It includes non-ignored pending files, so review the diff before committing. Local edits to generated files and upstream removals stop the refresh.

```sh
node utilities/port.ts refresh ../skills
git diff -- skills utilities/port.lock.json
node utilities/port.ts
bun utilities/validation/skill-definitions.ts
bun utilities/validation/release-catalog.ts
node --test evaluation/*.test.ts
```

If an upstream skill needs model-specific behavior, change its mode to `adapted` in the map and remove only its output entries from the lock file in the same commit. It then becomes a maintained port. Keep the original copyright notices.

## License

MIT licensed. Matt Pocock’s upstream acknowledgements accompany [SO Waydriver](skills/so-waydriver/THIRD_PARTY_NOTICES.md) and [SO Domain Modeling](skills/so-domain-modeling/THIRD_PARTY_NOTICES.md).
